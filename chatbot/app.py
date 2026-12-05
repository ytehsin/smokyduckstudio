"""smokyDuck chat backend.

A small Flask service that:
  * answers website chat questions with Claude (POST /api/chat)
  * takes "Book a demo" / "Request a call" leads and emails them to sales@ (POST /api/lead)
  * optionally copies each lead into the Google Sheets CRM (CRM_ENDPOINT)

All secrets come from environment variables (see README.md). Nothing is hardcoded.
Run locally:  pip install -r requirements.txt && flask --app app run --port 8000
"""
from __future__ import annotations

import html
import json
import logging
import os
import re
import smtplib
import ssl
import threading
import time
import urllib.request
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from email.utils import formataddr, make_msgid
from pathlib import Path

import anthropic
from flask import Flask, jsonify, request

# ---------------------------------------------------------------- settings
def env(name: str, default: str = "") -> str:
    return os.environ.get(name, default).strip()

MODEL = env("CLAUDE_MODEL", "claude-haiku-5-5")
EFFORT = env("CLAUDE_EFFORT", "low")
ALLOWED_ORIGINS = {o.strip().rstrip("/") for o in env(
    "ALLOWED_ORIGINS", "https://smokyduckstudio.com,https://www.smokyduckstudio.com").split(",") if o.strip()}

MAIL_TRANSPORT = env("MAIL_TRANSPORT", "smtp").lower()      # smtp | brevo | none
LEAD_TO = env("LEAD_TO", "sales@smokyduckstudio.com")
LEAD_FROM = env("LEAD_FROM", "sales@smokyduckstudio.com")
SMTP_HOST = env("SMTP_HOST", "smtp.hostinger.com")
SMTP_PORT = int(env("SMTP_PORT", "465"))
SMTP_USER = env("SMTP_USER", LEAD_FROM)
SMTP_PASSWORD = os.environ.get("SMTP_PASSWORD", "")          # set in Render, never in code
BREVO_API_KEY = env("BREVO_API_KEY")
CRM_ENDPOINT = env("CRM_ENDPOINT")                           # optional Google Apps Script web app URL

DAILY_CHAT_CAP = int(env("DAILY_CHAT_CAP", "2000"))          # cost guard: AI replies per day
CHAT_PER_IP = int(env("CHAT_PER_IP_PER_10MIN", "30"))
LEADS_PER_IP = int(env("LEADS_PER_IP_PER_HOUR", "5"))
MAX_MSG_CHARS = 1200
MAX_HISTORY = 20

IST = timezone(timedelta(hours=5, minutes=30))
SYSTEM_PROMPT = (Path(__file__).with_name("system_prompt.md")).read_text(encoding="utf-8")

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("smokyduck")

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 64 * 1024
client = anthropic.Anthropic(max_retries=2, timeout=45.0)   # reads ANTHROPIC_API_KEY

# ---------------------------------------------------------------- tiny in-memory rate limiter
_hits: dict[str, deque] = defaultdict(deque)
_lock = threading.Lock()
_day = {"date": None, "count": 0}

def client_ip() -> str:
    fwd = request.headers.get("X-Forwarded-For", "")
    return (fwd.split(",")[0].strip() if fwd else request.remote_addr) or "?"

def allow(bucket: str, limit: int, window: int) -> bool:
    now = time.time()
    key = f"{bucket}:{client_ip()}"
    with _lock:
        q = _hits[key]
        while q and q[0] < now - window:
            q.popleft()
        if len(q) >= limit:
            return False
        q.append(now)
        return True

def under_daily_cap() -> bool:
    today = datetime.now(IST).date()
    with _lock:
        if _day["date"] != today:
            _day.update(date=today, count=0)
        if _day["count"] >= DAILY_CHAT_CAP:
            return False
        _day["count"] += 1
        return True

# ---------------------------------------------------------------- CORS
@app.after_request
def cors(resp):
    origin = (request.headers.get("Origin") or "").rstrip("/")
    if origin in ALLOWED_ORIGINS or "*" in ALLOWED_ORIGINS:
        resp.headers["Access-Control-Allow-Origin"] = origin or "*"
        resp.headers["Vary"] = "Origin"
        resp.headers["Access-Control-Allow-Methods"] = "POST, GET, OPTIONS"
        resp.headers["Access-Control-Allow-Headers"] = "Content-Type"
        resp.headers["Access-Control-Max-Age"] = "86400"
    return resp

