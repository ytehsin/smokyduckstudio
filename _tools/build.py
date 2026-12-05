#!/usr/bin/env python3
"""smokyDuck — builds the 6 pages + 404. Run: python3 build.py
Voices and work come from data/*.json, settings from assets/js/config.js."""
import json, os, html, datetime, re
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
BASE = "https://smokyduckstudio.com/"
TODAY = datetime.date.today().isoformat()
E = html.escape
NAV = [("about.html", "Who We Are"), ("services.html", "Services"), ("work.html", "Work"), ("contact.html", "Contact")]

ORG = {"@context": "https://schema.org", "@type": "ProfessionalService", "@id": BASE + "#org", "name": "SmokyDuck Studio", "alternateName": "SmokyDuck Studio – Indic & Global Multimedia Localization", "slogan": "Indic & Global Multimedia Localization",
       "legalName": "Golden Throat Voice Studios", "founder": {"@type": "Person", "name": "Gagan Pathak"},
       "address": {"@type": "PostalAddress", "streetAddress": "402, Pushpanjali Seasons Monsoon Tower, Amar Vihar Police Chowki, Dayal Bagh", "addressLocality": "Agra", "addressRegion": "Uttar Pradesh", "postalCode": "282005", "addressCountry": "IN"},
       "url": BASE, "email": "hello@smokyduckstudio.com", "telephone": "+91-88666-66447",
       "sameAs": ["https://www.instagram.com/smokyduckstudio/", "https://www.linkedin.com/in/smokyduck-studio-887451443/", "https://www.youtube.com/@smokyDuckStudio"], "logo": BASE + "assets/img/logo-512.png",
       "description": "Indian-language dubbing and localisation studio: human voice-over, dubbing, translation, subtitling and accessibility (SDH and audio description) in every Indian language, plus hybrid (AI + human review) and AI services.",
       "areaServed": ["IN", "GB", "US", "AE"], "knowsLanguage": ["hi","bn","mr","te","ta","gu","ur","kn","ml","or","pa","as","en"]}

def head(title, desc, path, extra=None, robots="index,follow"):
    url = BASE + ("" if path == "index.html" else path)
    ld = [ORG] + (extra or []) if path == "index.html" else (extra or [])
    ldh = "".join(f'<script type="application/ld+json">{json.dumps(b, ensure_ascii=False)}</script>' for b in ld)
    return f"""<!doctype html>
<html lang="en" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<meta name="robots" content="{robots}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#0a0a0a">
<meta property="og:type" content="website"><meta property="og:site_name" content="SmokyDuck Studio – Indic &amp; Global Multimedia Localization">
<meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="{url}"><meta property="og:image" content="{BASE}assets/img/og-default.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">
<link rel="stylesheet" href="assets/css/site.css?v=15">
{ldh}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="grain" aria-hidden="true"></div><div class="cursor" aria-hidden="true"></div>
"""

def nav(active):
    links = "".join(f'<a href="{h}"{" aria-current=page" if h == active else ""}>{t}</a>' for h, t in NAV)
    mlinks = "".join(f'<a href="{h}">{t}</a>' for h, t in NAV)
    return f"""<nav class="nav" aria-label="Main"><a class="logo" href="index.html">smoky<span class="d">D</span>uck.</a>
<div class="links">{links}</div><button class="menu-btn" type="button" aria-expanded="false" aria-controls="mmenu">Menu</button></nav>
<div class="mmenu" id="mmenu"><a href="index.html">Home</a>{mlinks}</div>
<main id="main">
"""

FOOT = """</main>
<footer id="contact"><div class="wrap">
<div class="rv"><h2>Ready to<br>go global?</h2>
<a class="mail u" data-email href="mailto:hello@smokyduckstudio.com">hello@smokyduckstudio.com</a>
<a class="wa u" href="https://wa.me/918866666447" target="_blank" rel="noopener">WhatsApp +91 88666 66447 →</a></div>
<div class="foot"><nav><a class="u" data-social="instagram" href="https://www.instagram.com/smokyduckstudio/" target="_blank" rel="noopener">Instagram</a><a class="u" data-social="linkedin" href="https://www.linkedin.com/in/smokyduck-studio-887451443/" target="_blank" rel="noopener">LinkedIn</a><a class="u" data-social="youtube" href="https://www.youtube.com/@smokyDuckStudio" target="_blank" rel="noopener">YouTube</a><a class="u" href="careers.html">Careers</a><a class="u" href="legal.html">Legal &amp; Privacy</a></nav>
<span class="c">© <span data-year>2026</span> SmokyDuck Studio, an imprint of Golden Throat Voice Studios</span></div>
</div></footer>
<div class="consent" id="consent" role="dialog" aria-label="Cookies"><p style="margin:0">May we use Google Analytics to see which pages are useful? It sets cookies only if you allow it.</p>
<button class="btn" data-consent="yes" type="button">Allow</button><button class="btn" data-consent="no" type="button">No thanks</button></div>
<script src="assets/js/config.js?v=15"></script>
<script src="assets/js/site.js?v=15" defer></script><script src="assets/js/chat.js?v=15" defer></script>
<script src="assets/js/data.js?v=15" defer></script><script src="assets/js/steps.js?v=15" defer></script>
</body>
</html>
"""

def pagehead(label, h1, lede):
    return f'<header class="head"><div class="wrap rv"><p class="label">( {label} )</p><h1>{h1}</h1><p>{lede}</p></div></header>'

