/* The setup page: a customer's answers, a live preview of their one-page website, and one send at the end.
   With HOOK empty the page is a preview and sends nothing, on any host. */
(function () {
  "use strict";
  var HOOK = "https://services.leadconnectorhq.com/hooks/9ophtLFZ7Cc5yKrLBrbP/webhook-trigger/1e8e6a2c-1885-406b-9059-55ebe93f5f90";            /* the "Setup page answers" workflow in HighLevel */
  var UPLOAD = "https://api.leadconnectorhq.com/widget/form/aveFoDROhpukEfYw5tR0";          /* the "Your logo and photos" form in HighLevel */
  var VOICES = [
    { name: "Hope", about: "Woman. Warm and chatty. The voice on our demo line.", sample: "/assets/voices/hope.mp3" },
    { name: "Dakota H", about: "Woman. Southern, clear and friendly.", sample: "/assets/voices/dakota.mp3" },
    { name: "Brad", about: "Man. Easygoing and kind.", sample: "/assets/voices/brad.mp3" },
    { name: "Mark", about: "Man. Casual and natural.", sample: "/assets/voices/mark.mp3" }
  ];
  var TIMEOUT_MS = 15000, KEEP = "morvex-setup-1";
  var S = window.MORVEX_SITES, form = document.getElementById("setup"), preview = !HOOK;
  function $(id) { return document.getElementById(id); }
  function all(sel, from) { return Array.prototype.slice.call((from || document).querySelectorAll(sel)); }
  function val(id) { return $(id).value.trim(); }
  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  var DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  var asked = (/[?&]plan=(starter|growth)\b/i.exec(location.search) || [])[1];
  var NEED_CODE = false;   /* true once every welcome email carries the private link. Until then old links still work */
  var code = (/[?&]code=([0-9a-f]{32})(?:&|$)/.exec(location.search) || [])[1] || "";   /* the private code in the welcome email link. Without it the answers are refused */
  var state = { step: 0, plan: asked ? (asked.toLowerCase() === "growth" ? "Growth" : "Starter") : "", days: DAYS.slice(0, 5), hoursMode: "same", per: {}, asks: ["Name", "Phone number", "What they need"], showAddress: "", deposit: "No", aiWhen: "", voice: "", aiPrices: "", site: "", look: "trades", size: "phone", sending: false, sent: false, missedEdited: false, headlineEdited: false };
  var CHOICES = ["plan", "showAddress", "hoursMode", "deposit", "aiWhen", "voice", "aiPrices", "site", "look", "webAddr", "size"];
  function panes() { return ["business", "services", "calls"].concat(state.plan === "Growth" ? ["ai"] : [], ["website"]); }

  /* fixed lists */
  DAYS.forEach(function (d) { var b = make("button", "", d); b.type = "button"; b.setAttribute("data-day", d); $("days").appendChild(b); });
  function clock(h) { var hour = Math.floor(h), half = h % 1 ? ":30" : ":00"; return (hour % 12 || 12) + half + (hour < 12 ? " AM" : " PM"); }
  var ALLDAY = "Open 24 hours", TIMES = []; for (var h = 5; h <= 23.5; h += 0.5) TIMES.push(clock(h));
  function times(sel, open, value) { (open ? [ALLDAY] : []).concat(TIMES).forEach(function (t) { sel.appendChild(make("option", "", t)); }); sel.value = value; }
  times($("open"), true, "8:00 AM"); times($("close"), false, "6:00 PM");
  /* one row per day, for people whose Saturday is not their Monday */
  DAYS.forEach(function (d) {
    var row = make("div", "su-day"); row.id = "day" + d; row.setAttribute("role", "group"); row.setAttribute("aria-label", d); row.appendChild(make("strong", "", d));
    ["open", "close"].forEach(function (k) {
      var sel = make("select"); sel.setAttribute("data-per", d); sel.setAttribute("data-k", k); sel.setAttribute("aria-label", d + (k === "open" ? " opens" : " closes")); times(sel, k === "open", "8:00 AM");
      sel.addEventListener("input", function () { state.per[d][k] = sel.value; wrong("perDay", ""); });   /* the form listener then repaints and keeps it */ row.appendChild(sel);
    });
    $("perDay").appendChild(row);
  });
  ["Name", "Phone number", "Address", "What they need", "How soon they need it", "New or returning customer"].forEach(function (a) { var b = make("button", "", a); b.type = "button"; b.setAttribute("data-ask", a); $("asks").appendChild(b); });
  (function () {
    var z = ""; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { /* keeps Eastern */ }
    var map = { "America/Chicago": "Central", "America/Denver": "Mountain", "America/Phoenix": "Arizona", "America/Los_Angeles": "Pacific", "America/Anchorage": "Alaska", "Pacific/Honolulu": "Hawaii" };
    if (map[z]) $("zone").value = map[z];
  })();
  VOICES.forEach(function (v) {
    var row = make("div", "su-voice"), b = make("button", "choice"); b.type = "button"; b.setAttribute("data-v", v.name);
    b.appendChild(make("span", "choice-name", v.name)); b.appendChild(make("span", "choice-about", v.about)); row.appendChild(b);
    if (v.sample) {
      var play = make("button", "play", "Play"); play.type = "button"; play.setAttribute("aria-label", "Play " + v.name); play.setAttribute("data-sample", v.sample); row.appendChild(play);
    }
    $("voice").appendChild(row);
  });
  var samples = VOICES.some(function (v) { return v.sample; });
  $("voiceHelp").textContent = samples ? "You can change it later." : "To hear Hope, call our AI demo at (470) 470-4659. It’s an automated AI receptionist, and calls may be recorded. You can change the voice later.";
  var player = null;
  $("voice").addEventListener("click", function (e) {
    var b = e.target.closest("[data-sample]"); if (!b) return;
    if (player) player.pause();
    player = new Audio(b.getAttribute("data-sample")); player.play().catch(function () { /* the browser refused; nothing to undo */ });
  });
  Object.keys(S.LOOKS).forEach(function (k) {
    var b = make("button"); b.type = "button"; b.setAttribute("data-v", k);
    var sw = make("span", "swatch sw-" + k); sw.setAttribute("aria-hidden", "true"); sw.appendChild(make("b", "", "Aa")); sw.appendChild(make("i")); b.appendChild(sw);
    b.appendChild(make("strong", "", S.LOOKS[k].name)); b.appendChild(make("span", "about", S.LOOKS[k].about)); $("look").appendChild(b);
  });

  /* services */
  var count = 0;
  function addService(s, focus) {
    if (all(".su-svc").length >= 12) return;
    var n = ++count, box = make("fieldset", "su-svc"); box.appendChild(make("legend"));
    [["name", "Service", "wide", "Example: haircut"], ["price", "Price", "", "Example: $50"], ["time", "How long", "", ""]].forEach(function (f) {
      var d = make("div", "field " + f[2]), l = make("label", "", f[1]), i = make(f[0] === "time" ? "select" : "input");
      i.id = "svc" + n + f[0]; l.htmlFor = i.id; i.setAttribute("data-f", f[0]);
      if (f[0] === "time") ["", "15 min", "30 min", "45 min", "1 hour", "1.5 hours", "2 hours", "3 hours", "4 hours", "All day"].forEach(function (t) { var o = make("option", "", t || "It varies"); o.value = t; i.appendChild(o); });
      else { i.type = "text"; i.maxLength = f[0] === "name" ? 80 : 30; i.placeholder = f[3]; }
      i.value = s && s[f[0]] || ""; d.appendChild(l); d.appendChild(i); box.appendChild(d);
    });
    var drop = make("button", "su-drop", "Remove"); drop.type = "button";
    drop.addEventListener("click", function () { box.remove(); number(); changed(); $("addService").focus(); });
    box.appendChild(drop); $("services").appendChild(box); number();
    if (focus) box.querySelector("input").focus();
  }
  function number() {
    var rows = all(".su-svc");
    rows.forEach(function (r, i) { r.querySelector("legend").textContent = "Service " + (i + 1); r.querySelector(".su-drop").hidden = rows.length < 2; r.querySelector(".su-drop").setAttribute("aria-label", "Remove service " + (i + 1)); });
    $("addService").hidden = rows.length >= 12;
  }
  function price(p) { return /^\d+(\.\d{1,2})?$/.test(p) ? "$" + p : p; }
  function services() {
    return all(".su-svc").map(function (r) { var s = {}; all("[data-f]", r).forEach(function (i) { s[i.getAttribute("data-f")] = i.value.trim(); }); s.price = price(s.price); return s; }).filter(function (s) { return s.name; });
  }
  $("addService").addEventListener("click", function () { addService(null, true); changed(); });

  /* words made from answers */
  function onDays() { return DAYS.filter(function (d) { return state.days.indexOf(d) >= 0; }); }
  function dayHours(d) { return state.hoursMode === "diff" && state.per[d] || { open: val("open"), close: val("close") }; }
  function span(h) { return h.open === ALLDAY ? "24 hours" : (h.open + " to " + h.close).replace(/:00/g, ""); }
  function hours() {   /* "Mon to Fri, 8 AM to 6 PM. Sat, 9 AM to 1 PM" */
    var runs = [];
    onDays().forEach(function (d) {
      var i = DAYS.indexOf(d), t = span(dayHours(d)), last = runs[runs.length - 1];
      if (last && last.t === t && last.to === i - 1) last.to = i; else runs.push({ from: i, to: i, t: t });
    });
    var lines = [];
    runs.forEach(function (r) {
      var name = r.from === r.to ? DAYS[r.from] : DAYS[r.from] + " to " + DAYS[r.to], same = lines.filter(function (l) { return l.t === r.t; })[0];
      if (same) same.days.push(name); else lines.push({ t: r.t, days: [name] });
    });
    return lines.map(function (l) { return l.days.join(", ") + ", " + l.t; }).join(". ");
  }
  function backwards(h) { return h.open !== ALLDAY && TIMES.indexOf(h.open) >= TIMES.indexOf(h.close); }
  function standardText() { return "Hi, this is " + (val("biz") || "[your business]") + ". Sorry we missed your call. How can we help? Reply here and we’ll get right back to you. Reply STOP to opt out."; }

  /* what the page shows */
  function paint() {
    CHOICES.forEach(function (id) { all("[data-v]", $(id)).forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-v") === state[id])); }); });
    all("[data-day]").forEach(function (b) { b.setAttribute("aria-pressed", String(state.days.indexOf(b.getAttribute("data-day")) >= 0)); });
    $("planBox").hidden = !!asked;
    var diff = state.hoursMode === "diff";
    $("sameBox").hidden = diff; $("perDay").hidden = !diff; $("close").disabled = val("open") === ALLDAY;
    if (diff) onDays().forEach(function (d) { if (!state.per[d]) state.per[d] = { open: val("open"), close: val("close") }; });
    DAYS.forEach(function (d) {
      var row = $("day" + d), per = state.per[d]; row.hidden = state.days.indexOf(d) < 0;
      if (per) all("select", row).forEach(function (x) { var k = x.getAttribute("data-k"); x.value = per[k]; if (k === "close") x.disabled = per.open === ALLDAY; });
    });
    all("[data-q]").forEach(function (b) { var n = +b.getAttribute("data-q"); b.setAttribute("aria-pressed", String(onDays().join() === DAYS.slice(0, n).join())); });
    all("[data-ask]").forEach(function (b) { b.setAttribute("aria-pressed", String(state.asks.indexOf(b.getAttribute("data-ask")) >= 0)); });
    $("depBox").hidden = state.deposit === "No"; $("carrierBox").hidden = val("carrier") !== "Other or not sure";
    $("depAmountLabel").textContent = state.deposit === "Percent" ? "What percentage?" : "How many dollars?";
    if (!state.missedEdited) $("missed").value = standardText();
    $("siteBox").hidden = state.site !== "make"; $("haveBox").hidden = state.site !== "have"; $("ownDomainBox").hidden = state.webAddr !== "own"; $("wantDomainBox").hidden = state.webAddr !== "buy";
    if (!state.headlineEdited) $("headline").value = S.LOOKS[state.look].headline;
    var list = panes(), show = list[state.step] === "website" && state.site === "make" && !state.sent;
    $("preview").hidden = !show;
    if (show) drawSite();
  }
  function drawSite() {
    var d = { name: val("biz") || "Your business", phone: "", areas: val("areas"), hours: hours(), services: services(), headline: val("headline"), legal: val("legal"), address: state.showAddress === "Yes" ? val("address") : "" };
    var p = S.parts(state.look, d), page = $("page"), ws = make("div", "ws ws-" + state.look);
    ws.innerHTML = p.top + '<div class="su-cal">Your booking calendar goes here</div>' + p.bottom;   /* every answer is escaped in sites.js */
    page.replaceChildren(ws); fitSite();
  }
  function fitSite() {
    var screen = $("screen"), page = $("page"), desk = state.size === "desk", w = desk ? 1200 : 390;
    screen.classList.toggle("desk", desk);
    var k = Math.min(1, screen.clientWidth / w);
    page.style.width = (desk ? w : Math.max(320, screen.clientWidth)) + "px";
    page.style.transform = desk ? "scale(" + k + ")" : "none";
    page.style.height = desk ? page.firstChild.offsetHeight * k + "px" : "auto";
  }
  /* beside the form on a computer; above the Send button on a phone, so nobody sends before seeing it */
  function placePreview() { var narrow = window.innerWidth < 960, at = narrow ? $("siteBox") : form.parentNode; if ($("preview").parentNode !== at) at.appendChild($("preview")); }
  window.addEventListener("resize", function () { placePreview(); if (!$("preview").hidden) fitSite(); });

  /* answers survive a refresh in this tab only, and go once they are sent */
  function keep() {
    if (state.sent) return;
    var f = {}; all("input[id],select[id],textarea[id]", form).forEach(function (e) { if (e.id !== "hp" && !/^svc/.test(e.id)) f[e.id] = e.value; });
    try { sessionStorage.setItem(KEEP, JSON.stringify({ f: f, s: state, v: services() })); } catch (e) { /* storage is off; the page still works */ }
  }
  function restore() {
    var k = null; try { k = JSON.parse(sessionStorage.getItem(KEEP)); } catch (e) { /* nothing kept */ }
    if (!k || !k.f || !k.s) return;
    Object.keys(k.f).forEach(function (id) { if ($(id)) $(id).value = k.f[id]; });
    CHOICES.concat(["days", "per", "asks", "missedEdited", "headlineEdited"]).forEach(function (n) { if (k.s[n] !== undefined && !(n === "plan" && asked)) state[n] = k.s[n]; });
    (k.v || []).forEach(function (s) { addService(s); });
  }
  function changed() { paint(); keep(); }
  CHOICES.forEach(function (id) {
    $(id).addEventListener("click", function (e) { var b = e.target.closest("[data-v]"); if (!b || state.sending) return; state[id] = b.getAttribute("data-v"); wrong(id, ""); changed(); if (id === "plan") steps(); });
  });
  $("days").addEventListener("click", function (e) {
    var b = e.target.closest("[data-day]"); if (!b) return; var d = b.getAttribute("data-day"), i = state.days.indexOf(d);
    if (i < 0) state.days.push(d); else state.days.splice(i, 1); wrong("days", ""); changed();
  });
  $("quick").addEventListener("click", function (e) { var b = e.target.closest("[data-q]"); if (!b) return; state.days = DAYS.slice(0, +b.getAttribute("data-q")); wrong("days", ""); changed(); });
  $("asks").addEventListener("click", function (e) {
    var b = e.target.closest("[data-ask]"); if (!b) return; var a = b.getAttribute("data-ask"), i = state.asks.indexOf(a);
    if (i < 0) state.asks.push(a); else state.asks.splice(i, 1); wrong("asks", ""); changed();
  });
  form.addEventListener("input", function (e) {
    if (e.target.id === "missed") state.missedEdited = !!val("missed") && val("missed") !== standardText();
    if (e.target.id === "headline") state.headlineEdited = true;
    if (e.target.getAttribute("aria-invalid")) wrong(e.target.id, "");
    if (e.target.id === "missed" && !state.missedEdited) { keep(); return; }   /* let them clear the box and type */
    changed();
  });
  form.addEventListener("focusout", function (e) { if (e.target.id === "missed" || e.target.id === "headline") { if (e.target.id === "headline" && !val("headline")) state.headlineEdited = false; changed(); } });

  /* checks */
  function usPhone(v) {
    var d = v.replace(/\D/g, ""); if (d.length === 11 && d.charAt(0) === "1") d = d.slice(1);
    return d.length === 10 && !/^[01]/.test(d) && !/^.{3}[01]/.test(d) ? "+1" + d : null;
  }
  function email(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
  function wrong(id, text) {
    var el = $(id); if (!el) return; var err = $(id + "-err");
    if (!err) { if (!text) return; err = make("p", "err"); err.id = id + "-err"; el.after(err); }
    err.textContent = text; err.hidden = !text;
    if (text) { el.setAttribute("aria-describedby", err.id); if (/INPUT|SELECT|TEXTAREA/.test(el.tagName)) el.setAttribute("aria-invalid", "true"); }
    else { el.removeAttribute("aria-invalid"); el.removeAttribute("aria-describedby"); }
  }
  /* A service with no name can't be sent, so we ask. Our example words look like an answer to some people. */
  function serviceNames() {
    var names = all('.su-svc [data-f="name"]');
    return names.length ? names.map(function (i) { return [i.id, i.value.trim() ? "" : names.length > 1 ? "Type this service’s name, or press Remove." : "Type the name of your service."]; }) : [["addService", "Add at least one service."]];
  }
  var CHECKS = {
    business: function () { return [["email", email(val("email")) ? "" : "Enter your email, like name@business.com."], ["biz", val("biz") ? "" : "Add your business name."], ["legal", val("legal") ? "" : "Add your legal name."],
      ["address", !val("address") ? "Add your business address." : /\bp\.?\s*o\.?\s*box\b/i.test(val("address")) ? "Use a street address, not a PO box." : /\d{5}(-\d{4})?\s*$/.test(val("address")) ? "" : "Add the city and state, and end with the ZIP."], ["showAddress", state.showAddress ? "" : "Pick one."], ["plan", state.plan ? "" : "Pick your plan."],
      ["days", state.days.length ? "" : "Pick the days you’re open."], ["close", state.hoursMode === "diff" || !backwards({ open: val("open"), close: val("close") }) ? "" : "Closing time should be later than opening time."], ["perDay", state.hoursMode === "same" ? "" : onDays().filter(function (d) { return backwards(dayHours(d)); }).map(function (d) { return d + " closes before it opens. "; }).join("").trim()], ["areas", val("areas") ? "" : "Add the areas you cover."]]; },
    services: function () { return serviceNames().concat([
      ["depAmount", state.deposit === "No" ? "" : !/^\$?\d+(\.\d{1,2})?%?$/.test(val("depAmount")) || !+val("depAmount").replace(/[$%]/g, "") ? "Enter a number." : state.deposit === "Percent" && +val("depAmount").replace(/[$%]/g, "") > 100 ? "Enter 100 or less." : ""]]); },
    calls: function () { return [["missed", /\bstop\b/i.test(val("missed")) || !val("missed") ? "" : "Add “Reply STOP to opt out.” at the end."], ["alertName", val("alertName") ? "" : "Add a name."], ["alertMobile", usPhone(val("alertMobile")) ? "" : "Enter a 10-digit mobile number."],
      ["alertEmail", email(val("alertEmail")) ? "" : "Enter an email, like name@business.com."], ["carrier", val("carrier") ? "" : "Choose your phone company."], ["device", val("device") ? "" : "Choose your phone type."]]; },
    ai: function () { var none = /^(none|no|n\/a|nothing)\.?$/i.test(val("urgent")); return [["aiWhen", state.aiWhen ? "" : "Pick one."], ["voice", state.voice || state.aiWhen === "Never" ? "" : "Pick a voice."], ["aiPrices", state.aiPrices ? "" : "Pick one."], ["asks", state.asks.length || val("aiAsk") ? "" : "Pick at least one."],
      ["urgent", val("urgent") ? "" : "Tell us what counts, or write “None”."], ["urgentPhone", none && !val("urgentPhone") || usPhone(val("urgentPhone")) ? "" : "Enter a 10-digit number."]]; },
    website: function () { return [["site", state.site ? "" : "Pick one."], ["ownSite", state.site !== "have" || /^\S+\.[^\s.]{2,}$/.test(val("ownSite")) ? "" : "Add your website address, like yourbusiness.com."],
      ["webAddr", state.site !== "make" || state.webAddr ? "" : "Pick one. Not sure? Pick the free one."], ["ownDomain", state.site !== "make" || state.webAddr !== "own" || /^\S+\.[^\s.]{2,}$/.test(val("ownDomain")) ? "" : "Add your web address, like yourbusiness.com."]]; }
  };
  function check(name) {
    var bad = null; CHECKS[name]().forEach(function (c) { wrong(c[0], c[1]); if (c[1] && !bad) bad = $(c[0]); }); return bad;
  }
  function reveal(el) { (/INPUT|SELECT|TEXTAREA/.test(el.tagName) ? el : el.querySelector("button") || el).focus({ preventScroll: true }); el.scrollIntoView({ block: "center" }); }

  /* steps */
  function steps() {
    var list = panes(); $("stepCount").textContent = "Step " + (state.step + 1) + " of " + list.length;
    $("bar").replaceChildren.apply($("bar"), list.map(function (_, i) { return make("i", i <= state.step ? "on" : ""); }));
  }
  function show(i, focus) {
    state.step = i; var list = panes(), name = list[i];
    all(".su-pane").forEach(function (p) { p.hidden = p.getAttribute("data-pane") !== name; });
    $("back").hidden = i === 0; $("next").textContent = i === list.length - 1 ? "Send my answers" : "Continue"; $("fail").hidden = true;
    if (name === "calls" && !val("alertEmail")) $("alertEmail").value = val("email");
    steps(); paint();
    if (focus) { form.querySelector('[data-pane="' + name + '"] h2').focus({ preventScroll: true }); form.scrollIntoView({ block: "start" }); }
  }
  $("back").addEventListener("click", function () { if (!state.sending && state.step) show(state.step - 1, true); });

  /* one flat list of text answers. HighLevel files them as "Pending" until a person has checked them */
  function payload() {
    var ai = state.plan === "Growth", site = state.site === "make", amount = val("depAmount").replace(/[$%]/g, "");
    return {
      form: "setup-1", setup_code: code, email: val("email").toLowerCase(), business_name: val("biz"), legal_name: val("legal"), address: val("address"), show_address: state.showAddress, plan: state.plan,
      hours: hours(), time_zone: val("zone"), areas: val("areas"),
      services: services().map(function (s) { return [s.name, s.price || "no price given", s.time || "time varies"].join(" | "); }).join("\n"),
      booking_notice: val("notice"), deposit: state.deposit === "No" ? "No" : state.deposit === "Percent" ? amount + "%" : "$" + amount,
      missed_call_text: val("missed") || standardText(),
      alert_name: val("alertName"), alert_mobile: usPhone(val("alertMobile")), alert_email: val("alertEmail"),
      phone_company: val("carrier") === "Other or not sure" && val("carrierName") ? "Other: " + val("carrierName") : val("carrier"), phone_type: val("device"),
      website_choice: site ? "Make one: " + S.LOOKS[state.look].name + " | Web address: " + (state.webAddr === "own" ? "Has " + val("ownDomain") : state.webAddr === "buy" ? "Buy one for them: " + (val("wantDomain") || "suggest names") : "Free one") : "Has a website", website_words: site ? val("headline") : val("ownSite"),
      ai_when: ai ? state.aiWhen : "", ai_prices: ai ? state.aiPrices : "", ai_ask: ai ? state.asks.concat(val("aiAsk") || []).join(", ") : "",
      emergency_meaning: ai ? val("urgent") : "", emergency_number: ai ? usPhone(val("urgentPhone")) || "" : "", ai_never: ai ? val("aiNever") : "",
      voice: ai ? state.voice : "", review_link: ai ? val("review") : "", submitted_at: new Date().toISOString()
    };
  }
  function send(data) {
    if (preview) return Promise.resolve();
    var ctrl = new AbortController(), timer = setTimeout(function () { ctrl.abort(); }, TIMEOUT_MS);
    return fetch(HOOK, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data), signal: ctrl.signal, credentials: "omit" })
      .then(function (r) { clearTimeout(timer); if (!r.ok) throw new Error("HTTP " + r.status); }, function (e) { clearTimeout(timer); throw e; });
  }
  function busy(on) { state.sending = on; $("next").disabled = on; $("back").disabled = on; $("next").textContent = on ? "Sending..." : "Send my answers"; }
  function failed() { busy(false); $("fail").hidden = false; $("fail").focus({ preventScroll: true }); $("fail").scrollIntoView({ block: "center" }); }
  function finished() {
    state.sent = true; try { sessionStorage.removeItem(KEEP); } catch (e) { /* storage is off */ }
    all(".su-pane").forEach(function (p) { p.hidden = true; });
    $("progress").hidden = true; $("actions").hidden = true; $("preview").hidden = true; $("done").hidden = false;
    var site = state.site === "make";
    $("doneNext").textContent = site ? (UPLOAD ? "One last thing: add your logo and up to 8 photos. Then we finish your website and show it to you before it goes live." : "We’ll email you about your logo and photos. Then we finish your website and show it to you before it goes live.") : "We’ll set up your account from your answers and email you if we need anything.";
    if (site && UPLOAD) { $("upload").href = UPLOAD; $("upload").hidden = false; }
    $("done").querySelector("h2").focus({ preventScroll: true }); form.scrollIntoView({ block: "start" });
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault(); if (state.sending || state.sent) return;
    var list = panes(), bad = check(list[state.step]);
    if (bad) { reveal(bad); return; }
    if (state.step < list.length - 1) { show(state.step + 1, true); return; }
    for (var i = 0; i < list.length; i++) if (check(list[i])) { show(i); reveal(check(list[i])); return; }
    $("fail").hidden = true; if ($("hp").value) { failed(); return; }
    busy(true); send(payload()).then(finished, failed);
  });
  $("next").addEventListener("click", function (e) { if (e.detail > 1) e.preventDefault(); });

  placePreview(); restore(); if (!all(".su-svc").length) addService();
  if (NEED_CODE && !code) { $("noCode").hidden = false; return; }
  $("previewFlag").hidden = !preview; form.hidden = false; show(0);
})();