@app.route("/api/<path:_any>", methods=["OPTIONS"])
def preflight(_any):
    return ("", 204)

def origin_ok() -> bool:
    origin = (request.headers.get("Origin") or "").rstrip("/")
    return "*" in ALLOWED_ORIGINS or origin in ALLOWED_ORIGINS

# ---------------------------------------------------------------- lead handling
LEAD_FIELDS = [
    ("request_type", "Request"), ("name", "Name"), ("email", "Email"), ("phone", "Phone / WhatsApp"),
    ("company", "Company"), ("project_type", "Project type"), ("language_pair", "Language pair"),
    ("length", "Length"), ("deadline", "Deadline"), ("preferred_time", "Best time to call (IST)"),
    ("notes", "Notes"), ("page", "Page"), ("source", "Captured by"),
]
EMAIL_RE = re.compile(r"^[^@\s<>]{1,64}@[^@\s<>]{1,190}\.[A-Za-z]{2,}$")

def clean(v, n=300) -> str:
    return re.sub(r"[\r\n\t]+", " ", str(v or "")).strip()[:n]

def normalise_lead(raw: dict, source: str) -> dict:
    lead = {k: clean(raw.get(k), 1000 if k == "notes" else 300) for k, _ in LEAD_FIELDS}
    lead["request_type"] = lead["request_type"] or "Chat enquiry"
    lead["source"] = source
    return lead

def lead_problem(lead: dict) -> str | None:
    if not lead["name"]:
        return "name is missing"
    if not EMAIL_RE.match(lead["email"]):
        return "email looks invalid"
    if not lead["project_type"]:
        return "project type is missing"
    if lead["request_type"] == "Request a call" and not lead["phone"]:
        return "phone is missing"
    return None

def transcript_text(msgs) -> str:
    out = []
    for m in (msgs or [])[-16:]:
        if isinstance(m, dict) and m.get("role") in ("user", "assistant") and isinstance(m.get("content"), str):
            who = "Visitor" if m["role"] == "user" else "smokyDuck"
            out.append(f"{who}: {m['content'][:MAX_MSG_CHARS]}")
    return "\n".join(out)

def build_email(lead: dict, transcript: str):
    when = datetime.now(IST).strftime("%d %b %Y, %I:%M %p IST")
    subject = f"[Website chat] {lead['request_type']}: {lead['name']}" + (f" ({lead['project_type']})" if lead["project_type"] else "")
    rows = [(label, lead[k]) for k, label in LEAD_FIELDS if lead.get(k)]
    text = f"New lead from the smokyDuck website chat — {when}\n\n" + "\n".join(f"{l}: {v}" for l, v in rows)
    text += "\n\nReply to this email to answer the visitor directly."
    if transcript:
        text += "\n\n--- Chat transcript ---\n" + transcript
    trs = "".join(f'<tr><td style="padding:6px 12px 6px 0;color:#666;white-space:nowrap;vertical-align:top">{html.escape(l)}</td>'
                  f'<td style="padding:6px 0"><b>{html.escape(v)}</b></td></tr>' for l, v in rows)
    body = (f'<div style="font-family:Arial,sans-serif;font-size:14px;color:#111">'
            f'<p style="margin:0 0 12px"><b style="font-size:16px">New lead from the website chat</b><br>'
            f'<span style="color:#666">{when}</span></p><table style="border-collapse:collapse">{trs}</table>'
            f'<p style="color:#666">Reply to this email to answer the visitor directly.</p>')
    if transcript:
        body += (f'<p style="margin-top:20px;color:#666">Chat transcript</p>'
                 f'<pre style="white-space:pre-wrap;font-family:Arial,sans-serif;background:#f6f6f3;padding:12px;border-radius:6px">'
                 f'{html.escape(transcript)}</pre>')
    body += "</div>"
    return subject, text, body

def send_smtp(lead, subject, text, body):
    if not SMTP_PASSWORD:
        raise RuntimeError("SMTP_PASSWORD is not set")
    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = formataddr(("smokyDuck website chat", LEAD_FROM))
    msg["To"] = LEAD_TO
    msg["Reply-To"] = formataddr((lead["name"], lead["email"]))
    msg["Message-ID"] = make_msgid(domain=LEAD_FROM.split("@")[-1])
    msg.set_content(text)
    msg.add_alternative(body, subtype="html")
    ctx = ssl.create_default_context()
    if SMTP_PORT == 465:
        with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT, context=ctx, timeout=20) as s:
            s.login(SMTP_USER, SMTP_PASSWORD)
            s.send_message(msg)
    else:
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=20) as s:
            s.starttls(context=ctx)
            s.login(SMTP_USER, SMTP_PASSWORD)
            s.send_message(msg)