STATS = [("50M+", "views on videos we dubbed"), ("50+", "brands"), ("10+", "creators"), ("12+", "Indian languages")]
LOGOS = [("truecaller.png", "Truecaller", 40), ("cleartrip.svg", "Cleartrip", 38), ("remitly.svg", "Remitly", 40), ("decathlon.png", "Decathlon", 32)]
CREATORS = [("Dantic", "https://www.youtube.com/@danticyt"), ("Yes Theory", "https://www.youtube.com/@yestheory"), ("Dr Insanity", "https://www.youtube.com/@drinsanitycrime"), ("Rafsan TheChotoBhai", "https://www.youtube.com/@rafsanthechotobhai"), ("Michele Molteni", "https://youtu.be/-qV15cWfAtU"), ("Progetto Happiness", "https://youtu.be/lhWgQxbgywc")]

LANGS = "Hindi · Bengali · Marathi · Telugu · Tamil · Gujarati · Urdu · Kannada · Malayalam · Odia · Punjabi · Assamese · and every other Indian language, plus English"

SERVICES = [
    ("Voice-Over", "Real human voice artists in every Indian language — for commercials, e-learning, explainers, documentaries, IVR and corporate films. Cast, directed and delivered as finished audio.",
     ["Commercials and brand films", "E-learning and training", "Documentary narration", "IVR and announcements"]),
    ("Dubbing", "A Hindi dubbing studio that also dubs into every other Indian language. Human dubbing for films, series, animation and YouTube — performed by native voice actors, synced to picture and mixed for broadcast.",
     ["Films, series and OTT", "Animation and character voices", "YouTube and digital content", "Lip-sync and voice matching"]),
    ("Translation", "Professional translation and localisation between English and all Indian languages, by native linguists. Documents, websites, apps, scripts, courses and marketing — not just for voice-over.",
     ["Indian language localisation", "E-learning localisation", "Websites, apps and documents", "Marketing and transcreation"]),
    ("Subtitling", "Accurate, perfectly timed subtitles and clean transcripts in any Indian language, delivered with your project or on their own.",
     ["Subtitles in all Indian languages", "SRT and VTT files", "Transcription", "Burned-in captions for social"]),
    ("Accessibility", "Make your content work for every viewer. Subtitles for the deaf and hard of hearing, and audio description for blind and low-vision audiences, in English and Indian languages.",
     ["SDH subtitles with speaker IDs and sound cues", "Audio description tracks", "English and all Indian languages", "For OTT, broadcast, e-learning and corporate video"]),
]

HYBRID = ("Hybrid Studio", "AI speed, human-checked. AI produces the first pass; our native linguists and voice directors review and correct it for pronunciation, meaning, cultural fit and timing, then finish the audio to broadcast standard.",
    ["E-learning and training libraries", "Explainers and corporate video", "Large YouTube catalogues", "Native linguist review and final audio QC"])

TRACKS = [
    ("Human Studio", "Real voice artists and native linguists, directed and mixed for broadcast.", "Ads, films, series, animation, anything with emotion", "services.html#voiceover"),
    ("Hybrid Studio", "AI does the first pass; native linguists and voice directors check and polish every line.", "E-learning, explainers, internal video, big libraries", "services.html#hybrid"),
    ("AI Studio", "Fully AI dubbing, video and translation for maximum speed and volume.", "Drafts, internal use, very high volumes, tight budgets", "services.html#ai"),
]

LANG_KW = [("Hindi", "Hindi dubbing, Hindi voice-over and English to Hindi translation"), ("Bengali", "Bengali dubbing and voice-over"), ("Marathi", "Marathi dubbing and voice-over"), ("Telugu", "Telugu dubbing and voice-over"), ("Tamil", "Tamil dubbing and voice-over"), ("Gujarati", "Gujarati voice-over and translation"), ("Urdu", "Urdu voice-over and dubbing"), ("Kannada", "Kannada dubbing and voice-over"), ("Malayalam", "Malayalam dubbing and voice-over"), ("Odia", "Odia voice-over and translation"), ("Punjabi", "Punjabi voice-over and dubbing"), ("Assamese", "Assamese voice-over and translation"), ("English", "English voice-over and Indian-language to English translation")]

AI_SERVICES = [
    ("AI Dubbing", "Rapid voice synthesis and lip-syncing for quick-turnaround projects."),
    ("AI Video Generation", "Localised visual assets and adaptations using generative models."),
    ("AI Assisted Translation", "Machine translation with our glossaries, for high volumes and tight budgets."),
]

FAQ = [
    ("Which languages do you work in?", "All Indian languages — including Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Urdu, Kannada, Malayalam, Odia, Punjabi and Assamese — plus English. Tell us the pair you need."),
    ("Are your voice-overs done by real people?", "Yes. Our human voice-over and dubbing use real voice artists only. Hybrid and AI voices are separate options that you choose explicitly."),
    ("What's the difference between human, hybrid and AI?", "Human: real voice artists and linguists, for ads, films and anything where performance matters. Hybrid: AI does the first pass and our native linguists and voice directors review and polish every line, for e-learning, explainers and big libraries. AI: fully automated, for maximum speed and volume. Each is clearly labelled and quoted separately, and we never use AI in your project without telling you."),
    ("How fast can you deliver?", "Fast. Our turnaround is built for urgent work: tell us your deadline when you send the brief and we'll confirm a delivery time in the quote, often the same day."),
    ("Do you localise e-learning courses?", "Yes. E-learning localisation is a core service: translated course content, quizzes and on-screen text, plus human voice-over and subtitles, in any Indian language."),
    ("Do you offer SDH and audio description?", "Yes. We create subtitles for the deaf and hard of hearing, with speaker IDs and sound cues, and audio description tracks for blind and low-vision viewers, in English and Indian languages."),
    ("Can I try you out first?", "Yes. Send a clip of up to 30 seconds and we'll dub it into the language you need, free, so you can hear the quality before you commit. One free test per company."),
    ("Do you translate without voice-over?", "Yes. Translation is a service on its own — documents, websites, apps, courses and marketing in any Indian language."),
    ("How do you price?", "Voice-over and dubbing per finished minute, translation per word. Send the script or file and we'll quote the same day where we can."),
    ("Will you sign an NDA?", "Yes, before you share any files."),
    ("Who owns the recordings?", "You do, once paid, for the usage agreed in the quote. We never clone or reuse a voice without the artist's written consent."),
]

