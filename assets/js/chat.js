/* smokyDuck chat — free, runs entirely in the browser.
   - Answers from the built-in knowledge below (no paid AI, no server).
   - Doesn't understand? It offers a human: WhatsApp or email.
   - "Book a demo" / "Request a call" open a short form. Leads go to sales@
     through FormSubmit (free) and are copied to the CRM sheet (formEndpoint).
   - Optional: if SD_CONFIG.chatApi is set to a free AI endpoint later, it is
     asked first and these answers become the fallback.
   - Any element with data-chat="demo|call|email|whatsapp|open" opens the chat. */
(function () {
  "use strict";
  var C = window.SD_CONFIG || {};
  var API = (C.chatApi || "").replace(/\/+$/, "");
  var WA = C.whatsapp || "918866666447";
  var SALES = C.salesEmail || "sales@smokyduckstudio.com";
  var DEMO = !!C.chatDemo; /* preview only: don't really send leads */
  var WA_PREFILL = "Hi smokyDuck - I came from your website chat";
  var SAMPLES = "https://drive.google.com/drive/folders/1brroOrcgjQAq9oTcISWgFzOkKJaJQJRE";

  /* ---------- knowledge: each topic = keywords + answer (+ buttons) ----------
     Keep answers short. Never prices, deadlines, artist names or the GST number. */
  var TOPICS = [
    { k: ["book", "demo", "schedule", "meeting", "appointment", "consultation"],
      a: "Happy to set that up! Pick one:", act: ["demo", "call", "whatsapp"] },
    { k: ["career", "job", "hiring", "vacancy", "work for you", "work with you", "freelance", "audition", "internship", "intern", "i am a voice", "i'm a voice", "voice artist here", "i am a translator", "apply", "naukri"],
      a: "Lovely! We work with voice artists, translators, subtitlers and sound engineers. Apply on our Careers page with your languages and a demo link.", act: ["careers"] },
    { k: ["price", "pricing", "cost", "rate", "rates", "charge", "quote", "quotation", "budget", "how much", "fees", "kitna", "paisa", "per minute", "per word", "cheap", "discount", "estimate"],
      a: "Every project is quoted on its own. Voice-over and dubbing are priced per finished minute, translation per word. Share a few details and our team will send a quote.", act: ["demo", "whatsapp"] },
    { k: ["urgent", "rush", "deadline", "turnaround", "tat", "asap", "how long", "how fast", "how soon", "delivery time", "kab tak", "time does it take"],
      a: "We're built for urgent work. Tell us your deadline and the team will confirm a delivery time with the quote.", act: ["whatsapp", "demo"] },
    { k: ["free test", "free trial", "trial", "test dub", "try you", "try first", "sample dub", "free sample", "free"],
      a: "Yes! Send a clip of up to 30 seconds and we'll dub it into your language, free. One free test per company.", act: ["demo"] },
    { k: ["sample", "portfolio", "example", "your work", "previous work", "past work", "showreel", "reel", "show me", "listen", "demo reel"],
      a: "Our sample library has more voices and styles than the website. Want a free 30-second test on your own clip too?", act: ["samples", "demo"] },
    { k: ["hybrid", "ai + human", "ai and human", "human review", "post-edit", "post edit", "mix of ai"],
      a: "Hybrid Studio: AI does the first pass, then native linguists and voice directors check and polish every line. Great for e-learning, explainers and big libraries. Quoted separately." },
    { k: ["ai dub", "ai voice", "artificial", "clone", "cloning", "synthetic", "machine", "text to speech", "tts", "ai video", "ai studio", "ai translation", " ai "],
      a: "Three ways to work: Human (real artists), Hybrid (AI first pass, human-checked) and AI (fully automated, fastest). Each is labelled and quoted separately, and we never use AI without telling you." },
    { k: ["who are the artists", "who is your", "who is the", "your voice artist", "your artists", "artist name", "which artist", "who will voice", "who is the voice", "voice name", "male voice", "female voice", "kid voice", "child voice", "casting", "gender"],
      a: "We cast from native male, female and character voices for each language. Tell us the style you need and we'll share matching samples.", act: ["samples", "demo"] },
    { k: ["real voice", "human voice", "real people", "real person", "actor", "voice artist", "are you human", "real human"],
      a: "Our voice-over and dubbing use real human voice artists. AI voices are a separate option you choose." },
    { k: ["nda", "confidential", "secure", "security", "privacy", "data safe", "leak"],
      a: "Yes, we sign an NDA before you share any files." },
    { k: ["own", "rights", "copyright", "usage", "license", "licence", "buyout"],
      a: "You own the recordings once paid, for the usage agreed in the quote. We never clone or reuse a voice without the artist's written consent." },
    { k: ["client", "brands", "worked with", "who have you", "customers", "references", "trusted"],
      a: "We've worked with Truecaller, Cleartrip, Remitly and Decathlon, and YouTube creators like Yes Theory and Dantic. 50M+ views on videos we've dubbed." },
    { k: ["gst", "tax number", "pan", "registration number", "invoice", "billing", "payment", "pay "],
      a: "Quotes and invoices come from Golden Throat Voice Studios, our parent studio. Registration details are on our Legal page. For billing questions, email our team.", act: ["email"] },
    { k: ["e-learning", "elearning", "course", "lms", "training", "module", "scorm", "education"],
      a: "Yes, e-learning is a core service: translated course content, quizzes and on-screen text, plus voice-over and subtitles, in any Indian language." },
    { k: ["sdh", "deaf", "hard of hearing", "audio description", "blind", "accessib", "low vision"],
      a: "Yes. We make SDH subtitles (with speaker IDs and sound cues) and audio description for blind and low-vision viewers, in English and Indian languages." },
    { k: ["subtitl", "caption", "srt", "vtt", "transcri", "closed caption"],
      a: "We make accurate, well-timed subtitles in any Indian language, as SRT or VTT files or burned in, plus transcripts." },
    { k: ["translat", "document", "website", "app ", "localis", "localiz", "transcreat", "marketing copy"],
      a: "Translation is a service on its own: documents, websites, apps, courses and marketing, between English and all Indian languages, by native linguists." },
    { k: ["dub", "lip", "sync", "film", "movie", "series", "ott", "animation", "cartoon", "youtube", "web series"],
      a: "We dub films, series, animation, YouTube videos and ads into Indian languages with native voice actors, synced to picture.", act: ["demo"] },
    { k: ["voice over", "voiceover", "voice-over", "vo ", "narration", "ivr", "commercial", "advert", " ad ", "ads", "explainer", "corporate film", "announcement"],
      a: "We record voice-overs with real voice artists in every Indian language: ads, e-learning, explainers, documentaries, IVR and corporate films.", act: ["samples"] },
    { k: ["format", "wav", "mp3", "mp4", "file type", "deliverable", "stems", "m&e", "loudness"],
      a: "We deliver broadcast-ready audio and video in the formats you need (WAV, MP3, MP4, stems, SRT/VTT and more). Tell us your specs and we'll match them." },
    { k: ["how does it work", "process", "steps", "how do i start", "get started", "how to start", "procedure"],
      a: "Simple: share your script or video, we quote, cast and translate, record and mix, then deliver for your review. Want to start with a free 30-second test?", act: ["demo"] },
    { k: ["where", "location", "studio", "agra", "delhi", "mumbai", "office", "address", "based"],
      a: "We have recording studios in Agra, Delhi and Mumbai, and translators around the globe." },
    { k: ["language", "hindi", "tamil", "telugu", "bengali", "bangla", "marathi", "gujarati", "urdu", "kannada", "malayalam", "odia", "oriya", "punjabi", "assamese", "english", "bhojpuri", "konkani", "sanskrit", "nepali", "sindhi", "maithili", "bhasha", "regional"],
      a: "We work in all Indian languages, including Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Urdu, Kannada, Malayalam, Odia, Punjabi and Assamese, plus English. Which pair do you need?" },
    { k: ["service", "what do you do", "what you do", "offer", "about you", "who are you", "smokyduck"],
      a: "We're an Indian-language dubbing and localisation studio: voice-over, dubbing, translation, subtitling and accessibility, plus Hybrid and AI options. What's your project?" },
    { k: ["thank", "thanks", "great", "awesome", "cool", "ok ", "okay ", "shukriya", "dhanyavad"],
      a: "Quack! Anytime. Anything else I can help with?" },
    { k: ["bye", "goodbye", "see you"], a: "Waddle back anytime. Quack!" }
  ];
  var HUMAN = /\b(human|person|someone|agent|representative|call me|phone|speak to|talk to|contact|baat)\b/;
  var GREET = /^(hi+|hello|hey|hola|namaste|namaskar|salaam|good (morning|afternoon|evening)|yo)\b/i;
  var NOT_SURE = { a: "Hmm, I'm not sure about that one. Let me connect you with a human:", act: ["whatsapp", "email"] };

  /* intents that win even if other words match (job seekers, tax numbers) */
  var FIRST = [{ re: /\b(jobs?|career|careers|hiring|vacanc|audition|internship|apply)/, i: 1 }, { re: /\b(gst|pan number|tax number)\b/, i: 0 }];
  FIRST[1].i = TOPICS.map(function (x) { return x.k[0]; }).indexOf("gst");
  FIRST[0].i = TOPICS.map(function (x) { return x.k[0]; }).indexOf("career");
  function norm(s) { return " " + s.toLowerCase().replace(/[^\w\s+&'-]/g, " ").replace(/\s+/g, " ") + " "; }
  function answer(raw) {
    var t = norm(raw);
    if (HUMAN.test(t) && !/human (voice|studio|review)/.test(t)) return { a: "Of course. Pick how you'd like to reach our team:", act: ["whatsapp", "email", "call"] };
    if (GREET.test(raw.trim()) && raw.trim().split(/\s+/).length <= 3) return { a: "Quack! What are we making sound local today?" };
    for (var o = 0; o < FIRST.length; o++) if (FIRST[o].re.test(t)) return TOPICS[FIRST[o].i];
    var best = null, top = 0;
    for (var i = 0; i < TOPICS.length; i++) {
      var score = 0;
      for (var j = 0; j < TOPICS[i].k.length; j++) if (t.indexOf(TOPICS[i].k[j].charAt(0) === " " ? TOPICS[i].k[j] : " " + TOPICS[i].k[j]) > -1) score += TOPICS[i].k[j].length > 4 ? 2 : 1;
      if (score > top) { top = score; best = TOPICS[i]; }
    }
    return best || NOT_SURE;
  }

  /* ---------- helpers ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function md(s) { return esc(s).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").split(/\n{2,}/).map(function (p) { return "<p>" + p.replace(/\n/g, "<br>") + "</p>"; }).join(""); }
  function waUrl(extra) { return "https://wa.me/" + WA + "?text=" + encodeURIComponent(WA_PREFILL + (extra ? " - " + extra : "")); }
  function mailUrl() { return "mailto:" + SALES + "?subject=" + encodeURIComponent("Project enquiry from the website chat"); }

  var ACTIONS = {
    demo: { label: "Book a demo" },
    call: { label: "Request a call" },
    email: { label: "Email us", href: mailUrl },
    whatsapp: { label: "WhatsApp us", href: function () { return waUrl(); }, ext: true },
    samples: { label: "Sample library", href: function () { return SAMPLES; }, ext: true },
    careers: { label: "Careers page", href: function () { return "careers.html"; } }
  };
  function actHtml(list) {
    return '<div class="sdchat-acts">' + list.filter(function (k) { return ACTIONS[k]; }).map(function (k) {
      var a = ACTIONS[k];
      if (a.href) return '<a class="sdchat-act" href="' + esc(a.href()) + '"' + (a.ext ? ' target="_blank" rel="noopener"' : "") + ">" + a.label + " <span>→</span></a>";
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
      '<header><p class="sdchat-name">smoky<span>D</span>uck.</p>' +
      '<nav class="sdchat-bar" aria-label="Contact options"><button type="button" data-act="demo">Demo</button>' +
      '<a href="' + esc(mailUrl()) + '">Email</a><a href="' + esc(waUrl()) + '" target="_blank" rel="noopener">WhatsApp</a></nav>' +
      '<button class="sdchat-x" type="button" aria-label="Close chat">×</button></header>' +
      '<div class="sdchat-log" aria-live="polite"></div>' +
      '<form class="sdchat-form"><input type="text" placeholder="Type a message…" aria-label="Your message" maxlength="400" autocomplete="off"><button type="submit" aria-label="Send">→</button></form>' +
    "</section>";
  document.body.appendChild(root);

  var btn = root.querySelector(".sdchat-btn"), panel = root.querySelector(".sdchat-panel"),
      log = root.querySelector(".sdchat-log"), form = root.querySelector(".sdchat-form"), input = form.querySelector("input");
  var history = [], busy = false;

  function bubble(who, html) {
    var d = document.createElement("div");
    d.className = "sdchat-msg " + who;
    d.innerHTML = html;
    log.appendChild(d); log.scrollTop = log.scrollHeight;
    return d;
  }
  function botSay(text, acts) { return bubble("bot", md(text) + (acts && acts.length ? actHtml(acts) : "")); }
  function typing() { return bubble("bot sdchat-wait", '<p><span class="sdchat-dots"><i></i><i></i><i></i></span></p>'); }

  function viaApi() { /* optional free AI endpoint; replies may carry [[demo]] style button tags */
    return fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ messages: history.slice(-12) }) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.reply) throw new Error("no reply");
        var acts = [];
        var a = j.reply.replace(/\[\[(demo|call|email|whatsapp|samples|careers)\]\]/g, function (_, k) { if (acts.indexOf(k) < 0) acts.push(k); return ""; }).trim();
        return { a: a, act: acts };
      });
  }

  function ask(text) {
    text = text.trim();
    if (!text || busy) return;
    bubble("me", "<p>" + esc(text) + "</p>");
    history.push({ role: "user", content: text });
    busy = true;
    var w = typing();
    var local = answer(text);
    var p = API ? viaApi().catch(function () { return local; }) : new Promise(function (r) { setTimeout(function () { r(local); }, 600); });
    p.then(function (r) {
      w.remove();
      history.push({ role: "assistant", content: r.a });
      botSay(r.a, r.act);
      busy = false;
    });
  }

  /* ---------- lead form (Book a demo / Request a call) ---------- */
  var TYPES = ["Dubbing", "Voice-over", "Translation", "Subtitling", "Accessibility (SDH / AD)", "Hybrid (AI + human)", "AI services", "Free 30-second test", "Not sure yet"];
  function leadForm(kind) {
    var call = kind === "call";
    botSay(call ? "Quack! Leave your number and we'll call you." : "Quack! A few details and we'll set up your demo.");
    var f = document.createElement("form");
    f.className = "sdchat-msg bot sdchat-lead";
    f.innerHTML =
      '<input name="name" required maxlength="80" autocomplete="name" placeholder="Name" aria-label="Name">' +
      '<input name="email" type="email" required maxlength="120" autocomplete="email" placeholder="Email" aria-label="Email">' +
      '<input name="phone" type="tel" maxlength="30" autocomplete="tel" placeholder="Phone / WhatsApp' + (call ? "" : " (optional)") + '" aria-label="Phone"' + (call ? " required" : "") + ">" +
      '<select name="project_type" required aria-label="Project type"><option value="">Project type</option>' + TYPES.map(function (t) { return "<option>" + esc(t) + "</option>"; }).join("") + "</select>" +
      '<input name="language_pair" required maxlength="80" placeholder="Languages, e.g. English → Tamil" aria-label="Language pair">' +
      '<input name="length" required maxlength="80" placeholder="Length, e.g. 10 min / 4,000 words" aria-label="Length">' +
      (call ? '<input name="preferred_time" maxlength="80" placeholder="Best time to call (IST)" aria-label="Best time to call">' : "") +
      '<input name="website_hp" tabindex="-1" autocomplete="off" class="sdchat-hp" aria-hidden="true">' +
      '<button type="submit">' + (call ? "Request call" : "Book demo") + " →</button>";
    log.appendChild(f); log.scrollTop = log.scrollHeight;
    setTimeout(function () { f.querySelector("input").focus(); }, 60);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      var d = {};
      new FormData(f).forEach(function (v, k) { d[k] = String(v).trim(); });
      if (d.website_hp) return;
      delete d.website_hp;
      var b = f.querySelector("button"); b.disabled = true; b.textContent = "Waddling it over…";
      sendLead(call ? "Request a call" : "Book a demo", d)
        .then(function () { leadDone(f, d); })
        .catch(function () { b.disabled = false; b.textContent = call ? "Request call →" : "Book demo →"; leadFail(call ? "Request a call" : "Book a demo", d); });
    });
  }
  function sendLead(type, d) {
    if (DEMO) return new Promise(function (r) { setTimeout(r, 700); });
    var chat = history.slice(-10).map(function (m) { return (m.role === "user" ? "Visitor: " : "smokyDuck: ") + m.content; }).join("\n");
    var mail = {
      _subject: "[Website chat] " + type + ": " + d.name + " (" + d.project_type + ")",
      _template: "table", _captcha: "false", _replyto: d.email,
      Request: type, Name: d.name, Email: d.email, "Phone / WhatsApp": d.phone || "-", "Project type": d.project_type,
      "Language pair": d.language_pair, Length: d.length, "Best time to call (IST)": d.preferred_time || "-",
      Page: location.pathname, "Chat before the form": chat || "-"
    };
    /* copy to the CRM sheet (same free Google Apps Script the contact form uses); never blocks the email */
    if (C.formEndpoint) {
      try {
        fetch(C.formEndpoint, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ formType: "Chatbot – " + type, name: d.name, email: d.email, phone: d.phone, services: d.project_type,
            message: "Languages: " + d.language_pair + " | Length: " + d.length + (d.preferred_time ? " | Call time: " + d.preferred_time : ""),
            page: location.pathname, submittedAt: new Date().toISOString() }) }).catch(function () {});
      } catch (e) {}
    }
    return fetch("https://formsubmit.co/ajax/" + SALES, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(mail) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { if (j && (j.success === false || j.success === "false")) throw new Error("not sent"); if (window.gtag) gtag("event", "generate_lead", { form_type: "chat_" + type }); });
  }
  function leadDone(f, d) {
    f.classList.add("is-sent");
    f.querySelectorAll("input,select,button").forEach(function (x) { x.disabled = true; });
    history.push({ role: "assistant", content: "(Lead sent to sales.)" });
    botSay("Done, " + d.name.split(" ")[0] + "! Our team will get back to you soon. Faster? WhatsApp us.", ["whatsapp"]);
  }
  function leadFail(type, d) {
    var body = ["Request: " + type, "Name: " + d.name, "Email: " + d.email, "Phone: " + (d.phone || "-"), "Project: " + d.project_type, "Languages: " + d.language_pair, "Length: " + d.length].join("\n");
    bubble("bot", "<p>That didn't go through. Send it by email or WhatsApp instead:</p>" +
      '<div class="sdchat-acts"><a class="sdchat-act" href="mailto:' + esc(SALES) + "?subject=" + encodeURIComponent(type + " — " + d.name) + "&body=" + encodeURIComponent(body) + '">Email us <span>→</span></a>' +
      '<a class="sdchat-act" href="' + esc(waUrl(type)) + '" target="_blank" rel="noopener">WhatsApp us <span>→</span></a></div>');
  }

  /* ---------- open / close ---------- */
  var started = false;
  function open(on, kind) {
    panel.hidden = !on;
    btn.setAttribute("aria-expanded", on ? "true" : "false");
    root.classList.toggle("is-open", on);
    if (on && !started) { started = true; if (!kind) botSay("Quack! What are we making sound local today?"); }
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
    if (t) { e.preventDefault(); leadForm(t.getAttribute("data-act")); }
  });
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-chat]");
    if (!t || root.contains(t)) return;
    e.preventDefault();
    var k = t.getAttribute("data-chat");
    open(true, k === "open" ? null : k);
  });
  if (/[#&]chat=(demo|call)/.test(location.hash)) open(true, RegExp.$1);
})();
