/* smokyDuck chat — AI assistant + lead capture.
   - Talks to the smokyDuck backend (Claude) at SD_CONFIG.chatApi.
   - If the backend is not set or can't be reached, it falls back to the
     built-in FAQ answers below, so the chat never goes dead.
   - "Book a demo" / "Request a call" open a short form; leads go to sales@.
   - Any element with data-chat="demo|call|email|whatsapp|open" opens the chat. */
(function () {
  "use strict";
  var C = window.SD_CONFIG || {};
  var API = (C.chatApi || "").replace(/\/+$/, "");
  var WA = C.whatsapp || "918866666447";
  var SALES = C.salesEmail || "sales@smokyduckstudio.com";
  var DEMO = !!C.chatDemo; /* preview only: fakes the backend */
  var WA_PREFILL = "Hi smokyDuck - I came from your website chat";
  var SAMPLES = "https://drive.google.com/drive/folders/1brroOrcgjQAq9oTcISWgFzOkKJaJQJRE";

  /* ---------- offline FAQ (used when the AI backend is unavailable) ---------- */
  var TOPICS = [
    { k: ["language", "hindi", "tamil", "telugu", "bengali", "marathi", "gujarati", "urdu", "kannada", "malayalam", "odia", "punjabi", "assamese", "english", "bhasha"],
      a: "We work in all Indian languages, including Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Urdu, Kannada, Malayalam, Odia, Punjabi and Assamese, plus English. Which language pair do you need?" },
    { k: ["price", "pricing", "cost", "rate", "charge", "quote", "budget", "how much", "fees"],
      a: "Voice-over and dubbing are priced per finished minute, translation per word. Every project is quoted on its own. Share a few details and our team will send you a quote.", act: ["demo", "email"] },
    { k: ["job", "career", "hiring", "vacancy", "work for you", "freelance", "audition", "i am a voice", "i'm a voice", "i am a translator"],
      a: "Lovely to hear! We work with voice artists, dubbing artists, translators, subtitlers and sound engineers. Apply with your languages and a demo link on our Careers page.", act: ["careers"] },
    { k: ["portfolio", "sample", "example", "your work", "previous work", "show me", "past work", "reel"],
      a: "Our sample library has more voices and styles than the website shows. Want a free 30-second test on your own clip?", act: ["samples", "demo"] },
    { k: ["free", "test", "trial", "try"],
      a: "Yes, you can try us first. Send a clip of up to 30 seconds and we'll dub it into the language you need, free. One free test per company.", act: ["demo"] },
    { k: ["hybrid", "ai + human", "ai and human", "human review", "post-edit", "post edit"],
      a: "Our Hybrid Studio gives you AI speed with a human safety net: AI does the first pass, then native linguists and voice directors check and polish every line. It's quoted separately." },
    { k: ["urgent", "rush", "fast", "deadline", "turnaround", "tat", "asap", "quick"],
      a: "We're built for urgent jobs. Tell us your deadline and we'll confirm a delivery time in the quote. For the fastest reply, message us on WhatsApp.", act: ["whatsapp"] },
    { k: ["nda", "confidential", "secure", "security", "privacy"], a: "Yes, we sign an NDA before you share any files." },
    { k: ["translat", "document", "website", "app "], a: "Yes, translation is a service on its own: documents, websites, apps, courses and marketing in any Indian language." },
    { k: ["subtitl", "caption", "srt", "transcri"], a: "We make accurate, well-timed subtitles in any Indian language, as SRT or VTT files or burned into the video, plus transcripts." },
    { k: ["dub", "lip", "sync", "film", "series", "animation", "youtube"], a: "We dub films, series, animation, YouTube videos and ads into Indian languages with real voice artists, synced to picture.", act: ["demo"] },
    { k: ["voice over", "voiceover", "voice-over", "narration", "ivr", "commercial"], a: "We record voice-overs with real voice artists in every Indian language, for commercials, e-learning, explainers, IVR and corporate films." },
    { k: ["where", "location", "studio", "agra", "delhi", "mumbai", "office"], a: "We have recording studios in Agra, Delhi and Mumbai, and translators around the globe." },
    { k: ["service", "what do you do", "offer"], a: "Our Human Studio does voice-over, dubbing, translation, subtitling and accessibility (SDH and audio description). Hybrid Studio pairs AI with human review, and AI Studio does AI dubbing, AI video and AI-assisted translation." }
  ];
  function offline(raw) {
    var t = " " + raw.toLowerCase() + " ";
    if (/\b(person|someone|agent|call me|phone|speak to|talk to)\b/.test(t)) return { a: "Of course. Pick how you'd like to reach our team:", act: ["call", "whatsapp", "email"] };
    if (/^(hi|hello|hey|namaste|hii+|good (morning|afternoon|evening))\b/i.test(raw.trim())) return { a: "Quack! Ask me about languages, services, samples or our free 30-second test." };
    for (var i = 0; i < TOPICS.length; i++) for (var j = 0; j < TOPICS[i].k.length; j++) if (t.indexOf(TOPICS[i].k[j]) > -1) return TOPICS[i];
    return { a: "I'm not sure about that one, but our team can help.", act: ["whatsapp", "email"] };
  }

  /* ---------- helpers ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function md(s) { /* tiny, safe formatter: **bold**, line breaks, [label](https://…) */
    s = esc(s);
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+|mailto:[^)\s]+)\)/g, function (_, l, u) { return '<a href="' + u + '" target="_blank" rel="noopener">' + l + "</a>"; });
    return s.split(/\n{2,}/).map(function (p) { return "<p>" + p.replace(/\n/g, "<br>") + "</p>"; }).join("");
  }
  function waUrl(extra) { return "https://wa.me/" + WA + "?text=" + encodeURIComponent(WA_PREFILL + (extra ? " - " + extra : "")); }
  function mailUrl() { return "mailto:" + SALES + "?subject=" + encodeURIComponent("Project enquiry from the website chat") + "&body=" + encodeURIComponent("Hi smokyDuck team,\n\nProject type:\nLanguage pair:\nLength:\nDeadline:\n\nThanks!"); }

  var ACTIONS = {
    demo: { label: "Book a demo" },
    call: { label: "Request a call" },
    email: { label: "Email us", href: mailUrl },
    whatsapp: { label: "WhatsApp us", href: function () { return waUrl(); }, ext: true },
    samples: { label: "Open the sample library", href: function () { return SAMPLES; }, ext: true },
    careers: { label: "Careers page", href: function () { return "careers.html"; } }
  };
  function actHtml(list) {
    return '<div class="sdchat-acts">' + list.filter(function (k) { return ACTIONS[k]; }).map(function (k) {
      var a = ACTIONS[k];
      if (a.href) return '<a class="sdchat-act" data-act="' + k + '" href="' + esc(a.href()) + '"' + (a.ext ? ' target="_blank" rel="noopener"' : "") + ">" + a.label + " <span>→</span></a>";
      return '<button class="sdchat-act" type="button" data-act="' + k + '">' + a.label + " <span>→</span></button>";
    }).join("") + "</div>";
  }

  /* ---------- UI ---------- */
  var DUCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.2" cy="8" r="4.6" fill="#facc15"/><path d="M15.7 6.1h3.6a3.6 3.6 0 0 1-3.6 3.6z" fill="#f97316"/><path d="M3.2 12.8h11.6a3.6 3.6 0 0 1 0 7.2H6.8a3.6 3.6 0 0 1-3.6-3.6z" fill="#facc15"/><circle cx="11.6" cy="7.2" r=".9" fill="#0a0a0a"/></svg>';
  var root = document.createElement("div");
  root.className = "sdchat";
  root.innerHTML =
    '<button class="sdchat-btn" type="button" aria-label="Chat with smokyDuck" aria-expanded="false">' + DUCK + "</button>" +
    '<section class="sdchat-panel" role="dialog" aria-label="smokyDuck chat" hidden>' +
      '<header><span class="sdchat-av">' + DUCK + '</span><div><p class="sdchat-name">smoky<span>D</span>uck.</p><p class="sdchat-sub">AI assistant · our team follows up</p></div>' +
      '<button class="sdchat-x" type="button" aria-label="Close chat">×</button></header>' +
      '<nav class="sdchat-bar" aria-label="Contact options">' +
        '<button type="button" data-act="demo">Book a demo</button><button type="button" data-act="call">Request a call</button>' +
        '<a data-act="email" href="' + esc(mailUrl()) + '">Email us</a><a data-act="whatsapp" href="' + esc(waUrl()) + '" target="_blank" rel="noopener">WhatsApp</a>' +
      "</nav>" +
      '<div class="sdchat-log" aria-live="polite"></div>' +
      '<form class="sdchat-form"><input type="text" placeholder="Ask about languages, samples, quotes…" aria-label="Your message" maxlength="600" autocomplete="off"><button type="submit" aria-label="Send">Send</button></form>' +
      '<p class="sdchat-note">AI answers can be imperfect. Our team confirms every quote.</p>' +
    "</section>";
  document.body.appendChild(root);

  var btn = root.querySelector(".sdchat-btn"), panel = root.querySelector(".sdchat-panel"),
      log = root.querySelector(".sdchat-log"), form = root.querySelector(".sdchat-form"), input = form.querySelector("input");

  var history = []; /* [{role, content}] sent to the backend */
  var busy = false;

  function scroll() { log.scrollTop = log.scrollHeight; }
  function bubble(who, html) {
    var d = document.createElement("div");
    d.className = "sdchat-msg " + who;
    d.innerHTML = html;
    log.appendChild(d); scroll();
    return d;
  }
  function botSay(text, acts) { return bubble("bot", md(text) + (acts && acts.length ? actHtml(acts) : "")); }
  function typing() { return bubble("bot sdchat-wait", '<p><span class="sdchat-dots"><i></i><i></i><i></i></span> Hold my smoke…</p>'); }

  /* the AI can append [[demo]] [[call]] [[email]] [[whatsapp]] [[samples]] [[careers]] to show buttons */
  function parseActs(text) {
    var acts = [];
    text = text.replace(/\[\[(demo|call|email|whatsapp|samples|careers)\]\]/g, function (_, k) { if (acts.indexOf(k) < 0) acts.push(k); return ""; });
    return { text: text.replace(/[ \t]+\n/g, "\n").trim(), acts: acts };
  }

  function fakeReply(msg) { /* preview only */
    var r = offline(msg);
    return new Promise(function (res) { setTimeout(function () { res({ reply: r.a + (r.act ? " " + r.act.map(function (k) { return "[[" + k + "]]"; }).join(" ") : "") }); }, 900); });
  }
  function callApi(path, body) {
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 70000); /* free hosting can take ~1 min to wake */
    return fetch(API + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { clearTimeout(timer); return r.json().then(function (j) { if (!r.ok) throw j; return j; }); }, function (e) { clearTimeout(timer); throw e; });
  }

  function ask(text) {
    text = text.trim();
    if (!text || busy) return;
    bubble("me", "<p>" + esc(text) + "</p>");
    history.push({ role: "user", content: text });
    busy = true;
    var w = typing();
    var p = DEMO ? fakeReply(text) : API ? callApi("/api/chat", { messages: history.slice(-20), page: location.pathname }) : Promise.reject("offline");
    p.then(function (j) {
      w.remove();
      var r = parseActs(j.reply || "");
      history.push({ role: "assistant", content: j.reply || "" });
      botSay(r.text || "Quack! Could you say that another way?", r.acts);
    }).catch(function (e) {
      w.remove();
      history.pop();
      var r = offline(text);
      if (e && e.error === "rate_limited") r = { a: "I'm getting a lot of questions right now. Our team can pick this up directly:", act: ["whatsapp", "email"] };
      botSay(r.a, r.act);
    }).then(function () { busy = false; });
  }

  /* ---------- lead form (Book a demo / Request a call) ---------- */
  var TYPES = ["Dubbing", "Voice-over", "Translation", "Subtitling", "Accessibility (SDH / audio description)", "Hybrid (AI + human review)", "AI services", "Free 30-second test", "Not sure yet"];
  function leadForm(kind) {
    var call = kind === "call";
    bubble("me", "<p>" + (call ? "Request a call" : "Book a demo") + "</p>");
    botSay(call ? "Quack! Leave your number and a good time, and someone from our team will call you." : "Quack! Tell us a little about the project and we'll set up a demo, usually with a free 30-second test on your own clip.");
    var f = document.createElement("form");
    f.className = "sdchat-msg bot sdchat-lead";
    f.innerHTML =
      '<label>Name<input name="name" required maxlength="80" autocomplete="name"></label>' +
      '<label>Email<input name="email" type="email" required maxlength="120" autocomplete="email"></label>' +
      '<label><span>Phone / WhatsApp' + (call ? "" : " <em>(optional)</em>") + '</span><input name="phone" type="tel" maxlength="30" autocomplete="tel"' + (call ? " required" : "") + "></label>" +
      '<label>Project type<select name="project_type" required><option value="">Choose…</option>' + TYPES.map(function (t) { return "<option>" + esc(t) + "</option>"; }).join("") + "</select></label>" +
      '<label>Language pair<input name="language_pair" required maxlength="80" placeholder="e.g. English → Tamil, Telugu"></label>' +
      '<label>Length<input name="length" required maxlength="80" placeholder="e.g. 12-min video, 4,000 words"></label>' +
      (call ? '<label><span>Best time to call <em>(IST)</em></span><input name="preferred_time" maxlength="80" placeholder="e.g. weekdays after 3 pm"></label>' : "") +
      '<input name="website_hp" tabindex="-1" autocomplete="off" class="sdchat-hp" aria-hidden="true">' +
      '<button type="submit">' + (call ? "Request my call" : "Book my demo") + " →</button>" +
      '<p class="sdchat-fine">Sent to our sales team only. See <a href="legal.html">Privacy</a>.</p>';
    log.appendChild(f); scroll();
    var first = f.querySelector("input"); setTimeout(function () { first.focus(); }, 60);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      var data = { request_type: call ? "Request a call" : "Book a demo" };
      new FormData(f).forEach(function (v, k) { data[k] = String(v).trim(); });
      if (data.website_hp) return; /* bot */
      delete data.website_hp;
      data.page = location.pathname;
      data.transcript = history.slice(-12);
      var b = f.querySelector("button"); b.disabled = true; b.textContent = "Waddling it over…";
      var p = DEMO ? new Promise(function (r) { setTimeout(function () { r({ ok: true }); }, 900); }) : API ? callApi("/api/lead", data) : Promise.reject("offline");
      p.then(function () { leadDone(f, data); })
       .catch(function () { b.disabled = false; b.textContent = call ? "Request my call →" : "Book my demo →"; leadFail(data); });
    });
  }
  function leadDone(f, data) {
    if (f) f.classList.add("is-sent"), f.querySelectorAll("input,select,button").forEach(function (x) { x.disabled = true; });
    var who = data && data.name ? ", " + data.name.split(" ")[0] : "";
    history.push({ role: "assistant", content: "(Lead details sent to the sales team.)" });
    botSay("Done" + who + "! Your details are with our sales team at **" + SALES + "**, and a person will get back to you soon, usually the same working day. Want a faster reply? Message us on WhatsApp.", ["whatsapp"]);
  }
  function leadFail(data) {
    var body = Object.keys(data).filter(function (k) { return k !== "transcript"; }).map(function (k) { return k.replace(/_/g, " ") + ": " + data[k]; }).join("\n");
    var href = "mailto:" + SALES + "?subject=" + encodeURIComponent(data.request_type + " — " + data.name) + "&body=" + encodeURIComponent(body);
    bubble("bot", "<p>Hmm, that didn't go through. You can send the same details by email or WhatsApp:</p>" +
      '<div class="sdchat-acts"><a class="sdchat-act" href="' + esc(href) + '">Email these details <span>→</span></a><a class="sdchat-act" href="' + esc(waUrl(data.request_type)) + '" target="_blank" rel="noopener">WhatsApp us <span>→</span></a></div>');
  }

  /* ---------- open / close ---------- */
  var started = false;
  function greet() {
    started = true;
    botSay("Quack! I'm **smokyDuck**. What are we making sound local today?\n\nAsk me anything about dubbing, voice-over, translation or subtitles, or pick an option:", ["demo", "call", "email", "whatsapp"]);
    if (API && !DEMO) fetch(API + "/health").catch(function () {}); /* wake the server early */
  }
  function open(on, kind) {
    panel.hidden = !on;
    btn.setAttribute("aria-expanded", on ? "true" : "false");
    root.classList.toggle("is-open", on);
    if (on && !started) greet();
    if (on && kind) run(kind);
    else if (on) setTimeout(function () { input.focus(); }, 50);
  }
  function run(k) {
    if (k === "demo" || k === "call") return leadForm(k);
    if (k === "email") { location.href = mailUrl(); return; }
    if (k === "whatsapp") { window.open(waUrl(), "_blank", "noopener"); return; }
  }

  btn.addEventListener("click", function () { open(panel.hidden); });
  root.querySelector(".sdchat-x").addEventListener("click", function () { open(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) { open(false); btn.focus(); } });
  form.addEventListener("submit", function (e) { e.preventDefault(); ask(input.value); input.value = ""; });
  root.addEventListener("click", function (e) {
    var t = e.target.closest("button[data-act]");
    if (t && (t.dataset.act === "demo" || t.dataset.act === "call")) { e.preventDefault(); leadForm(t.dataset.act); }
  });
  /* page-wide hooks, e.g. the homepage "Book a demo" button */
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-chat]");
    if (!t || root.contains(t)) return;
    e.preventDefault();
    var k = t.getAttribute("data-chat");
    open(true, k === "open" ? null : k);
  });
  if (/[#&]chat=(demo|call)/.test(location.hash)) open(true, RegExp.$1);
})();