def send_brevo(lead, subject, text, body):
    if not BREVO_API_KEY:
        raise RuntimeError("BREVO_API_KEY is not set")
    payload = {
        "sender": {"name": "smokyDuck website chat", "email": LEAD_FROM},
        "to": [{"email": LEAD_TO}],
        "replyTo": {"email": lead["email"], "name": lead["name"]},
        "subject": subject, "textContent": text, "htmlContent": body,
    }
    req = urllib.request.Request("https://api.brevo.com/v3/smtp/email", data=json.dumps(payload).encode(),
                                 headers={"api-key": BREVO_API_KEY, "Content-Type": "application/json", "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=20) as r:
        if r.status >= 300:
            raise RuntimeError(f"Brevo returned {r.status}")

def send_crm(lead, transcript):
    """Copy the lead into the Google Sheets CRM (same web app the contact form uses)."""
    if not CRM_ENDPOINT:
        return
    data = {
        "formType": f"Chatbot – {lead['request_type']}", "name": lead["name"], "email": lead["email"],
        "phone": lead["phone"], "company": lead["company"], "services": lead["project_type"],
        "message": " | ".join(x for x in [
            f"Languages: {lead['language_pair']}" if lead["language_pair"] else "",
            f"Length: {lead['length']}" if lead["length"] else "",
            f"Deadline: {lead['deadline']}" if lead["deadline"] else "",
            f"Call time: {lead['preferred_time']}" if lead["preferred_time"] else "",
            lead["notes"]] if x),
        "page": lead["page"] or "chat", "submittedAt": datetime.now(timezone.utc).isoformat(),
    }
    req = urllib.request.Request(CRM_ENDPOINT, data=json.dumps(data).encode(), headers={"Content-Type": "text/plain;charset=utf-8"})
    with urllib.request.urlopen(req, timeout=20):
        pass

def deliver_lead(lead: dict, transcript: str) -> bool:
    """Email the lead to sales@ (and copy it to the CRM). True if the email went out."""
    subject, text, body = build_email(lead, transcript)
    sent = False
    try:
        if MAIL_TRANSPORT == "brevo":
            send_brevo(lead, subject, text, body)
            sent = True
        elif MAIL_TRANSPORT == "smtp":
            send_smtp(lead, subject, text, body)
            sent = True
        else:
            log.warning("MAIL_TRANSPORT=none: lead not emailed")
    except Exception:
        log.exception("Lead email failed")
    try:
        send_crm(lead, transcript)
        if MAIL_TRANSPORT == "none" and CRM_ENDPOINT:
            sent = True
    except Exception:
        log.exception("CRM copy failed")
    log.info("Lead %s from %s: email_sent=%s", lead["request_type"], lead["email"].split("@")[-1], sent)
    return sent

# ---------------------------------------------------------------- Claude
SUBMIT_LEAD_TOOL = {
    "name": "submit_lead",
    "description": ("Send a visitor's confirmed contact and project details to the SmokyDuck sales team by email. "
                    "Call only after the visitor has given at least their name, email and project type and has confirmed the details. "
                    "Never use placeholder or invented values."),
    "strict": True,
    "input_schema": {
        "type": "object",
        "additionalProperties": False,
        "properties": {
            "request_type": {"type": "string", "enum": ["Book a demo", "Request a call", "Quote request", "Free 30-second test", "Chat enquiry"]},
            "name": {"type": "string"},
            "email": {"type": "string"},
            "phone": {"type": "string", "description": "Phone or WhatsApp number, empty string if not given"},
            "company": {"type": "string", "description": "Empty string if not given"},
            "project_type": {"type": "string"},
            "language_pair": {"type": "string", "description": "e.g. English to Tamil; empty string if not given"},
            "length": {"type": "string", "description": "Minutes or word count; empty string if not given"},
            "deadline": {"type": "string", "description": "Empty string if not given"},
            "preferred_time": {"type": "string", "description": "Preferred call time; empty string if not given"},
            "notes": {"type": "string", "description": "Anything else useful, in one or two sentences; empty string if nothing"},
        },
        "required": ["request_type", "name", "email", "phone", "company", "project_type", "language_pair",
                     "length", "deadline", "preferred_time", "notes"],
    },
}

def sanitize_history(raw) -> list[dict]:
    msgs = []
    for m in (raw or [])[-MAX_HISTORY:]:
        if not isinstance(m, dict) or m.get("role") not in ("user", "assistant"):
            continue
        content = str(m.get("content") or "").strip()[:MAX_MSG_CHARS]
        if not content:
            continue
        if msgs and msgs[-1]["role"] == m["role"]:
            msgs[-1]["content"] += "\n\n" + content
        else:
            msgs.append({"role": m["role"], "content": content})
    while msgs and msgs[0]["role"] != "user":
        msgs.pop(0)
    return msgs if msgs and msgs[-1]["role"] == "user" else []

def text_of(resp) -> str:
    return "".join(b.text for b in resp.content if b.type == "text").strip()

def run_chat(history: list[dict], page: str) -> tuple[str, bool]:
    messages = list(history)
    lead_sent = False
    system = [{"type": "text", "text": SYSTEM_PROMPT, "cache_control": {"type": "ephemeral"}}]
    for _ in range(3):   # at most a couple of tool round-trips
        resp = client.messages.create(
            model=MODEL, max_tokens=2000, system=system, messages=messages,
            tools=[SUBMIT_LEAD_TOOL], output_config={"effort": EFFORT},
        )
        if resp.stop_reason == "refusal":
            return ("I can't help with that one, but our team can. [[email]] [[whatsapp]]", lead_sent)
        if resp.stop_reason != "tool_use":
            return (text_of(resp), lead_sent)
        messages.append({"role": "assistant", "content": resp.content})   # keep thinking + tool_use blocks as-is
        results = []
        for block in resp.content:
            if block.type != "tool_use":
                continue
            if block.name != "submit_lead" or lead_sent:
                results.append({"type": "tool_result", "tool_use_id": block.id, "is_error": True,
                                "content": "Not available." if block.name != "submit_lead" else "Lead already sent in this chat."})
                continue
            lead = normalise_lead({**(block.input or {}), "page": page}, "AI chat")
            problem = lead_problem(lead)
            if problem:
                results.append({"type": "tool_result", "tool_use_id": block.id, "is_error": True,
                                "content": f"Not sent: {problem}. Ask the visitor for it."})
                continue
            ok = deliver_lead(lead, transcript_text(history))
            lead_sent = lead_sent or ok
            results.append({"type": "tool_result", "tool_use_id": block.id, "is_error": not ok,
                            "content": "Sent to the sales team." if ok else "Sending failed. Offer email or WhatsApp instead."})
        messages.append({"role": "user", "content": results})
    return (text_of(resp) or "Our team will pick this up. [[email]] [[whatsapp]]", lead_sent)

# ---------------------------------------------------------------- routes
@app.get("/")
@app.get("/health")
def health():
    return jsonify(ok=True, service="smokyduck-chat", model=MODEL)

@app.post("/api/chat")
def chat():
    if not origin_ok():
        return jsonify(error="forbidden"), 403
    if not allow("chat", CHAT_PER_IP, 600) or not under_daily_cap():
        return jsonify(error="rate_limited"), 429
    body = request.get_json(silent=True) or {}
    history = sanitize_history(body.get("messages"))
    if not history:
        return jsonify(error="bad_request"), 400
    page = clean(body.get("page"), 120)
    try:
        reply, lead_sent = run_chat(history, page)
    except anthropic.RateLimitError:
        log.warning("Claude rate limited")
        return jsonify(error="rate_limited"), 429
    except anthropic.APIStatusError as e:
        log.error("Claude API error %s: %s", e.status_code, e.message)
        return jsonify(error="ai_unavailable"), 502
    except anthropic.APIConnectionError:
        log.error("Claude connection error")
        return jsonify(error="ai_unavailable"), 502
    return jsonify(reply=reply, lead_sent=lead_sent)

@app.post("/api/lead")
def lead():
    if not origin_ok():
        return jsonify(error="forbidden"), 403
    if not allow("lead", LEADS_PER_IP, 3600):
        return jsonify(error="rate_limited"), 429
    body = request.get_json(silent=True) or {}
    if body.get("website_hp"):                       # honeypot: pretend success
        return jsonify(ok=True)
    data = normalise_lead(body, "Chat form")
    problem = lead_problem(data)
    if problem:
        return jsonify(error="invalid", detail=problem), 400
    if not deliver_lead(data, transcript_text(body.get("transcript"))):
        return jsonify(error="send_failed"), 502
    return jsonify(ok=True)

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(env("PORT", "8000")), debug=False)
