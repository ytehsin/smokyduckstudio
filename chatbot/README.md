# smokyDuck chat backend

The AI side of the website chat. A small Python (Flask) service that:

- answers visitors' questions with Claude (`claude-haiku-5-5`), using `system_prompt.md`
- emails "Book a demo" / "Request a call" leads to **sales@smokyduckstudio.com** (with the chat transcript; hit Reply to answer the visitor)
- can also copy each lead into the Google Sheets CRM

The website part is `assets/js/chat.js` (+ the chat styles in `assets/css/site.css`). It talks to this service at the URL set in `assets/js/config.js` → `chatApi`. If `chatApi` is empty or the service is down, the chat falls back to the built-in FAQ answers and email/WhatsApp buttons, so it never goes dead.

> This `chatbot/` folder is **not** part of the website upload. Leave it out of the FileZilla upload, like `_tools` and `_guides`.

---

## ⚠️ Email on Render's free plan

Render's **free** plan blocks outgoing email on SMTP ports (25, 465, 587), so Hostinger SMTP (`smtp.hostinger.com:465`) **will not work on the free plan**. Two ways round it, both supported by the code:

| Option | Cost | What you set |
|---|---|---|
| **B. Hostinger SMTP** (chosen, 5 Dec 2026) | Render Starter plan, about $7/month | `MAIL_TRANSPORT=smtp`, `SMTP_PASSWORD` |
| A. Brevo email API (free alternative) | Free (300 emails/day) | `MAIL_TRANSPORT=brevo`, `BREVO_API_KEY` |

Either way, the email arrives in sales@ looking the same.

---

## 1. Get a Claude API key

1. Go to **console.anthropic.com**, sign in (or sign up) and add a little credit under **Billing** (Haiku is very cheap: a few paise per chat reply).
2. **API keys → Create key** → name it `smokyduck-chat` → copy it. Keep it private; you'll paste it into Render only.
3. Optional but smart: **Limits → set a monthly spend limit** (e.g. $10).

## 2. (Only if you switch to option A) Set up Brevo for lead emails

1. Sign up free at **brevo.com**.
2. **Senders, domains & IPs → Senders → Add a sender**: name `smokyDuck website chat`, email `sales@smokyduckstudio.com`. Brevo emails a confirmation link to sales@; open it in Hostinger webmail and click it.
3. (Recommended, stops leads landing in spam) **Domains → Add domain → smokyduckstudio.com**, then add the DNS records Brevo shows in the Hostinger account that holds the domain (DNS / Nameservers → DNS records).
4. **SMTP & API → API keys → Generate a new API key** → name `smokyduck-chat` → copy it.

## 3. Put the code on Render

1. Sign in at **render.com** with GitHub (the account that owns `ytehsin/smokyduckstudio`).
2. **New → Web Service** → pick the `smokyduckstudio` repo.
3. Fill in:
   - **Name:** `smokyduck-chat`
   - **Region:** Singapore (closest to India)
   - **Branch:** `main`
   - **Root Directory:** `chatbot`
   - **Runtime:** Python 3
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `gunicorn app:app --workers 1 --threads 8 --timeout 90 --bind 0.0.0.0:$PORT`
   - **Instance type:** **Starter** (needed for Hostinger SMTP; also never sleeps)
   - **Health Check Path** (under Advanced): `/health`
4. Add the environment variables in step 4 below, then **Create Web Service**.
5. When the deploy finishes, Render shows the address, e.g. `https://smokyduck-chat.onrender.com`. Open `…/health` in a browser; you should see `{"ok": true, …}`.

(There's also a `render.yaml` Blueprint in this folder if you prefer **New → Blueprint**.)

## 4. Environment variables (Render → your service → Environment)

Passwords and keys go **only** here, never in the code or on GitHub. Render keeps them encrypted.

| Key | Value |
|---|---|
| `ANTHROPIC_API_KEY` | the Claude key from step 1 |
| `MAIL_TRANSPORT` | `smtp` (or `brevo` for option A) |
| `BREVO_API_KEY` | the Brevo key from step 2 (option A only) |
| `SMTP_PASSWORD` | the **sales@smokyduckstudio.com mailbox password** (option B only) |
| `LEAD_TO` | `sales@smokyduckstudio.com` |
| `LEAD_FROM` | `sales@smokyduckstudio.com` |
| `ALLOWED_ORIGINS` | `https://smokyduckstudio.com,https://www.smokyduckstudio.com` |
| `CRM_ENDPOINT` | optional: the Google Apps Script web-app URL from `assets/js/config.js` (`formEndpoint`) to also log leads in the CRM sheet |

### Adding the SMTP password safely (option B)

1. Render dashboard → **smokyduck-chat** → **Environment** → **Add Environment Variable**.
2. Key: `SMTP_PASSWORD`. Value: type the sales@ mailbox password yourself. Don't paste it in any chat, email or file.
3. **Save Changes**. Render redeploys automatically and the app reads it from there.
4. If the password ever changes in Hostinger, update it here too, or lead emails will stop.

The other SMTP settings already default to Hostinger (`smtp.hostinger.com`, port `465`, SSL, user `sales@smokyduckstudio.com`). Override with `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` only if needed.

### Optional tuning

| Key | Default | What it does |
|---|---|---|
| `CLAUDE_MODEL` | `claude-haiku-5-5` | which Claude model answers |
| `CLAUDE_EFFORT` | `low` | thinking effort (`low` is fast and cheap) |
| `DAILY_CHAT_CAP` | `2000` | max AI replies per day (cost guard); after that the chat uses the FAQ fallback |
| `CHAT_PER_IP_PER_10MIN` | `30` | per-visitor message limit |
| `LEADS_PER_IP_PER_HOUR` | `5` | per-visitor lead limit |

## 5. Switch the website over

1. In `assets/js/config.js` set `chatApi: "https://smokyduck-chat.onrender.com"` (your Render address, no trailing slash).
2. Run `python3 _tools/build.py`, then upload the site to Hostinger as usual (not the `chatbot/` folder).
3. Test: open the site → duck button → ask a question → then **Book a demo** with your own email. The lead should arrive in sales@ within a minute.

## Good to know

- **Free plan sleeps.** After 15 minutes with no visitors Render pauses the service; the first message after that can take up to a minute while it wakes. The chat pings the server as soon as someone opens it and shows "Hold my smoke…" while it waits. The Starter plan ($7/month) never sleeps.
- **Logs:** Render → smokyduck-chat → Logs. Each lead logs one line (no visitor details beyond the email domain).
- **Editing what the bot knows:** change `system_prompt.md`, push to GitHub, then Render → **Manual Deploy → Deploy latest commit**.
- **Run locally:** `cd chatbot && pip install -r requirements.txt && ANTHROPIC_API_KEY=... MAIL_TRANSPORT=none ALLOWED_ORIGINS=* flask --app app run --port 8000`
