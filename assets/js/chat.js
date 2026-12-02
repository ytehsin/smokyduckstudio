/* smokyDuck chat assistant (sample). Answers come only from the site's own FAQ.
   Anything it can't answer, or "talk to a person", hands off to WhatsApp. */
(function () {
  "use strict";
  var WA = "918866666447";
  var QUOTE = "contact.html#c-msg";

  var TOPICS = [
    { k: ["language", "hindi", "tamil", "telugu", "bengali", "marathi", "gujarati", "urdu", "kannada", "malayalam", "odia", "punjabi", "assamese", "english", "bhasha"],
      a: "We work in all Indian languages, including Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Urdu, Kannada, Malayalam, Odia, Punjabi and Assamese, plus English. Which language pair do you need?" },
    { k: ["price", "pricing", "cost", "rate", "charge", "quote", "budget", "how much", "fees"],
      a: "Voice-over and dubbing are priced per finished minute, translation per word. Send us the script or file and we'll quote the same day where we can.",
      link: ["Ask for a quote", QUOTE] },
    { k: ["job", "career", "hiring", "vacancy", "work for you", "freelance", "audition", "i am a voice", "i'm a voice", "i am a translator"],
      a: "Lovely to hear! We work with voice artists, dubbing artists, translators, subtitlers and sound engineers, freelance and project by project. Apply with your languages and a demo link on our Careers page.",
      link: ["Apply on the Careers page", "careers.html"] },
    { k: ["portfolio", "sample", "demo", "example", "your work", "previous work", "show me", "past work", "reel"],
      a: "Here's our full sample library on Google Drive, with more voices and styles than the website shows. The Work page has highlights too. Want a free 30-second test on your own clip?",
      link: ["Open the sample library", "https://drive.google.com/drive/folders/1brroOrcgjQAq9oTcISWgFzOkKJaJQJRE"] },
    { k: ["free", "test", "trial", "try"],
      a: "Yes, you can try us first. Send a clip of up to 30 seconds and we'll dub it into the language you need, free, so you can hear the quality before you commit. One free test per company.",
      link: ["Ask for a free test", "contact.html?services=Free+30-second+test+dub#c-msg"] },
    { k: ["hybrid", "ai + human", "ai and human", "human review", "post-edit", "post edit"],
      a: "Our Hybrid Studio gives you AI speed with a human safety net: AI does the first pass, then our native linguists and voice directors check and polish every line. Great for e-learning, explainers and big video libraries. It's quoted separately.",
      link: ["Ask for a hybrid quote", "contact.html?services=Hybrid+%28AI+%2B+human+review%29#c-msg"] },
    { k: ["ai ", " ai", "artificial", "clone", "synthetic", "machine"],
      a: "Three ways to work: Human (real voice artists and linguists), Hybrid (AI first pass, checked and polished by native linguists) and AI (fully automated, fastest). Each is clearly labelled and quoted separately, and we never use AI in your project without telling you." },
    { k: ["urgent", "rush", "fast", "deadline", "turnaround", "tat", "asap", "quick"],
      a: "Quack, we're quick! Our turnaround is built for urgent jobs. Tell us your deadline and we'll confirm a delivery time in the quote, often the same day. For the fastest reply, ping us on WhatsApp.", wa: true },
    { k: ["real", "human", "voice artist", "actor", "people"],
      a: "Yes, our voice-over and dubbing use real human voice artists only. AI voices are a separate service you choose explicitly." },
    { k: ["nda", "confidential", "secure", "security", "privacy"],
      a: "Yes, we sign an NDA before you share any files." },
    { k: ["own", "rights", "copyright", "usage", "license", "licence"],
      a: "You own the recordings once paid, for the usage agreed in the quote. We never clone or reuse a voice without the artist's written consent." },
    { k: ["e-learning", "elearning", "course", "lms", "training", "module"],
      a: "Yes, e-learning localisation is a core service: translated course content, quizzes and on-screen text, plus human voice-over and subtitles, in any Indian language." },
    { k: ["sdh", "deaf", "hard of hearing", "audio description", "blind", "accessib"],
      a: "Yes. We create SDH subtitles (for deaf and hard-of-hearing viewers, with speaker IDs and sound cues) and audio description tracks for blind and low-vision viewers, in English and Indian languages." },
    { k: ["translat", "document", "website", "app "],
      a: "Yes, translation is a service on its own: documents, websites, apps, courses and marketing in any Indian language." },
    { k: ["subtitl", "caption", "srt", "transcri"],
      a: "We make accurate, well-timed subtitles in any Indian language, as SRT or VTT files or burned into the video, plus transcripts." },
    { k: ["dub", "lip", "sync", "film", "series", "animation", "youtube"],
      a: "We dub films, series, animation, YouTube videos and ads into Indian languages with real voice artists, synced to picture. Want to start with a free 30-second test?",
      link: ["Ask for a free test", "contact.html?services=Free+30-second+test+dub#c-msg"] },
    { k: ["voice over", "voiceover", "voice-over", "narration", "ivr", "commercial", "ad "],
      a: "We record voice-overs with real voice artists in every Indian language, for commercials, e-learning, explainers, documentaries, IVR and corporate films, delivered as finished audio." },
    { k: ["where", "location", "studio", "agra", "delhi", "mumbai", "office"],
      a: "We're based in Agra, with recording studios in Agra, Delhi and Mumbai." },
    { k: ["service", "what do you do", "offer"],
      a: "Our human studio does voice-over, dubbing, translation, subtitling and accessibility (SDH and audio description). Our Hybrid Studio pairs AI with human review, and our AI Studio does AI dubbing, AI video and AI-assisted translation. What's your project?" }
  ];
  var HUMAN = ["human", "person", "someone", "talk to", "speak", "call", "whatsapp", "agent", "representative", "contact", "phone", "number"];
  var GREET = /^(hi|hello|hey|namaste|hii+|good (morning|afternoon|evening))\b/i;

  function has(t, list) { for (var i = 0; i < list.length; i++) if (t.indexOf(list[i]) > -1) return true; return false; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  var last = "";
  function waLink() {
    var msg = "Hi smokyDuck, I was chatting on your website" + (last ? " about: \"" + last + "\"" : "") + ". Can we talk?";
    return "https://wa.me/" + WA + "?text=" + encodeURIComponent(msg);
  }

  function answer(raw) {
    var t = " " + raw.toLowerCase() + " ";
    if (/\b(human|person|someone|agent|whatsapp|call me|phone|speak to|talk to)\b/.test(t) && !/human (voice|studio|service)/.test(t))
      return { a: "Of course. Tap below to continue on WhatsApp with our team. Your question is already typed in for you.", wa: true };
    if (GREET.test(raw.trim()))
      return { a: "Hi! I'm smokyDuck. Ask me about languages, services, pricing or our free 30-second test. Or ask for a person any time." };
    for (var i = 0; i < TOPICS.length; i++) if (has(t, TOPICS[i].k)) return TOPICS[i];
    return { a: "I'm not sure about that one, but our team can help. Continue on WhatsApp, or send a quote request with your details.", wa: true, link: ["Request a quote", QUOTE] };
  }

  /* ---------- UI ---------- */
  var root = document.createElement("div");
  root.className = "sdchat";
  root.innerHTML =
    '<button class="sdchat-btn" type="button" aria-label="Chat with smokyDuck" aria-expanded="false">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.2" cy="8" r="4.6" fill="#facc15"/><path d="M15.7 6.1h3.6a3.6 3.6 0 0 1-3.6 3.6z" fill="#f97316"/><path d="M3.2 12.8h11.6a3.6 3.6 0 0 1 0 7.2H6.8a3.6 3.6 0 0 1-3.6-3.6z" fill="#facc15"/></svg>' +
    "</button>" +
    '<section class="sdchat-panel" role="dialog" aria-label="smokyDuck chat" hidden>' +
      '<header><div><p class="sdchat-name">smoky<span>D</span>uck.</p><p class="sdchat-sub">Sample assistant</p></div>' +
      '<button class="sdchat-x" type="button" aria-label="Close chat">×</button></header>' +
      '<div class="sdchat-log" aria-live="polite"></div>' +
      '<div class="sdchat-opts"></div>' +
      '<form class="sdchat-form"><input type="text" placeholder="Type your question…" aria-label="Your message" maxlength="300" autocomplete="off"><button type="submit">Send</button></form>' +
    "</section>";
  document.body.appendChild(root);

  var btn = root.querySelector(".sdchat-btn"), panel = root.querySelector(".sdchat-panel"),
      log = root.querySelector(".sdchat-log"), opts = root.querySelector(".sdchat-opts"),
      form = root.querySelector("form"), input = form.querySelector("input");

  function add(who, html) {
    var p = document.createElement("div");
    p.className = "sdchat-msg " + who;
    p.innerHTML = html;
    log.appendChild(p);
    log.scrollTop = log.scrollHeight;
  }
  function botSay(r) {
    var h = "<p>" + esc(r.a) + "</p>";
    if (r.wa) h += '<a class="sdchat-wa" href="' + waLink() + '" target="_blank" rel="noopener">Continue on WhatsApp →</a>';
    if (r.link) h += '<a class="sdchat-link" href="' + r.link[1] + '"' + (/^https?:/.test(r.link[1]) ? ' target="_blank" rel="noopener"' : "") + ">" + esc(r.link[0]) + " →</a>";
    var wait = document.createElement("div");
    wait.className = "sdchat-msg bot sdchat-wait";
    wait.innerHTML = "<p>Hold my smoke…</p>";
    log.appendChild(wait); log.scrollTop = log.scrollHeight;
    setTimeout(function () { wait.remove(); add("bot", h); }, 900);
  }
  function ask(text) {
    text = text.trim(); if (!text) return;
    add("me", "<p>" + esc(text) + "</p>");
    var r = answer(text);
    if (!r.wa) last = text;
    else if (!last) last = text;
    botSay(r);
  }

  var QUICK = ["Which languages?", "Show me samples", "How do you price?", "Free 30-second test", "Talk to a person"];
  opts.innerHTML = QUICK.map(function (q) { return '<button type="button">' + q + "</button>"; }).join("");
  opts.addEventListener("click", function (e) { if (e.target.tagName === "BUTTON") ask(e.target.textContent); });

  var started = false;
  function open(on) {
    panel.hidden = !on;
    btn.setAttribute("aria-expanded", on ? "true" : "false");
    root.classList.toggle("is-open", on);
    if (on && !started) { started = true; add("bot", "<p>Hi, I'm smokyDuck. Ask me anything about dubbing, voice-over, translation or subtitles in Indian languages.</p>"); }
    if (on) setTimeout(function () { input.focus(); }, 50);
  }
  /* ---------- tawk.to (live chat + AI Assist) behind the duck button ---------- */
  var TAWK = (window.SD_CONFIG || {}).tawk, tawkReady = false, tawkOpen = false;
  if (TAWK) {
    window.Tawk_API = window.Tawk_API || {};
    window.Tawk_LoadStart = new Date();
    var T = window.Tawk_API;
    T.onLoad = function () { tawkReady = true; T.hideWidget(); root.classList.add("is-tawk"); };
    T.onChatMaximized = function () { tawkOpen = true; root.classList.add("is-open"); btn.setAttribute("aria-expanded", "true"); };
    T.onChatMinimized = function () { tawkOpen = false; T.hideWidget(); root.classList.remove("is-open"); btn.setAttribute("aria-expanded", "false"); };
    var sc = document.createElement("script");
    sc.async = true; sc.src = "https://embed.tawk.to/" + TAWK; sc.charset = "UTF-8"; sc.setAttribute("crossorigin", "*");
    document.head.appendChild(sc);
  }

  btn.addEventListener("click", function () {
    if (tawkReady) {
      if (tawkOpen) { window.Tawk_API.minimize(); }
      else { window.Tawk_API.showWidget(); window.Tawk_API.maximize(); }
      return;
    }
    open(panel.hidden);
  });
  root.querySelector(".sdchat-x").addEventListener("click", function () { open(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) open(false); });
  form.addEventListener("submit", function (e) { e.preventDefault(); ask(input.value); input.value = ""; });
})();
