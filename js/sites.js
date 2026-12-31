/* The three one-page website templates. One place builds them, for two uses: the live preview on /setup/, and
   tools/export-sites.js, which writes the code Muse pastes into HighLevel. Every answer is escaped before it is used. */
(function (root) {
  "use strict";
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  var LOOKS = {
    trades: { name: "Bold", about: "For plumbers, electricians and other trades", photo: "electrician-trim-1260.webp", alt: "An electrician working on a wall panel", w: 1260, h: 840,
      headline: "Fixed right, by people who turn up.", book: "Book a visit", list: "What we do", when: "Pick a time that suits you" },
    salon: { name: "Soft", about: "For hair, beauty and wellness", photo: "stylist-1288.webp", alt: "A hair stylist laughing with a client in the chair", w: 1288, h: 860,
      headline: "Sit back. You’re in good hands.", book: "Book an appointment", list: "Services and prices", when: "Choose your time" },
    general: { name: "Clean", about: "For real estate and any other business", photo: "carpenter-clean-1288.webp", alt: "A carpenter drilling into a wooden wall", w: 1288, h: 860,
      headline: "Good work, booked in a minute.", book: "Book now", list: "Services", when: "Find a time" }
  };
  function tel(v) { return "tel:" + String(v).replace(/[^\d+]/g, ""); }
  function services(list) {
    return list.map(function (s) {
      return '<li><span class="ws-svc">' + esc(s.name) + (s.time ? '<span class="ws-time">' + esc(s.time) + "</span>" : "") + "</span>" +
        (s.price ? '<span class="ws-price">' + esc(s.price) + "</span>" : "") + "</li>";
    }).join("");
  }
  /* top: everything above the booking calendar. bottom: everything below it. */
  function parts(look, d) {
    var L = LOOKS[look], base = d.base || "";
    var call = d.phone ? '<a class="ws-btn ws-call" href="' + esc(d.dial ? "tel:" + d.dial : tel(d.phone)) + '">Call ' + esc(d.phone) + "</a>" : "";
    var top =
      '<header class="ws-top"><strong class="ws-name">' + esc(d.name) + "</strong>" + (d.phone ? '<a href="' + esc(d.dial ? "tel:" + d.dial : tel(d.phone)) + '">' + esc(d.phone) + "</a>" : "") + "</header>" +
      '<section class="ws-hero"><div class="ws-words"><h1>' + esc(d.headline || L.headline) + "</h1>" +
      (d.areas ? "<p>Serving " + esc(d.areas) + "</p>" : "") +
      '<div class="ws-ctas"><a class="ws-btn ws-book" href="#ws-book">' + L.book + "</a>" + call + "</div></div>" +
      '<div class="ws-photo"><img src="' + esc(d.photo || base + "/assets/photos/" + L.photo) + '" alt="' + esc(L.alt) + '" width="' + L.w + '" height="' + L.h + '"></div></section>' +
      (d.services.length ? '<section class="ws-services"><h2>' + L.list + "</h2><ul>" + services(d.services) + "</ul></section>" : "") +
      '<section class="ws-when" id="ws-book"><h2>' + L.when + "</h2></section>";
    var bottom =
      '<section class="ws-info"><div><h2>Hours</h2><p>' + esc(d.hours) + "</p></div>" +
      (d.areas ? "<div><h2>Where we work</h2><p>" + esc(d.areas) + "</p></div>" : "") +
      (d.phone ? "<div><h2>Talk to us</h2><p>" + esc(d.phone) + "</p></div>" : "") + "</section>" +
      '<footer class="ws-foot"><p>' + esc(d.legal || d.name) + (d.address ? "<br>" + esc(d.address) : "") + "</p>" +
      "<details><summary>Privacy and text messages</summary><p>We use your details only to answer you, book your visit and remind you about it. We don’t sell them, and we don’t share mobile numbers or text consent with anyone for marketing. " +
      "If you agree to texts, message frequency varies and message and data rates may apply. Reply STOP to opt out or HELP for help.</p></details>" +
      (d.links ? '<p class="ws-legal"><a href="' + esc(d.links.privacy) + '">Privacy policy</a><a href="' + esc(d.links.terms) + '">Terms</a><a href="' + esc(d.links.texts) + '">Get our texts</a></p>' : "") + "</footer>";
    return { top: top, bottom: bottom };
  }
  var api = { LOOKS: LOOKS, parts: parts, esc: esc };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.MORVEX_SITES = api;
})(this);
