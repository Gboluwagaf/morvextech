/* Homepage: example tabs, "who picks up", monthly/yearly, plan choice and the five-step signup.
   Launch mode sends the answers exactly once, when "Sign up" is pressed. Before that, the only thing that can leave the
   page is the part of the email after the @, to ask whether that domain can receive email. */
(function () {
  "use strict";
  var WEBHOOK = "https://services.leadconnectorhq.com/hooks/9ophtLFZ7Cc5yKrLBrbP/webhook-trigger/crsHNcQrclvsgPUOvQWR";
  var TIMEOUT_MS = 15000;
  var $ = function (id) { return document.getElementById(id); };
  var all = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };

  /* Preview is allowed only on this computer. Everything else, including "full" until it is built, is launch. */
  var local = location.hostname === "localhost" || location.hostname === "127.0.0.1";
  var preview = local && !!window.MORVEX_CONFIG && window.MORVEX_CONFIG.mode === "preview";
  if (preview) {
    var robots = document.createElement("meta");
    robots.name = "robots"; robots.content = "noindex";
    document.head.appendChild(robots);
  }

  var PLANS = [
    { name: "Starter", first: "$29", then: "$39", year: "$390" },
    { name: "Growth", first: "$59", then: "$79", year: "$790" }
  ];
  var BOOKINGS = ["Customers book online", "I have a booking link", "I book jobs myself", "I don’t take bookings"];
  var ABOUT = [
    ["Text-back, your own booking page, reminders and one inbox.", "Text-back with your booking link, and one inbox for every lead.", "Text-back, a calendar for your jobs, reminders and one inbox.", "Text-back, and one inbox for every lead."],
    ["Adds AI that answers, texts and books for you.", "Adds AI that answers, texts and sends your link.", "Adds AI that answers, texts and takes messages.", "Adds AI that answers, texts and takes messages."]
  ];

  var state = { step: 1, booking: -1, plan: 0, year: false, sending: false, sent: false };
  var form = $("signup");

  function press(buttons, isOn) { buttons.forEach(function (b) { b.setAttribute("aria-pressed", isOn(b) ? "true" : "false"); }); }

  /* example conversation */
  all("[data-tab]").forEach(function (b) {
    b.addEventListener("click", function () {
      press(all("[data-tab]"), function (x) { return x === b; });
      all(".chat").forEach(function (c) {
        if (c.id === "chat-" + b.getAttribute("data-tab")) c.removeAttribute("data-off"); else c.setAttribute("data-off", "");
      });
    });
  });

  /* plan and billing: the pricing cards and step 4 share one choice */
  /* while a signup is on its way, the screen must keep matching what was sent */
  function locked() { return state.sending; }
  function terms() {
    var p = PLANS[state.plan];
    return (state.year
      ? "Your first charge is " + p.year + ", on the day your texting goes live. It renews each year until you cancel."
      : "Your first charge is " + p.first + ", on the day your texting goes live. After 3 months it’s " + p.then + " a month until you cancel.") + " To cancel, email hello@morvextech.com. Your plan runs to the end of the period you paid for.";
  }
  function paint() {
    var key = state.year ? "data-year" : "data-month";
    all("[data-month]").forEach(function (el) { el.textContent = el.getAttribute(key); });
    press(all("[data-billing]"), function (b) { return (b.getAttribute("data-billing") === "year") === state.year; });
    press(all("[data-plan]"), function (b) { return +b.getAttribute("data-plan") === state.plan; });
    press(all("[data-book]"), function (b) { return +b.getAttribute("data-book") === state.booking; });
    var b = Math.max(0, state.booking);
    $("about0").textContent = ABOUT[0][b];
    $("about1").textContent = ABOUT[1][b];
    $("linkBox").hidden = state.booking !== 1;
    $("terms").textContent = terms();
  }
  all("[data-billing]").forEach(function (b) {
    b.addEventListener("click", function () { if (locked()) return; state.year = b.getAttribute("data-billing") === "year"; paint(); });
  });
  all("[data-plan]").forEach(function (b) {
    b.addEventListener("click", function () { if (locked()) return; state.plan = +b.getAttribute("data-plan"); paint(); });
  });
  all("[data-choose]").forEach(function (a) {
    a.addEventListener("click", function () { if (locked()) return; state.plan = +a.getAttribute("data-choose"); paint(); });
  });
  all("[data-book]").forEach(function (b) {
    b.addEventListener("click", function () { if (locked()) return; state.booking = +b.getAttribute("data-book"); setError("books", ""); paint(); });
  });

  /* checks */
  function val(id) { return $(id).value.trim(); }
  /* +1 and 10 digits, or null. Numbers pasted from contacts and web pages carry other dashes, slashes and
     invisible direction marks, so those are tidied first. */
  function usPhone(v) {
    v = v.replace(/[\u00AD\u061C\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, "")
      .replace(/[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g, "-").trim();
    if (!/^[+()\-.\/\s\d]+$/.test(v)) return null;
    var d = v.replace(/\D/g, "");
    if (d.length === 11 && d.charAt(0) === "1") d = d.slice(1);
    if (d.length !== 10 || /^[01]/.test(d) || /^.{3}[01]/.test(d)) return null;
    return "+1" + d;
  }
  function setError(id, text) {
    if (id === "email") $("emailFix").hidden = true;
    var box = $(id + "-err"), el = $(id);
    box.textContent = text; box.hidden = !text;
    if (el.tagName !== "INPUT") return;
    var ids = (el.getAttribute("aria-describedby") || "").split(" ").filter(function (x) { return x && x !== box.id; });
    if (text) { el.setAttribute("aria-invalid", "true"); ids.push(box.id); } else el.removeAttribute("aria-invalid");
    if (ids.length) el.setAttribute("aria-describedby", ids.join(" ")); else el.removeAttribute("aria-describedby");
  }
  var CHECKS = {
    1: [["biz", function (v) { return v ? "" : "Add your business name to continue."; }],
        ["line", function (v) { return usPhone(v) ? "" : "Enter your 10-digit business number."; }]],
    2: [["books", function () { return state.booking < 0 ? "Pick one to continue." : ""; }]],
    3: [["email", function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "Enter your email, like name@business.com."; }]],
    4: [],
    5: [["name", function (v) { return v ? "" : "Add your name."; }],
        ["mobile", function (v) { return usPhone(v) ? "" : "Enter your 10-digit mobile number."; }]]
  };
  /* Email: catch slips such as gmial.com, and domains that cannot receive email. It cannot tell whether the mailbox exists. */
  var BIG = ["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "icloud.com", "comcast.net", "bellsouth.net"];
  var REAL = BIG.concat(["aol.com", "live.com", "msn.com", "me.com", "mac.com", "att.net", "mail.com", "email.com", "ymail.com", "gmx.com", "proton.me", "protonmail.com"]);
  var seen = {}, lookups = 0;
  function domainOf(v) { return v.slice(v.lastIndexOf("@") + 1).toLowerCase(); }
  /* true when one letter is missing, extra, wrong, or two neighbours are swapped */
  function oneSlip(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0, j = 0;
    while (i < a.length && a.charAt(i) === b.charAt(i)) i++;
    while (j < a.length - i && j < b.length - i && a.charAt(a.length - 1 - j) === b.charAt(b.length - 1 - j)) j++;
    var x = a.slice(i, a.length - j), y = b.slice(i, b.length - j);
    return x.length < 2 && y.length < 2 || x.length === 2 && x === y.charAt(1) + y.charAt(0) && y.length === 2;
  }
  function betterEmail(v) {
    var d = domainOf(v), to = d.replace(/\.con$/, ".com");
    if (REAL.indexOf(to) < 0) BIG.some(function (g) { if (oneSlip(to, g)) { to = g; return true; } });
    return to === d ? "" : v.slice(0, v.lastIndexOf("@") + 1) + to;
  }
  /* asks public DNS about the domain only. Answers true just when it surely takes no email; any doubt or delay lets it through. */
  function takesNoEmail(d) {
    var ctrl = window.AbortController ? new AbortController() : null;
    function ask(type) {
      return fetch("https://dns.google/resolve?type=" + type + "&name=" + encodeURIComponent(d), { credentials: "omit", referrerPolicy: "no-referrer", signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
    }
    function found(a, n) { return (a.Answer || []).filter(function (x) { return x.type === n; }); }
    var slow = new Promise(function (resolve) { setTimeout(function () { if (ctrl) ctrl.abort(); resolve(false); }, 3000); });
    var answer = ask("MX").then(function (a) {
      if (a.Status === 3) return true;
      if (a.Status !== 0) return false;
      var mx = found(a, 15);
      if (mx.length) return mx.every(function (x) { return /^\d+\s+\.$/.test(x.data); });
      return ask("A").then(function (b) { return b.Status === 3 || b.Status === 0 && !found(b, 1).length; });
    }).then(function (no) { seen[d] = no; return no; });
    return Promise.race([answer, slow]).catch(function () { return false; });
  }
  function emailStep() {
    var v = val("email"), d = domainOf(v), fix = betterEmail(v), mine = ++lookups;
    if (fix && state.keepEmail !== v) {
      state.keepEmail = v;
      setError("email", "Did you mean " + fix + "? If yours is right, press Continue again.");
      $("emailFix").textContent = "Use " + fix; $("emailFix").hidden = false;
      $("emailFix").setAttribute("data-fix", fix);
      reveal($("email")); return;
    }
    function verdict(no) {
      if (!no) { go(4); return; }
      setError("email", "“" + d + "” doesn’t seem to receive email. Check the spelling after the @.");
      reveal($("email"));
    }
    if (preview || REAL.indexOf(d) >= 0) { go(4); return; }
    if (d in seen) { verdict(seen[d]); return; }
    state.looking = true; $("next").textContent = "Checking...";
    takesNoEmail(d).then(function (no) {
      if (mine !== lookups || state.step !== 3) return;
      state.looking = false; $("next").textContent = "Continue";
      if (val("email") === v) verdict(no);
    });
  }
  $("emailFix").addEventListener("click", function () {
    $("email").value = $("emailFix").getAttribute("data-fix");
    setError("email", ""); emailStep();
  });

  /* returns the first field with a problem, after showing every message */
  function check(step) {
    var first = null;
    CHECKS[step].forEach(function (c) {
      var el = $(c[0]), text = c[1](el.tagName === "INPUT" ? el.value.trim() : "");
      setError(c[0], text);
      if (text && !first) first = el;
    });
    return first;
  }
  /* scroll no further than needed to put this stretch of the page below the sticky header and above the bottom edge */
  function fit(top, bottom) {
    var min = document.querySelector(".top").getBoundingClientRect().bottom + 8;
    var max = (window.visualViewport ? window.visualViewport.height : window.innerHeight) - 8;
    var by = top < min ? top - min : bottom > max ? Math.min(bottom - max, top - min) : 0;
    if (by) window.scrollBy(0, by);
  }
  /* keyboard only: a browser leaves a half-visible field where it is when Tab reaches it. Clicks are left alone. */
  form.addEventListener("keyup", function (e) {
    if (e.key !== "Tab" || !form.contains(document.activeElement)) return;
    var r = document.activeElement.getBoundingClientRect();
    fit(r.top, r.bottom);
  });
  /* after a failed check: put the first problem and its field on screen */
  function reveal(el) {
    var input = el.tagName === "INPUT", btn = input ? el : el.querySelector("button");
    btn.focus({ preventScroll: true });
    var top, bottom;
    if (input) { var f = el.closest(".field").getBoundingClientRect(); top = f.top; bottom = f.bottom; }
    else { top = $(el.id + "-err").getBoundingClientRect().top; bottom = btn.getBoundingClientRect().bottom; }
    fit(top, bottom);
  }
  ["biz", "line", "email", "name", "mobile"].forEach(function (id) {
    $(id).addEventListener("input", function () { if ($(id).getAttribute("aria-invalid")) setError(id, ""); });
  });

  /* steps */
  function previews() {
    var biz = val("biz");
    var tail = state.booking === 1 ? "Book here: " + (val("link") || "[your booking link]") : state.booking === 0 ? "Book here: [your booking page]" : "What can we help with?";
    $("msgPreview").textContent = "Hi, it’s " + (biz || "[your business]") + ". Sorry we missed you! " + tail;
    $("greet").textContent = "“Thanks for calling " + (biz || "your business") + ". This is the AI receptionist. How can I help?”";
  }
  function intoView() {
    if (form.getBoundingClientRect().top < 88) form.scrollIntoView({ block: "start" });
  }
  function show(step) {
    state.step = step; state.looking = false;
    all(".pane").forEach(function (p) { p.hidden = +p.getAttribute("data-step") !== step; });
    $("stepCount").textContent = "Step " + step + " of 5";
    $("bar").style.width = step * 20 + "%";
    $("back").hidden = step === 1;
    $("next").textContent = step === 5 ? "Sign up" : "Continue";
    $("fail").hidden = true;
    if (step === 3) previews();
    if (step === 5) $("mailTo").textContent = val("email");
    paint();
  }
  function go(step) {
    show(step);
    form.querySelector('.pane[data-step="' + step + '"] h3').focus({ preventScroll: true });
    intoView();
  }
  $("mailChange").addEventListener("click", function () { if (!locked()) { go(3); $("email").focus(); } });
  $("back").addEventListener("click", function () { if (!state.sending && state.step > 1) go(state.step - 1); });

  /* sending */
  function payload() {
    var p = PLANS[state.plan], sms = $("sms").checked;
    var billing = state.year ? "Yearly" : "Monthly";
    var price = state.year ? p.year + " a year" : p.first + " a month for the first 3 months, then " + p.then + " a month";
    var lines = [
      "Plan: " + p.name,
      "Billing: " + billing,
      "Price shown: " + price,
      "Business phone: " + usPhone(val("line")),
      "Website: " + (val("web") || "needs a page"),
      "Bookings: " + BOOKINGS[state.booking]
    ];
    if (state.booking === 1) lines.push("Booking link: " + (val("link") || "will add later"));
    return {
      name: val("name"), business: val("biz"), email: val("email"), phone: usPhone(val("mobile")),
      type: "Self-service signup", message: lines.join("\n"),
      /* the same answers again, one field each, so HighLevel can file them. Blank when not given. */
      signup_plan: p.name, billing_interval: billing, price_shown: price, business_phone: usPhone(val("line")),
      website: val("web"), booking_method: BOOKINGS[state.booking], booking_link: state.booking === 1 ? val("link") : "",
      sms_consent: sms,
      sms_consent_text: sms ? $("smsText").textContent : "",
      consent_timestamp: sms ? new Date().toISOString() : "",
      page_url: location.href
    };
  }
  function send(data) {
    if (preview) return Promise.resolve();
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer;
    var slow = new Promise(function (resolve, reject) {
      timer = setTimeout(function () { if (ctrl) ctrl.abort(); reject(new Error("timeout")); }, TIMEOUT_MS);
    });
    var request = fetch(WEBHOOK, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data), signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); });
    return Promise.race([request, slow]).then(function () { clearTimeout(timer); }, function (e) { clearTimeout(timer); throw e; });
  }
  function busy(on) {
    state.sending = on;
    $("next").disabled = on; $("back").disabled = on;
    $("next").textContent = on ? "Sending..." : "Sign up";
  }
  function succeed() {
    state.sent = true;
    all(".pane").forEach(function (p) { p.hidden = true; });
    $("progress").hidden = true; $("actions").hidden = true; $("fail").hidden = true;
    $("sentTo").textContent = val("email");
    $("done").hidden = false;
    $("done").querySelector("h3").focus({ preventScroll: true });
    intoView();
  }
  function failed() {
    busy(false);
    $("fail").hidden = false;
    /* the button was off while sending, so focus fell away; put it on the message unless the visitor moved elsewhere */
    if (document.activeElement === document.body || form.contains(document.activeElement)) $("fail").focus({ preventScroll: true });
    $("fail").scrollIntoView({ block: "nearest" });
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (state.sending || state.sent || state.looking) return;
    var bad = check(state.step);
    if (bad) { reveal(bad); return; }
    if (state.step === 3) { emailStep(); return; }
    if (state.step < 5) { go(state.step + 1); return; }
    /* every earlier answer is checked again before anything leaves the page */
    for (var s = 1; s < 5; s++) {
      if (check(s)) { show(s); reveal(check(s)); return; }
    }
    $("fail").hidden = true;
    /* a filled hidden field means a bot, or a browser autofill. Send nothing, and never say it worked. */
    if ($("hp").value) { failed(); return; }
    var data = payload();
    busy(true);
    send(data).then(succeed, failed);
  });

  /* The second click of a double-click must not press whatever button the first click brought up. */
  $("next").addEventListener("click", function (e) { if (e.detail > 1) e.preventDefault(); });

  show(1);
  $("next").disabled = false;   /* off in the page itself, so it cannot be pressed if this file never arrives */
  if (preview) $("previewFlag").hidden = false;
})();