def faq_html(items): return "".join(f"<details><summary>{q}</summary><div><p>{a}</p></div></details>" for q, a in items)
def faq_ld(items): return {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": re.sub("<[^>]+>", "", a)}} for q, a in items]}

PAGES = {}

PAGES["index.html"] = lambda: head("Indian Language Dubbing & Voice-Over Studio | SmokyDuck",
    "Human dubbing, voice-over, translation, subtitling and accessibility in every Indian language. Studios in Agra, Delhi and Mumbai. Free 30-second test.", "index.html") + nav("") + f"""
<header class="hero"><div class="glow" aria-hidden="true"></div>
<h1 class="rv"><span class="wm">smoky<span class="d">D</span>uck.</span><span class="tagline h1tag">Indian-Language Dubbing &amp; Localisation Studio</span></h1>
<p class="tagline2 rv"><span>Global Voices.</span> <span>Human Craft.</span> <span>AI Speed.</span></p>
<p class="scroll" aria-hidden="true">Scroll to explore</p></header>

<section class="sec"><div class="wrap statement">
<p class="label rv">( Who We Are )</p>
<h2 class="rv">SmokyDuck Studio is an Indian-language dubbing and localisation studio, with recording studios in Agra, Delhi and Mumbai and translators all over the globe. We help brands, broadcasters, educators and creators speak to audiences across India in their own language, with native voice artists, careful translation and broadcast-ready sound.</h2>
</div></section>

<section class="sec clients-sec" style="border-top:1px solid var(--line)"><div class="wrap">
<p class="label rv">( Our Clients )</p>
<div class="stats rv">{"".join(f'<div><b>{n}</b><span>{t}</span></div>' for n,t in STATS)}</div>
<p class="label rv">Trusted by</p>
<div class="logos rv">{"".join(f'<img src="assets/img/clients/{f}" alt="{a}" loading="lazy" style="height:{h}px">' for f,a,h in LOGOS)}</div>
<p class="label rv">YouTube creators</p>
<p class="creators rv">{"".join(f'<a href="{u}" target="_blank" rel="noopener">{c}</a>' for c, u in CREATORS)}</p>
</div>
</section>

<section class="sec light"><div class="wrap">
<p class="label rv" style="color:#5f5f5a">( Human Studio )</p><h2 class="big rv">Our Services</h2>
<div class="rows rv">{"".join(f'<a class="row" href="services.html#{t.lower().replace("-","").replace(" ","")}"><span class="n">0{i+1}</span><div><h3>{t}</h3><p>{d}</p></div></a>' for i,(t,d,_) in enumerate(SERVICES))}</div>
</div></section>

<section class="sec"><div class="wrap statement">
<p class="label rv">( Languages )</p>
<p class="langs rv">{LANGS}</p>
</div></section>

<section class="sec light"><div class="wrap">
<p class="label rv" style="color:#5f5f5a">( Three ways to work )</p><h2 class="big rv" style="font-size:clamp(44px,6vw,84px)">Human. Hybrid. AI.</h2>
<p class="rv" style="font-size:clamp(18px,1.8vw,22px);font-weight:300;color:var(--grey-2);max-width:640px;margin:20px 0 0">Pick the level of human craft your project needs. Every option is clearly labelled and quoted on its own.</p>
<div class="tracks rv">{"".join(f'<a class="track" href="{u}"><span class="n">0{i+1}</span><h3>{t}</h3><p>{d}</p><p class="best"><b>Best for</b> {b}</p></a>' for i,(t,d,b,u) in enumerate(TRACKS))}</div>
</div></section>


<section class="sec marq" style="border-top:1px solid var(--line)"><div class="bg" aria-hidden="true"><span>AI Studio • AI Studio • AI Studio • AI Studio •&nbsp;</span></div>
<div class="wrap two">
<div class="rv"><p class="label">( AI Studio )</p><h2>The AI Advantage.</h2><p class="muted" style="font-size:20px;font-weight:300;max-width:440px">For projects where speed and volume matter most, our AI studio runs fully automated services. Want a human check on top? Choose Hybrid.</p>
<a class="btn" href="services.html#ai" style="margin-top:20px">AI services</a></div>
<div class="ai-list rv">{"".join(f'<div><h4>{i+1}. {t}</h4><p class="muted">{d}</p></div>' for i,(t,d) in enumerate(AI_SERVICES))}</div>
</div></section>


<section class="sec light demo-sec" id="book-a-demo"><div class="wrap">
<p class="label rv" style="color:#5f5f5a">( Book a demo )</p><h2 class="big rv">Book a demo.</h2>
<p class="rv" style="font-size:clamp(18px,1.8vw,22px);font-weight:300;color:var(--grey-2);max-width:640px;margin:20px 0 0">Hear your content in another Indian language before you commit. Reach us the way that suits you, and we'll set up a demo, with a free 30-second test on your own clip.</p>
<div class="rows rv">
<a class="row" href="https://wa.me/918866666447?text=Hi%20smokyDuck%20-%20I%27d%20like%20to%20book%20a%20demo" target="_blank" rel="noopener"><span class="n">01</span><div><h3>WhatsApp us <span class="arrow">→</span></h3><p>+91 88666 66447. The fastest way to reach the team.</p></div></a>
<a class="row" href="mailto:sales@smokyduckstudio.com?subject=Book%20a%20demo"><span class="n">02</span><div><h3>Email us <span class="arrow">→</span></h3><p>sales@smokyduckstudio.com. Send your script or video link.</p></div></a>
<a class="row" href="#book-a-demo" data-chat="demo"><span class="n">03</span><div><h3>Book via our chatbot <span class="arrow">→</span></h3><p>Tell smokyDuck a few details and we'll get back to you. Quack!</p></div></a>
</div>
</div></section>
""" + FOOT

PAGES["about.html"] = lambda: head("About SmokyDuck Studio | Indian Language Localisation",
    "SmokyDuck Studio adapts films, ads, e-learning and digital content into every Indian language with native voice artists and linguists.", "about.html") + nav("about.html") + \
    pagehead("Who We Are", "Who we <em>are.</em>", "SmokyDuck Studio – Indic &amp; Global Multimedia Localization.") + """
<section class="sec"><div class="wrap about">
<div class="rv">
<p class="label">( Who we are )</p>
<h2>Content that sounds made for its audience.</h2>
<p class="muted lead">SmokyDuck Studio is a multimedia localisation studio specialising in Indian languages. We adapt films, series, commercials, e-learning and digital content into Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Urdu, Kannada, Malayalam, Odia, Punjabi, Assamese and every other Indian language, plus English, so it sounds as if it was made for that audience from the start.</p>
</div>
<div class="reel big rv"><video controls playsinline preload="metadata" poster="assets/media/voices-reel.jpg" src="assets/media/voices-reel.mp4" aria-label="Gagan, co-founder, introduces SmokyDuck Studio"></video></div>
</div></section>

<section class="sec light"><div class="wrap">
<div class="rows rv">
<div class="row"><span class="n">01</span><div><h3>What we do</h3><p>Voice-over, dubbing, translation, subtitling and accessibility (SDH and audio description), delivered by people, not machines. For projects that need speed with a safety net, our Hybrid Studio pairs AI with human review: AI produces the first pass, and our native linguists and voice directors check and polish every line. And where speed and volume matter most, our AI Studio offers AI dubbing, AI video and AI-assisted translation. Every option is clearly labelled and quoted on its own.</p></div></div>
<div class="row"><span class="n">02</span><div><h3>How we work</h3><p>Every project is cast or staffed to fit: the right voice for a character, the right linguist for the subject. Sessions are directed, translations are adapted rather than literal, and a second native speaker reviews everything before it leaves the studio. We sign your NDA before you share a single file, and we never clone or reuse an artist's voice without their written consent. And when it's urgent, our turnaround is built for speed.</p></div></div>
<div class="row"><span class="n">03</span><div><h3>The company</h3><p>SmokyDuck Studio is an imprint of Golden Throat Voice Studios, an independent voice production house based in Agra, India. Company details are on our <a class="u" href="legal.html">legal page</a>.</p></div></div>
</div></div></section>
""" + FOOT

PAGES["services.html"] = lambda: head("Dubbing, Voice-Over & Translation Services | SmokyDuck",
    "Voice-over, dubbing, translation, subtitling, SDH and audio description in all Indian languages, plus hybrid and AI options. Quotes the same day.", "services.html", [faq_ld(FAQ)]) + nav("services.html") + \
    pagehead("Services", "What we <em>do.</em>", "Three ways to work. Human: real voice artists and native linguists in every Indian language. Hybrid: AI speed with human review. AI: maximum speed and scale.") + f"""
<section class="sec light"><div class="wrap"><p class="label rv" style="color:#5f5f5a">( Human Studio )</p><h2 class="big rv" style="font-size:clamp(44px,6vw,84px)">Real people.</h2><div class="rows">
{"".join(f'<div class="row rv" id="{t.lower().replace("-","").replace(" ","")}"><span class="n">0{i+1}</span><div><h3>{t}</h3><p>{d}</p><ul>{"".join(f"<li>{x}</li>" for x in l)}</ul></div></div>' for i,(t,d,l) in enumerate(SERVICES))}
</div></div></section>
<section class="sec" id="hybrid"><div class="wrap two">
<div class="rv"><p class="label">( Hybrid Studio )</p><h2>AI speed, human-checked.</h2><p class="muted" style="font-size:20px;font-weight:300;max-width:440px">{HYBRID[1]}</p></div>
<div class="ai-list rv">{"".join(f'<div><h4>{i+1}. {x}</h4></div>' for i,x in enumerate(HYBRID[2]))}</div>
</div></section>
<section class="sec" id="ai" style="border-top:1px solid var(--line)"><div class="wrap two">
<div class="rv"><p class="label">( AI Studio )</p><h2>AI services.</h2><p class="muted" style="font-size:20px;font-weight:300;max-width:440px">Fully automated, for fast, high-volume work. Quoted on its own and never used in your project without your say.</p></div>
<div class="ai-list rv">{"".join(f'<div><h4>{i+1}. {t}</h4><p class="muted">{d}</p></div>' for i,(t,d) in enumerate(AI_SERVICES))}</div>
</div></section>
<section class="sec" style="border-top:1px solid var(--line)"><div class="wrap statement">
<p class="label rv">( Languages )</p>
<ul class="langkw rv">{"".join(f"<li><b>{l}</b> {d}</li>" for l,d in LANG_KW)}<li><b>And more</b> every other Indian language, on request</li></ul>
</div></section>
<section class="sec" style="border-top:1px solid var(--line)"><div class="wrap statement">
<p class="label rv">( Questions )</p>
<div class="rv">{faq_html(FAQ)}</div>
</div></section>
""" + FOOT

PAGES["work.html"] = lambda: head("Dubbing & Voice-Over Samples | SmokyDuck Studio",
    "Hear our dubbing and voice-over: TV commercials, animation and YouTube in Hindi and other Indian languages, by native voice artists.", "work.html", [WORK_LD]) + nav("work.html") + \
    pagehead("Portfolio", "Featured <em>Projects.</em>", "Dubbing, voice-over, animation and commercials across Indian languages, by our team. Real voices, real projects.") + """
<section class="sec" style="padding-top:80px"><div class="wrap"><div data-work="all"></div>
<p class="rv" style="margin-top:72px;text-align:center"><a class="btn" href="https://drive.google.com/drive/folders/1brroOrcgjQAq9oTcISWgFzOkKJaJQJRE" target="_blank" rel="noopener">See more work →</a></p></div></section>

<section class="sec" style="border-top:1px solid var(--line)"><div class="wrap statement">
<p class="label rv">( What you're hearing )</p>
<div class="rv worktext">
<p>Every sample here was voiced by real artists from our roster and produced in our studios in Agra, Delhi and Mumbai. The commercials show Hindi voice-over for national TV campaigns: casting a voice that fits the brand, then directing it for warmth, energy and timing down to the frame. The animated short shows full character dubbing, where every role is cast separately, performed to picture and lip-synced so the story plays as if it was made in Hindi.</p>
<p>Beyond what's on this page, our team has dubbed YouTube channels for creators including Yes Theory, Dantic and Dr Insanity, voiced campaigns for brands such as Truecaller, Cleartrip, Remitly and Decathlon, and localised e-learning courses, explainers, IVR and corporate films. Videos we've dubbed have passed 50 million views.</p>
<p>We work in Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Urdu, Kannada, Malayalam, Odia, Punjabi, Assamese and every other Indian language, plus English. Want to hear your own content in another language? Send us a clip of up to 30 seconds and we'll dub it free.</p>
<p><a class="btn" href="contact.html?need=Free+30-second+test+dub#quote">Get a free 30-second test</a></p>
</div>
</div></section>
""" + FOOT

WORK_LD = {"@context": "https://schema.org", "@graph": [
    {"@type": "VideoObject", "name": n, "description": d, "thumbnailUrl": BASE + "assets/media/" + t, "contentUrl": BASE + "assets/media/" + v, "uploadDate": "2026-11-25", "inLanguage": "hi", "publisher": {"@id": BASE + "#org"}}
    for n, d, v, t in [
        ("Hindi TV commercial: food brand", "Hindi voice-over for a food brand's TV commercial, by SmokyDuck Studio.", "ad-food-brand.mp4", "ad-food-brand.jpg"),
        ("Hindi TV commercial: coffee brand", "Hindi voice-over for a coffee brand's TV commercial, by SmokyDuck Studio.", "ad-coffee-brand.mp4", "ad-coffee-brand.jpg"),
        ("Hindi TV commercial: food delivery", "Hindi voice-over for a food-delivery app's TV commercial, by SmokyDuck Studio.", "brand-film.mp4", "brand-film.jpg")]]}

QUOTE_SERVICES = [("Voice-over", "Ads, e-learning, narration"), ("Dubbing", "Films, series, animation, YouTube"), ("Translation", "Scripts, documents, apps"), ("Subtitling", "Subtitles and captions"), ("Accessibility", "SDH and audio description")]
TARGET_LANGS = ["Hindi", "Bengali", "Marathi", "Telugu", "Tamil", "Gujarati", "Urdu", "Kannada", "Malayalam", "Odia", "Punjabi", "Assamese", "English", "Bhojpuri"]

def quote_form(demo=False):
    return f"""<form class="form sf" id="quote" data-steps data-endpoint="api/submit.php" data-crm data-fallback="hello@smokyduckstudio.com"{" data-demo" if demo else ""} novalidate>
<input type="hidden" name="formType" value="Quote"><label class="hp" aria-hidden="true">Leave empty<input name="website_hp" tabindex="-1" autocomplete="off"></label>
<div class="sf-top"><p class="label">( Start a project )</p><span class="sf-count" aria-live="polite"></span></div>
<div class="sf-bar" aria-hidden="true"><i></i></div>

<fieldset class="step" data-auto><legend>How can we help?</legend>
<p class="hint">A few quick questions, then a price and a plan from a person.</p>
<div class="sf-opts" data-need="need">{opt("need", "Get a quote", "Price and delivery time", 1)}{opt("need", "Free 30-second test dub", "Hear it before you pay", 2)}
<a class="sf-opt link" href="https://wa.me/918866666447" target="_blank" rel="noopener"><span class="n">03</span><span class="t">Just a quick question</span><span class="s">WhatsApp us →</span></a></div>
<p class="sf-err" role="alert"></p></fieldset>

<fieldset class="step" data-if="need:Get a quote"><legend>What do you need?</legend>
<p class="hint">Choose as many as you like.</p>
<div class="sf-opts" data-need="services[]">{"".join(opt("services[]", s, sub, i + 1, "checkbox") for i, (s, sub) in enumerate(QUOTE_SERVICES))}</div>
<div class="sf-act"><button class="btn sf-next" type="button">Next →</button></div><p class="sf-err" role="alert"></p></fieldset>

<fieldset class="step" data-auto data-if="need:Get a quote"><legend>Human, hybrid or AI?</legend>
<p class="hint">Each is quoted on its own. We never use AI without telling you.</p>
<div class="sf-opts" data-need="mode">{opt("mode", "Human", "Real voices and linguists", 1)}{opt("mode", "Hybrid", "AI first pass, human review", 2)}{opt("mode", "AI", "Fastest, highest volume", 3)}{opt("mode", "Not sure yet", "We'll suggest one", 4)}</div>
<p class="sf-err" role="alert"></p></fieldset>

<fieldset class="step"><legend>Into which languages?</legend>
<p class="hint">Tap every language you need.</p>
<div class="fields"><div><label for="q-from">From (the original language)</label><input id="q-from" name="sourceLanguage" placeholder="e.g. English"></div></div>
<div class="sf-words" data-need="targetLanguages[]" data-msg="Pick at least one language, or type it below.">{"".join(f'<label class="sf-word"><input type="checkbox" name="targetLanguages[]" value="{l}"><span>{l}</span></label>' for l in TARGET_LANGS)}</div>
<div class="fields"><div><label for="q-lang2">Another language</label><input id="q-lang2" name="targetLanguages[]" placeholder="e.g. Sindhi, Konkani, Arabic"></div></div>
<div class="sf-act"><button class="btn sf-next" type="button">Next →</button></div><p class="sf-err" role="alert"></p></fieldset>

<fieldset class="step" data-if="need:Get a quote"><legend>How long, and by when?</legend>
<div class="sf-opts" data-need="length" data-msg="Pick roughly how long it is.">{opt("length", "Under 5 minutes", "", 1)}{opt("length", "5 to 30 minutes", "", 2)}{opt("length", "30 minutes to 2 hours", "", 3)}{opt("length", "Longer, or a series", "", 4)}{opt("length", "It's text, not video", "We price per word", 5)}</div>
<div class="fields"><div><label for="q-date">Deadline (optional)</label><input id="q-date" name="deadline" type="date"></div></div>
<div class="sf-act"><button class="btn sf-next" type="button">Next →</button></div><p class="sf-err" role="alert"></p></fieldset>

<fieldset class="step"><legend>Tell us about it.</legend>
<p class="hint" data-if="need:Get a quote">Where it will be used, the voice you want, anything we should know.</p>
<p class="hint" data-if="need:Free 30-second test dub">Share a link to a clip of up to 30 seconds. One free test per company.</p>
<div class="fields"><div><label for="q-link">Link to the script or video</label><input id="q-link" name="link" type="url" placeholder="Google Drive, YouTube, Dropbox or WeTransfer" data-msg="Please paste a full link, starting with https://"></div>
<div><label for="q-msg">About the project *</label><textarea id="q-msg" name="message" required data-msg="Please tell us a little about the project." placeholder="e.g. a 60-second ad for TV and YouTube, warm female voice, needed in Tamil and Bengali"></textarea></div></div>
<div class="sf-act"><button class="btn sf-next" type="button">Next →</button></div><p class="sf-err" role="alert"></p></fieldset>

<fieldset class="step"><legend>Last thing: who are you?</legend>
<div class="fields">
<div><label for="q-name">Your name *</label><input id="q-name" name="name" autocomplete="name" required data-msg="Please tell us your name."></div>
<div class="f2"><div><label for="q-email">Email *</label><input id="q-email" name="email" type="email" autocomplete="email" required data-msg="Please add an email we can reply to."></div>
<div><label for="q-phone">Phone / WhatsApp</label><input id="q-phone" name="phone" type="tel" autocomplete="tel"></div></div>
<div><label for="q-co">Company</label><input id="q-co" name="company" autocomplete="organization"></div>
<label class="check"><input type="checkbox" name="consent" value="yes" required data-msg="Please tick the box so we can reply."><span>I agree SmokyDuck Studio may keep these details to reply to me (<a href="legal.html">privacy</a>).</span></label></div>
<div class="sf-act"><button class="btn" type="submit" data-label="Send">Send</button></div><p class="sf-err" role="alert"></p></fieldset>

<fieldset class="step end" data-end><legend>Thank you<span data-who></span>. <em>It's with us.</em></legend>
<p>A person will reply with a price and a plan, usually the same day.</p>
<p><a class="u" href="work.html">Meanwhile, see our work →</a></p></fieldset>

<div class="sf-foot"><button class="sf-back" type="button" hidden>← Back</button><span></span></div>
</form>"""

PAGES["contact.html"] = lambda: head("Contact & Free Test Dub | SmokyDuck Studio",
    "Get a quote for voice-over, dubbing, translation or subtitling in any Indian language. Email, WhatsApp or send us your brief.", "contact.html") + nav("contact.html") + \
    pagehead("Contact", "Let's <em>talk.</em>", "Tell us what you're making. We'll reply with a price and a plan.") + f"""
<section class="sec light"><div class="wrap contact">
<div class="ways rv"><p class="label">( Write or call )</p>
<a class="u" data-email href="mailto:hello@smokyduckstudio.com">hello@smokyduckstudio.com</a><br>
<a class="u" href="https://wa.me/918866666447" target="_blank" rel="noopener">+91 88666 66447</a><br><span class="muted" style="font-size:14px">WhatsApp or call</span>
<div class="offer"><p class="label">( Free test )</p><h3>Hear it before you pay.</h3><p class="muted">Send a clip of up to 30 seconds and we'll dub it into the language you need, free. One free test per company.</p><a class="btn" href="contact.html?need=Free+30-second+test+dub#quote">Ask for a free test</a></div></div>
{quote_form()}</div></section>
""" + FOOT


SKILLS = [("Translation", "Scripts, subtitles, documents"), ("Subtitling", "Timing, SDH, captions"), ("Voice-over", "Ads, e-learning, narration"), ("Dubbing", "Films, series, animation, YouTube")]
CAREER_LANGS = ["Hindi", "English", "Bengali", "Marathi", "Telugu", "Tamil", "Gujarati", "Urdu", "Kannada", "Malayalam", "Odia", "Punjabi", "Assamese", "Bhojpuri", "Maithili", "Konkani", "Sindhi", "Nepali", "Kashmiri", "Manipuri", "Sanskrit"]

def opt(name, value, sub="", n=0, kind="radio"):
    s = f'<span class="s">{sub}</span>' if sub else ""
    return f'<label class="sf-opt"><input type="{kind}" name="{name}" value="{E(value)}"><span class="n">{n:02d}</span><span class="t">{E(value)}</span>{s}</label>'

def careers_form(demo=False):
    return f"""<form class="form sf" data-steps data-endpoint="api/submit.php" data-fallback="hello@smokyduckstudio.com"{" data-demo" if demo else ""} enctype="multipart/form-data" novalidate>
<input type="hidden" name="formType" value="Career application"><label class="hp" aria-hidden="true">Leave empty<input name="website_hp" tabindex="-1" autocomplete="off"></label>
<div class="sf-top"><p class="label">( Apply )</p><span class="sf-count" aria-live="polite"></span></div>
<div class="sf-bar" aria-hidden="true"><i></i></div>

<fieldset class="step" data-auto><legend>Want to join the flock?</legend>
<p class="hint">Freelance, project by project. It takes about two minutes.</p>
<div class="sf-opts" data-need="joinAs">{opt("joinAs", "Yes, I want to join", "As a freelancer", 1)}{opt("joinAs", "We're a studio or team", "Agencies, dubbing houses", 2)}
<a class="sf-opt link" href="mailto:hello@smokyduckstudio.com"><span class="n">03</span><span class="t">I just have a question</span><span class="s">Email us →</span></a></div>
<p class="sf-err" role="alert"></p></fieldset>

<fieldset class="step"><legend>What can you do?</legend>
<p class="hint">Choose as many as you like.</p>
<div class="sf-opts" data-need="skills[]" data-msg="Pick at least one.">{"".join(opt("skills[]", s, sub, i + 1, "checkbox") for i, (s, sub) in enumerate(SKILLS))}</div>
<div class="sf-act"><button class="btn sf-next" type="button">Next →</button></div><p class="sf-err" role="alert"></p></fieldset>

<fieldset class="step"><legend>Which languages?</legend>
<p class="hint">Tap every language you work in. Put your first language first in the box below if you like.</p>
<div class="sf-words" data-need="languages[]" data-msg="Pick at least one language, or type it below.">{"".join(f'<label class="sf-word"><input type="checkbox" name="languages[]" value="{l}"><span>{l}</span></label>' for l in CAREER_LANGS)}</div>
<div class="fields"><div><label for="k-lang2">Another language, or a note</label><input id="k-lang2" name="languages[]" placeholder="e.g. Tulu, Haryanvi · native Bengali"></div></div>
<div class="sf-act"><button class="btn sf-next" type="button">Next →</button></div><p class="sf-err" role="alert"></p></fieldset>

<fieldset class="step" data-auto data-if="skills[]:Voice-over|Dubbing"><legend>Where do you record?</legend>
<p class="hint">For voice-over and dubbing.</p>
<div class="sf-opts" data-need="studio">{opt("studio", "My own home studio", "Treated room, good mic", 1)}{opt("studio", "At a studio near me", "", 2)}{opt("studio", "Not set up yet", "We can help", 3)}</div>
<p class="sf-err" role="alert"></p></fieldset>

<fieldset class="step" data-auto><legend>How long have you been doing this?</legend>
<div class="sf-opts" data-need="experience">{opt("experience", "Just starting", "Under a year", 1)}{opt("experience", "1 to 3 years", "", 2)}{opt("experience", "3 to 7 years", "", 3)}{opt("experience", "7+ years", "", 4)}</div>
<p class="sf-err" role="alert"></p></fieldset>

<fieldset class="step"><legend>When can you take work?</legend>
<div class="sf-opts" data-need="availability" data-msg="Pick how much time you have.">{opt("availability", "Full time", "Most weekdays", 1)}{opt("availability", "Part time", "A few hours a day", 2)}{opt("availability", "Evenings and weekends", "", 3)}</div>
<div class="fields"><div><label for="k-from">Available from</label><input id="k-from" name="availableFrom" type="date"></div>
<div><label for="k-away">Dates you're away (optional)</label><input id="k-away" name="unavailable" placeholder="e.g. 20–28 Dec"></div></div>
<div class="sf-act"><button class="btn sf-next" type="button">Next →</button></div><p class="sf-err" role="alert"></p></fieldset>

<fieldset class="step" data-either="demoLink,resume" data-either-msg="Add a link to your samples, or upload your resume."><legend>Show us your work.</legend>
<p class="hint">A link to your demo or samples, your resume, or both.</p>
<div class="fields"><div><label for="k-demo">Link to your demo or samples</label><input id="k-demo" name="demoLink" type="url" placeholder="Google Drive, SoundCloud, YouTube or website" data-msg="Please paste a full link, starting with https://"></div>
<div><label for="k-cv">Resume (PDF or Word, up to 5 MB)</label><input id="k-cv" class="file" name="resume" type="file" accept=".pdf,.doc,.docx,application/pdf"></div>
<div><label for="k-msg">Anything else?</label><textarea id="k-msg" name="message" placeholder="Voice range and style, software, past projects, rates…"></textarea></div></div>
<div class="sf-act"><button class="btn sf-next" type="button">Next →</button></div><p class="sf-err" role="alert"></p></fieldset>

<fieldset class="step"><legend>Last thing: who are you?</legend>
<div class="fields">
<div data-if="joinAs:We're a studio or team"><label for="k-co">Studio or company name</label><input id="k-co" name="company" autocomplete="organization"></div>
<div><label for="k-name">Your name *</label><input id="k-name" name="name" autocomplete="name" required data-msg="Please tell us your name."></div>
<div class="f2"><div><label for="k-email">Email *</label><input id="k-email" name="email" type="email" autocomplete="email" required data-msg="Please add an email we can reply to."></div>
<div><label for="k-phone">Phone / WhatsApp</label><input id="k-phone" name="phone" type="tel" autocomplete="tel"></div></div>
<div><label for="k-city">City</label><input id="k-city" name="city" autocomplete="address-level2"></div>
<label class="check"><input type="checkbox" name="consent" value="yes" required data-msg="Please tick the box so we can keep your details."><span>I agree SmokyDuck Studio may keep these details to consider me for projects (<a href="legal.html">privacy</a>).</span></label></div>
<div class="sf-act"><button class="btn" type="submit" data-label="Send application">Send application</button></div><p class="sf-err" role="alert"></p></fieldset>

<fieldset class="step end" data-end><legend>Thank you<span data-who></span>. <em>You're in the flock.</em></legend>
<p>Your application is with us. We'll get in touch when a project fits your <span class="d">voice</span> or languages.</p>
<p><a class="u" href="work.html">Hear our work →</a></p></fieldset>

<div class="sf-foot"><button class="sf-back" type="button" hidden>← Back</button><span></span></div>
</form>"""

PAGES["careers.html"] = lambda: head("Careers: Voice Artists & Linguists | SmokyDuck",
    "Join SmokyDuck Studio's roster: voice artists, dubbing artists, translators, subtitlers and sound engineers in every Indian language.", "careers.html") + nav("") + \
    pagehead("Careers", "Join the <em>flock.</em>", "We're always looking for great voices and native linguists in every Indian language.") + f"""
<section class="sec light"><div class="wrap contact">
<div class="ways rv"><p class="label">( Who we work with )</p>
<ul class="roles">{"".join(f"<li>{r}</li>" for r in ["Voice artists", "Dubbing artists", "Translators and linguists", "Subtitlers", "Sound engineers"])}</ul>
<p class="muted" style="font-size:17px;font-weight:300;max-width:380px">Freelance, project by project, in Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Urdu, Kannada, Malayalam, Odia, Punjabi, Assamese and every other Indian language. Share a link to your demo or samples, and we'll get in touch when a project fits your voice or languages.</p>
<p class="muted" style="font-size:15px;max-width:380px">We never publish, share or clone your voice without your written consent.</p></div>
{careers_form()}</div></section>
""" + FOOT

PAGES["legal.html"] = lambda: head("Privacy & Terms | SmokyDuck Studio", "How SmokyDuck Studio handles your data, and the terms for our services.", "legal.html") + nav("") + \
    pagehead("Legal", "Privacy &amp; <em>Terms.</em>", f"Last updated {TODAY}.") + """
<section class="sec" style="padding-top:40px"><div class="wrap prose">
<h2>Who we are</h2>
<p>SmokyDuck Studio is an imprint of <strong>Golden Throat Voice Studios</strong>, a proprietorship of Gagan Pathak, registered under India's Goods and Services Tax.</p>
<p><strong>GSTIN:</strong> 09BJYPP3395P1ZR<br><strong>Registered address:</strong> 402, Pushpanjali Seasons Monsoon Tower, Amar Vihar Police Chowki, Dayal Bagh, Agra, Uttar Pradesh 282005, India<br><strong>Email:</strong> hello@smokyduckstudio.com</p>
<p>Quotes, contracts and invoices are issued by Golden Throat Voice Studios.</p>
<h2>Privacy</h2>
<p>SmokyDuck Studio (Golden Throat Voice Studios) runs smokyduckstudio.com. Questions about your data: hello@smokyduckstudio.com.</p>
<p><strong>What we collect.</strong> What you send through our contact or careers forms, the website chat, email or WhatsApp (your name, email, company and project details, or your application), and the files you share for a project. If you allow it, Google Analytics records anonymous page visits.</p>
<p><strong>Why.</strong> To reply to you, quote, deliver and invoice work. We don't sell your data or add you to mailing lists.</p>
<p><strong>Who sees it.</strong> Our team, and the voice artists or linguists working on your project under confidentiality. We use Google (email, Drive, Sheets), Hostinger (website hosting, where careers applications and any resume you upload are stored) and FormSubmit (delivering website chat requests by email) to run the business.</p>
<p><strong>Voice artists.</strong> We never publish, share or clone an artist's voice without their written consent.</p>
<p><strong>Your rights.</strong> You can ask us to show, correct or delete your data at any time, under India's DPDP Act 2023, the UK GDPR or the EU GDPR. We reply within 30 days.</p>
<p><strong>Cookies.</strong> The site works without cookies. Analytics cookies are set only if you choose “Allow”.</p>
<h2>Terms</h2>
<p><strong>Quotes.</strong> Each project's scope, price, deadline and usage rights are set out in its quote, valid for 30 days.</p>
<p><strong>Your material.</strong> You confirm you have the right to give us the scripts and media for the work.</p>
<p><strong>Usage.</strong> Recordings are licensed for the media, region and period in the quote. Wider use needs a new licence. Recordings may not be used to train AI or create a synthetic voice without the artist's written consent.</p>
<p><strong>Ownership.</strong> Once paid in full, the delivered files are yours, within the agreed usage.</p>
<p><strong>Confidentiality.</strong> We keep your files private and will sign your NDA.</p>
<p><strong>Liability.</strong> Our liability for a project is limited to its fee. These terms are governed by the laws of India.</p>
</div></section>
""" + FOOT

def notfound():
    s = head("Page not found | SmokyDuck Studio", "This page doesn't exist.", "404.html", robots="noindex") + nav("") + \
        pagehead("404", "Dead <em>air.</em>", 'This page doesn\'t exist. <a class="u" href="index.html" style="color:#f4f4f0">Back home →</a>') + FOOT
    s = re.sub(r'(href|src)="(?!https?:|mailto:|#|/)([^"]+)"', r'\1="/\2"', s)
    return s
PAGES["404.html"] = notfound

if __name__ == "__main__":
    for p, fn in PAGES.items():
        open(os.path.join(OUT, p), "w", encoding="utf-8").write(fn())
    urls = [p for p in PAGES if p != "404.html"]
    open(os.path.join(OUT, "sitemap.xml"), "w").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        "".join(f'  <url><loc>{BASE}{"" if p=="index.html" else p}</loc><lastmod>{TODAY}</lastmod></url>\n' for p in urls) + "</urlset>\n")
    open(os.path.join(OUT, "robots.txt"), "w").write(f"User-agent: *\nAllow: /\n\nSitemap: {BASE}sitemap.xml\n")
    print("built", len(PAGES), "pages")
