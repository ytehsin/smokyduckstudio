/* smokyDuck — one-question-at-a-time forms (careers, later contact).
   Markup: <form data-steps data-endpoint="api/submit.php"> with <fieldset class="step"> children.
   A step can carry data-if="field:Value|Other" to show only when that answer was given.
   Single-choice steps (data-auto) move on as soon as an option is picked. */
(function () {
  "use strict";
  document.querySelectorAll("form[data-steps]").forEach(function (f) {
    var steps = [].slice.call(f.querySelectorAll(".step"));
    var bar = f.querySelector(".sf-bar i"), count = f.querySelector(".sf-count");
    var back = f.querySelector(".sf-back"), cur = 0;

    function vals(name) {
      return [].slice.call(f.querySelectorAll('[name="' + name + '"]')).filter(function (i) {
        return (i.type === "checkbox" || i.type === "radio") ? i.checked : i.value.trim();
      }).map(function (i) { return i.value; });
    }
    function applies(el) {
      var c = el.getAttribute("data-if"); if (!c) return true;
      var p = c.split(":"), want = p[1].split("|"), have = vals(p[0]);
      return have.some(function (v) { return want.indexOf(v) > -1; });
    }
    function maybe(el) { var c = el.getAttribute("data-if"); return !c || !vals(c.split(":")[0]).length || applies(el); }
    function live() { return steps.filter(function (s) { return maybe(s) && !s.hasAttribute("data-end"); }); }
    function show(i, dir) {
      var s = steps[i];
      steps.forEach(function (x) { x.classList.remove("on", "back"); x.hidden = true; });
      s.hidden = false; if (dir < 0) s.classList.add("back");
      void s.offsetWidth; s.classList.add("on");
      f.querySelectorAll("[data-if]").forEach(function (el) { if (!el.classList.contains("step")) el.hidden = !applies(el); });
      var l = live(), n = l.indexOf(s);
      var end = s.hasAttribute("data-end");
      if (count) count.textContent = end ? "" : "( " + pad(n + 1) + " / " + pad(l.length) + " )";
      if (bar) bar.style.transform = "scaleX(" + (end ? 1 : (n + 1) / l.length) + ")";
      if (back) back.hidden = (n <= 0) || end;
      cur = i;
      var first = s.querySelector("input:not([type=hidden]),textarea,button");
      if (first && dir !== 0 && window.matchMedia("(pointer: fine)").matches) first.focus({ preventScroll: true });
      if (dir !== 0) { var t = f.getBoundingClientRect().top; if (t < 0 || t > innerHeight * .6) f.scrollIntoView({ behavior: "smooth", block: "start" }); }
    }
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    function ok(s) {
      var err = s.querySelector(".sf-err"); if (err) err.textContent = "";
      var groups = s.querySelectorAll("[data-need]");
      for (var g = 0; g < groups.length; g++) if (!vals(groups[g].getAttribute("data-need")).length) { say(s, groups[g].getAttribute("data-msg") || "Pick at least one."); return false; }
      var ins = s.querySelectorAll("input,textarea");
      for (var k = 0; k < ins.length; k++) {
        var el = ins[k]; if (el.closest("[hidden]")) continue;
        if (!el.checkValidity()) { say(s, el.getAttribute("data-msg") || el.validationMessage); el.focus(); return false; }
      }
      var file = s.querySelector('input[type=file]');
      if (file && file.files[0] && file.files[0].size > 5 * 1024 * 1024) { say(s, "Please keep the file under 5 MB."); return false; }
      var either = s.getAttribute("data-either");
      if (either) { var a = either.split(","); if (!a.some(function (n) { var e = f.elements[n]; return e && (e.files ? e.files.length : e.value.trim()); })) { say(s, s.getAttribute("data-either-msg")); return false; } }
      return true;
    }
    function say(s, t) { var e = s.querySelector(".sf-err"); if (e) e.textContent = t; }
    function next() {
      var s = steps[cur]; if (!ok(s)) return;
      for (var i = cur + 1; i < steps.length; i++) if (applies(steps[i])) { show(i, 1); return; }
    }
    function prev() {
      for (var i = cur - 1; i >= 0; i--) if (applies(steps[i]) && !steps[i].hasAttribute("data-end")) { show(i, -1); return; }
    }

    f.addEventListener("click", function (e) {
      if (e.target.closest(".sf-next")) { e.preventDefault(); next(); }
      if (e.target.closest(".sf-back")) { e.preventDefault(); prev(); }
    });
    f.addEventListener("change", function (e) {
      var s = e.target.closest(".step");
      if (s) { var er = s.querySelector(".sf-err"); if (er) er.textContent = ""; }
      if (s && s.hasAttribute("data-auto") && e.target.type === "radio") setTimeout(next, 260);
      f.querySelectorAll("[data-if]").forEach(function (el) { if (!el.classList.contains("step")) el.hidden = !applies(el); });
    });
    f.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.target.tagName !== "TEXTAREA" && e.target.type !== "submit") {
        e.preventDefault(); if (!steps[cur].querySelector("[type=submit]")) next(); else f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event("submit"));
      }
    });
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var s = steps[cur]; if (!ok(s)) return;
      if (f.website_hp && f.website_hp.value) return;
      var fd = new FormData(f);
      steps.forEach(function (st) { if (!applies(st)) st.querySelectorAll("[name]").forEach(function (i) { fd.delete(i.name); }); });
      f.querySelectorAll("[data-if]:not(.step)").forEach(function (el) { if (!applies(el)) el.querySelectorAll("[name]").forEach(function (i) { fd.delete(i.name); }); });
      fd.append("page", location.pathname);
      var b = s.querySelector("[type=submit]"); b.disabled = true; b.textContent = "Sending…";
      var crm = function () {
        /* copy to the Google Sheet CRM (Apps Script), same field names as before */
        var C = window.SD_CONFIG || {};
        if (!f.hasAttribute("data-crm") || !C.formEndpoint || f.hasAttribute("data-demo")) return;
        var o = {}; fd.forEach(function (v, k) { if (typeof v !== "string" || !v) return; k = k.replace("[]", ""); o[k] = o[k] ? o[k] + ", " + v : v; });
        if (o.need && o.need.indexOf("test") > -1) o.services = (o.services ? o.services + ", " : "") + o.need;
        if (o.mode) o.services = (o.services || "") + " (" + o.mode + ")";
        o.submittedAt = new Date().toISOString();
        fetch(C.formEndpoint, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(o) }).catch(function () {});
      };
      var done = function () {
        crm();
        var nm = (f.elements.name && f.elements.name.value.split(" ")[0]) || "";
        var who = f.querySelector("[data-who]"); if (who) who.textContent = nm ? ", " + nm : "";
        if (window.gtag) gtag("event", "generate_lead", { form_type: f.elements.formType ? f.elements.formType.value : "form" });
        show(steps.indexOf(f.querySelector("[data-end]")), 1);
      };
      if (f.hasAttribute("data-demo")) { setTimeout(done, 600); return; }
      fetch(f.getAttribute("data-endpoint"), { method: "POST", body: fd, headers: { "Accept": "application/json" } })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || r.status); }); })
        .then(done)
        .catch(function (err) { say(s, (err && err.message && err.message.length < 140 ? err.message + " " : "") + "If it keeps failing, email your details to " + (f.getAttribute("data-fallback") || "hello@smokyduckstudio.com") + "."); })
        .finally(function () { b.disabled = false; b.textContent = b.getAttribute("data-label") || "Send"; });
    });

    f.classList.add("sf-ready");
    show(0, 0);
    /* links like contact.html?need=Free+30-second+test+dub pre-pick an answer and skip ahead */
    var qs = new URLSearchParams(location.search), jumped = false;
    qs.forEach(function (v, k) {
      [].slice.call(f.querySelectorAll('[name="' + k + '"],[name="' + k + '[]"]')).forEach(function (i) {
        if ((i.type === "radio" || i.type === "checkbox") && i.value === v) { i.checked = true; if (steps[0].contains(i)) jumped = true; }
      });
    });
    if (jumped) next();
  });
})();
