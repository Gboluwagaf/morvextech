/* Morvex Tech: night scenes for the Industries section, drawn in code (SVG, no images, no requests).
   Each scene is a 640x400 drawing in the house treatment: warm near-black, one amber light, bone highlights.
   Grain, vignette and amber cast are applied by CSS on .ind-art, so a real photo dropped into
   window.MORVEX_PHOTOS gets exactly the same treatment. See IMAGES.md. */
/* Real photos: fill this in and the section uses them instead of the drawings, e.g.
   window.MORVEX_PHOTOS = { contractors: "/images/contractors" };  (files: contractors-800.avif, -1200.webp ...) */
window.MORVEX_PHOTOS = window.MORVEX_PHOTOS || {};
(function () {
  "use strict";
  var A = "#ffb02e", A2 = "#ffd27a", AD = "#9a5f12", B = "#ece6d8", K0 = "#090908", K1 = "#0f0d09", K2 = "#16120b", K3 = "#201910", K4 = "#2d2212";

  function r(x, y, w, h, f, o) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '"' + (o != null ? ' opacity="' + o + '"' : "") + "/>"; }
  function p(d, f, o, s, sw) { return '<path d="' + d + '" fill="' + (f || "none") + '"' + (o != null ? ' opacity="' + o + '"' : "") + (s ? ' stroke="' + s + '" stroke-width="' + (sw || 1) + '"' : "") + "/>"; }
  function c(x, y, rr, f, o) { return '<circle cx="' + x + '" cy="' + y + '" r="' + rr + '" fill="' + f + '"' + (o != null ? ' opacity="' + o + '"' : "") + "/>"; }
  function e(x, y, rx, ry, f, o) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + f + '"' + (o != null ? ' opacity="' + o + '"' : "") + "/>"; }
  function l(x1, y1, x2, y2, s, sw, o) { return '<path d="M' + x1 + " " + y1 + "L" + x2 + " " + y2 + '" stroke="' + s + '" stroke-width="' + (sw || 1) + '"' + (o != null ? ' opacity="' + o + '"' : "") + ' fill="none"/>'; }
  function g(t, inner, extra) { return '<g transform="' + t + '"' + (extra || "") + ">" + inner + "</g>"; }
  function rnd(seed) { var s = seed * 9301 + 49297; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  function stars(i, n, ymax) { var q = rnd(i + 7), o = "", k; for (k = 0; k < n; k++) o += r((q() * 640) | 0, (q() * ymax) | 0, q() > .92 ? 2 : 1, q() > .92 ? 2 : 1, B, (0.2 + q() * 0.55).toFixed(2)); return o; }
  /* a lit window: amber pane, dark mullions, warm gradient from the bottom */
  function win(x, y, w, h, cols, rows, o) {
    var s = r(x, y, w, h, A, o == null ? 0.95 : o) + r(x, y + h * 0.55, w, h * 0.45, A2, 0.35), k;
    for (k = 1; k < cols; k++) s += r(x + (w * k) / cols - 1, y, 2, h, K1);
    for (k = 1; k < rows; k++) s += r(x, y + (h * k) / rows - 1, w, 2, K1);
    return s + '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="none" stroke="' + K0 + '" stroke-width="2"/>';
  }
  /* a crisp cone of light (not a blob) */
  function cone(x1, y1, x2a, y2a, x2b, y2b, o) { return p("M" + x1 + " " + y1 + "L" + x2a + " " + y2a + "L" + x2b + " " + y2b + "Z", "url(#cn)", o == null ? 0.5 : o); }
  function bulb(x, y, rr) { return c(x, y, (rr || 2.6) * 2.6, A, 0.14) + c(x, y, rr || 2.6, A2); }
  function lampPost(x, y0, y1, flip) {
    return r(x - 1.5, y1, 3, y0 - y1, K0) + p("M" + x + " " + y1 + "q" + (flip ? -16 : 16) + " -2 " + (flip ? -20 : 20) + " 10", "none", 1, K0, 3) + r(x + (flip ? -26 : 14), y1 + 7, 12, 5, A2) + cone(x + (flip ? -20 : 20), y1 + 12, x + (flip ? -62 : 62), y0, x + (flip ? 22 : -22), y0, 0.34);
  }
  /* claw hammer, head up: claw to the left, striking face to the right, tapered handle with grip bands */
  function hammer(tx, ty, rot, sc, fill, rim) {
    return g("translate(" + tx + " " + ty + ") rotate(" + rot + ") scale(" + sc + ")",
      '<g fill="' + fill + '" stroke="' + rim + '" stroke-width="1.3" stroke-linejoin="round">' +
      '<path d="M-5 8L-3.6 122Q0 130 3.6 122L5 8Z"/>' +
      '<path d="M-10 -8C-26 -9-42 -2-54 18C-43 9-27 5-10 6L-10 8H10L14 10H31V-14H14L10 -8Z"/>' +
      '<path d="M-10 -8H10M14 -14V10" fill="none" stroke="' + A2 + '" stroke-width=".9" opacity=".8"/>' +
      '<path d="M-3.6 70h7.2M-3.6 82h7.2M-3.6 94h7.2M-3.6 106h7.2" fill="none" stroke="' + rim + '" stroke-width=".8" opacity=".55"/></g>');
  }
  function house(x, y, w, h, roofH, wallF) { return r(x, y, w, h, wallF || K2) + p("M" + (x - 10) + " " + y + "L" + (x + w / 2) + " " + (y - roofH) + "L" + (x + w + 10) + " " + y + "Z", K1); }
  function pine(x, y, h, f) { var s = "", k; for (k = 0; k < 4; k++) s += p("M" + x + " " + (y - h + k * h * 0.2) + "L" + (x - h * (0.16 + k * 0.07)) + " " + (y - h * 0.5 + k * h * 0.2) + "H" + (x + h * (0.16 + k * 0.07)) + "Z", f || K0); return s + r(x - 1.5, y - h * 0.1, 3, h * 0.1, f || K0); }

  var S = [];

  /* 0 Contractors: a house frame under a work light, a claw hammer in the foreground */
  S[0] = function () {
    var s = "", k;
    s += p("M0 300Q60 280 120 296T260 290T400 298T520 288T640 296V400H0Z", K1);
    s += r(0, 326, 640, 74, K0);
    s += r(130, 322, 340, 8, K3);
    for (k = 0; k < 11; k++) s += r(146 + k * 31, 196, 6, 126, K3);
    s += r(138, 190, 324, 8, K3) + r(138, 236, 324, 4, K2);
    for (k = 0; k < 7; k++) s += l(300, 116, 138 + k * 54, 192, K3, 4);
    s += l(300, 116, 300, 196, K3, 5);
    s += p("M138 190L300 112L462 190", "none", 1, A, 1.2) + p("M138 190L300 112L462 190", "none", 0.3, A2, 5);
    s += l(110, 330, 168, 196, K3, 4) + l(132, 330, 190, 196, K3, 4); for (k = 0; k < 8; k++) s += l(112 + k * 3 + 1, 318 - k * 16, 134 + k * 3, 318 - k * 16, K3, 3);
    s += g("translate(520 330)", l(0, 0, -30, -2, K0, 3) + l(0, -90, -28, -4, K0, 2.5) + l(0, -90, 24, -2, K0, 2.5) + r(-6, -102, 12, 14, K0) + r(-18, -122, 36, 22, K4) + r(-16, -120, 32, 18, A2));
    s += cone(502, 208, 150, 160, 160, 330, 0.28) + cone(502, 210, 340, 200, 380, 330, 0.18);
    s += c(502, 214, 30, A, 0.12);
    s += r(560, 300, 60, 8, K3) + r(556, 308, 68, 8, K2) + r(560, 316, 60, 8, K3) + r(562, 292, 56, 8, K2);
    s += hammer(70, 252, -22, 1.55, K0, A);
    s += l(34, 330, 26, 360, K0, 4) + l(100, 330, 112, 362, K0, 4) + r(24, 326, 96, 6, K0);
    return s;
  };

  /* 1 Restaurants: a lit dining room behind glass, awning, neon sign */
  S[1] = function () {
    var s = "", k;
    s += p("M0 150L70 120H570L640 150V400H0Z", K1) + r(70, 120, 500, 220, K2);
    s += r(0, 336, 640, 64, K0) + p("M120 400L150 336H420L450 400Z", A, 0.1);
    s += win(110, 226, 280, 100, 4, 1, 0.92);
    for (k = 0; k < 4; k++) s += l(150 + k * 70, 226, 150 + k * 70, 252, K0, 1.2) + c(150 + k * 70, 254, 9, K0) + c(150 + k * 70, 254, 6, A2, 0.9);
    s += r(130, 296, 70, 4, K0) + l(146, 300, 146, 326, K0, 3) + l(184, 300, 184, 326, K0, 3);
    s += r(250, 296, 70, 4, K0) + l(266, 300, 266, 326, K0, 3) + l(304, 300, 304, 326, K0, 3);
    s += c(160, 276, 7, K0) + r(153, 283, 14, 20, K0) + c(238, 280, 6, K0) + r(232, 286, 12, 18, K0);
    s += c(340, 270, 7, K0) + r(333, 277, 14, 26, K0);
    s += win(410, 214, 64, 122, 1, 3, 0.9) + r(440, 270, 3, 12, K0);
    for (k = 0; k < 14; k++) s += p("M" + (84 + k * 36) + " 178h18l8 38h-34z", k % 2 ? K0 : A, k % 2 ? 1 : 0.9);
    s += r(76, 172, 488, 8, K0);
    s += '<text x="320" y="156" text-anchor="middle" font-family="Martian Mono,monospace" font-size="22" letter-spacing="10" fill="' + A2 + '">OPEN</text>' + r(236, 134, 168, 30, "none") + '<rect x="244" y="134" width="152" height="28" fill="none" stroke="' + A + '" stroke-width="1.2" opacity=".7"/>';
    s += lampPost(36, 336, 170, false);
    s += p("M520 336l12-52h30l12 52z", K0) + r(534, 296, 26, 18, A, 0.5);
    return s;
  };

  /* 2 Salons & Spas: bulb-ringed mirror, a chair in the foreground */
  S[2] = function () {
    var s = "", k, a, x, y;
    s += r(0, 0, 640, 330, K2) + r(0, 330, 640, 70, K0);
    for (k = 0; k < 8; k++) s += r(28 + k * 80, 0, 2, 330, K1, 0.7);
    s += e(320, 168, 96, 126, K3) + e(320, 168, 88, 118, "#2a1f0e");
    s += e(320, 168, 88, 118, "url(#cn)", 0.5);
    s += c(320, 140, 28, K0, 0.85) + p("M268 270Q268 196 320 188Q372 196 372 270Z", K0, 0.85);
    for (k = 0; k < 30; k++) { a = (k / 30) * Math.PI * 2; x = 320 + Math.cos(a) * 104; y = 168 + Math.sin(a) * 134; s += bulb(x.toFixed(1), y.toFixed(1), 3.1); }
    s += r(40, 214, 120, 6, K0) + r(40, 150, 120, 6, K0);
    for (k = 0; k < 6; k++) { s += r(48 + k * 18, 124 + (k % 2) * 6, 10, 26 - (k % 2) * 6, k % 3 ? K4 : K0) + r(48 + k * 18, 188 + (k % 3) * 4, 10, 26 - (k % 3) * 4, k % 2 ? K0 : K4); }
    s += l(60, 150, 60, 140, A, 1.2, 0.8) + l(78, 150, 78, 146, A2, 1.2, 0.7);
    s += p("M470 330Q470 280 500 260Q494 230 520 214Q514 250 540 246Q530 290 520 330Z", K0) + p("M520 330Q530 280 566 270Q560 240 590 232Q580 270 600 290Q572 306 560 330Z", K0) + r(486, 318, 120, 14, K1);
    s += g("translate(0 0)", r(262, 300, 116, 24, K0) + p("M252 300Q252 232 320 224Q388 232 388 300Z", K0) + r(316, 324, 8, 44, K0) + p("M276 372H364L352 384H288Z", K0) + r(252, 290, 14, 24, K0) + r(374, 290, 14, 24, K0));
    s += p("M252 300Q252 232 320 224", "none", 1, A, 1.2) + p("M388 300Q388 232 320 224", "none", 0.5, A2, 1);
    return s;
  };

  /* 3 Dental: treatment chair, the overhead lamp, a tooth on the wall */
  S[3] = function () {
    var s = "", k;
    s += r(0, 0, 640, 400, K2) + r(0, 318, 640, 82, K0) + r(0, 312, 640, 6, K3);
    s += r(40, 56, 150, 150, K1) + r(46, 62, 138, 138, "#2a1d0b");
    for (k = 0; k < 9; k++) s += r(46, 62 + k * 15.5, 138, 6, K0, 0.75);
    s += p("M300 150q-30-30 -6-52q26 6 36-8q10 14 36 8q24 22-6 52q-10 40-18 70q-8-24-12-40q-4 24-12 40q-8-30-18-70z", "none", 1, A, 2.2);
    s += p("M300 150q-30-30 -6-52q26 6 36-8q10 14 36 8q24 22-6 52", "none", 0.25, A, 8);
    s += g("translate(120 0)", p("M380 -10V54Q380 78 330 92", "none", 1, K0, 7) + e(318, 98, 36, 14, K0) + e(318, 98, 30, 9, A2) + l(380, 20, 408, 20, K0, 4) + cone(300, 104, 150, 300, 330, 316, 0.46));
    s += p("M110 300Q110 262 160 262H272Q304 262 320 286L410 316H110Z", K0) + p("M120 262Q170 200 250 214L264 262Z", K0) + r(134, 316, 18, 6, K0) + r(300, 296, 14, 20, K0);
    s += p("M110 300Q110 262 160 262H272Q304 262 320 286", "none", 1, A, 1.1) + p("M120 262Q170 200 250 214", "none", 0.7, A2, 1);
    s += e(356, 332, 54, 10, K1) + r(352, 232, 8, 100, K0);
    s += r(500, 250, 110, 8, K0) + r(504, 258, 4, 62, K0) + r(602, 258, 4, 62, K0);
    for (k = 0; k < 5; k++) s += l(516 + k * 16, 250, 516 + k * 16 + (k % 2 ? 4 : -2), 224 - (k % 3) * 6, A2, 1.8, 0.85);
    s += r(520, 140, 80, 56, K0) + r(524, 144, 72, 48, "#2e220f");
    s += p("M534 176Q538 150 548 152Q560 150 566 168Q574 156 584 164Q580 184 572 186Q566 174 560 186H548Q544 176 534 176Z", "none", 0.9, A, 1.2);
    return s;
  };

  /* 4 Law firms: columned facade, lit windows, lamps on the steps */
  S[4] = function () {
    var s = "", k;
    s += p("M0 330Q160 318 320 326T640 322V400H0Z", K1) + r(0, 336, 640, 64, K0);
    s += p("M120 120L320 56L520 120Z", K2) + r(116, 120, 408, 12, K3) + c(320, 100, 14, "none") + '<circle cx="320" cy="100" r="14" fill="none" stroke="' + A + '" stroke-width="1.4"/>' + l(320, 90, 320, 112, A, 1.2) + l(308, 96, 332, 96, A, 1.2) + l(308, 96, 305, 106, A, 1, 0.8) + l(332, 96, 335, 106, A, 1, 0.8);
    s += r(120, 132, 400, 190, K2) + win(168, 168, 56, 100, 2, 4, 0.85) + win(416, 168, 56, 100, 2, 4, 0.85) + win(284, 214, 72, 108, 2, 3, 0.95);
    for (k = 0; k < 6; k++) { s += r(132 + k * 74, 132, 22, 190, K0) + r(126 + k * 74, 128, 34, 8, K0) + r(126 + k * 74, 318, 34, 8, K0); s += r(137 + k * 74, 140, 2, 176, A, 0.28) + r(143 + k * 74, 140, 1, 176, K3); }
    for (k = 0; k < 5; k++) s += r(100 - k * 8, 326 + k * 8, 440 + k * 16, 8, k % 2 ? K1 : K2);
    s += lampPost(80, 340, 190, false) + lampPost(560, 340, 190, true);
    s += p("M240 396L280 326H360L400 396Z", A, 0.08);
    return s;
  };

  /* 5 Moving companies: box truck, open back lit from inside, stacked boxes */
  S[5] = function () {
    var s = "", k;
    s += r(0, 316, 640, 84, K0) + p("M0 316H640", "none", 0.5, B, 1);
    for (k = 0; k < 9; k++) s += r(20 + k * 76, 372, 40, 3, K3);
    s += r(150, 130, 270, 168, K2) + r(150, 130, 270, 4, K4) + r(150, 290, 270, 12, K1);
    s += p("M420 170H476Q492 170 502 190L526 232V298H420Z", K2) + p("M432 182H474Q484 182 490 194L504 224H432Z", "#2a1d0b");
    s += p("M432 182H474Q484 182 490 194L504 224H432Z", "url(#cn)", 0.4);
    s += r(150, 214, 270, 6, A, 0.85) + r(150, 226, 270, 2, A, 0.4);
    s += p("M150 130L84 150V292H150Z", K1) + p("M150 134L96 152V290L150 290Z", A, 0.9) + p("M150 134L96 152V290L150 290Z", "url(#cn)", 0.5);
    s += r(104, 232, 38, 58, K0) + r(112, 190, 30, 42, K0) + r(124, 258, 24, 32, K1) + r(104, 262, 4, 28, A, 0.6);
    s += cone(96, 290, 20, 330, 150, 336, 0.3);
    s += p("M84 298L38 336H110L150 298Z", K1) + l(84, 298, 38, 336, A, 1, 0.5);
    for (k = 0; k < 2; k++) s += c(214 + k * 62, 304, 20, K0) + c(214 + k * 62, 304, 8, K3) + c(214 + k * 62 + 0, 304, 20, "none") + '<circle cx="' + (214 + k * 62) + '" cy="304" r="20" fill="none" stroke="' + K3 + '" stroke-width="2"/>';
    s += c(472, 304, 20, K0) + c(472, 304, 8, K3);
    s += r(2, 276, 62, 58, K3) + r(2, 276, 62, 6, A, 0.5) + l(33, 276, 33, 334, K0, 3) + r(10, 334, 48, 0.1, K0);
    s += r(10, 300, 48, 34, K2) + r(10, 300, 48, 4, A, 0.35) + r(6, 246, 44, 30, K2) + l(28, 246, 28, 276, K0, 2.4) + r(6, 246, 44, 3, A2, 0.5);
    s += l(558, 120, 558, 336, K0, 4) + p("M558 120q16-4 22 8", "none", 1, K0, 5) + r(566, 124, 16, 6, A2) + cone(574, 130, 520, 336, 628, 336, 0.3);
    return s;
  };

  /* 6 Veterinary: clinic window with a dog and a cat, paw sign */
  S[6] = function () {
    var s = "", k;
    s += r(0, 330, 640, 70, K0) + r(60, 110, 520, 224, K2) + r(52, 104, 536, 10, K0);
    s += win(110, 190, 250, 120, 3, 1, 0.9) + r(110, 296, 250, 14, K0);
    s += p("M158 296V252Q158 230 172 226L182 214L190 226L204 226Q220 236 218 262L224 296Z", K0) + c(178, 236, 1.5, A2);
    s += p("M178 210l-5-14 10 6 6-6 -1 14", K0);
    s += e(300, 288, 24, 11, K0) + e(300, 292, 22, 18, K0) + c(300, 262, 12, K0) + p("M290 254l-2-14 9 7 6 -1 7-6 -1 14z", K0) + p("M316 292q22 -2 20 -22", "none", 1, K0, 4);
    s += win(410, 200, 80, 134, 1, 3, 0.8) + r(450, 262, 3, 14, K0);
    s += c(444, 128, 56, K0) + c(444, 128, 50, "none") + '<circle cx="444" cy="128" r="48" fill="none" stroke="' + A + '" stroke-width="1.8"/><circle cx="444" cy="128" r="43" fill="none" stroke="' + A + '" stroke-width=".8" opacity=".5"/>';
    s += e(444, 140, 15, 12, A) + e(418, 120, 6.5, 9, A) + e(433, 102, 6.5, 9, A) + e(455, 102, 6.5, 9, A) + e(470, 120, 6.5, 9, A);
    s += p("M20 334Q30 306 54 306Q72 300 80 334Z", K0) + p("M560 334Q570 300 596 304Q620 296 628 334Z", K0);
    s += cone(120, 312, 80, 396, 300, 396, 0.18);
    s += lampPost(612, 334, 180, true);
    return s;
  };

  /* 7 Med spas: an arched treatment room lit by candles and orb lights */
  S[7] = function () {
    var s = "", k;
    s += r(0, 0, 640, 400, K2) + r(0, 330, 640, 70, K0);
    s += p("M150 330V150Q150 40 320 40Q490 40 490 150V330Z", K0) + p("M162 330V152Q162 52 320 52Q478 52 478 152V330Z", "#2c200e");
    s += p("M162 330V152Q162 52 320 52Q478 52 478 152V330Z", "url(#cn)", 0.55);
    for (k = 0; k < 5; k++) s += l(190 + k * 65, 60, 190 + k * 65, 330, K0, 2, 0.5);
    for (k = 0; k < 3; k++) s += l(250 + k * 70, 52, 250 + k * 70, 100 + k * 6, K0, 1.2) + c(250 + k * 70, 104 + k * 6, 14, A2, 0.95) + c(250 + k * 70, 104 + k * 6, 30, A, 0.12);
    s += r(196, 270, 248, 22, K0) + r(210, 292, 8, 38, K0) + r(422, 292, 8, 38, K0) + r(204, 256, 232, 16, K1) + r(204, 256, 90, 16, B, 0.28);
    s += e(530, 326, 26, 5, K0) + e(530, 318, 20, 5, K1) + e(530, 311, 14, 4, K0);
    for (k = 0; k < 3; k++) { s += r(88 + k * 14, 300, 8, 28, K3) + p("M" + (92 + k * 14) + " 292q-5 7 0 12q5-5 0-12z", A2) + c(92 + k * 14, 296, 12, A, 0.12); }
    s += p("M0 400V220Q30 210 40 150Q44 214 76 212Q60 250 90 262Q70 290 96 330V400Z", K0) + p("M20 330Q0 250 40 150", "none", 0.8, A, 1.2);
    s += p("M640 400V230Q600 220 586 160Q580 226 546 224Q566 262 530 276Q556 300 530 340V400Z", K0);
    s += p("M560 400Q580 300 640 260", "none", 0.5, A, 1);
    return s;
  };

  /* 8 Real estate: a house at dusk, lit windows, a for-sale sign in the yard */
  S[8] = function () {
    var s = "", k;
    s += r(0, 316, 640, 84, K0) + p("M0 316H640", "none", 0.4, B, 1);
    s += pine(36, 330, 220) + pine(88, 332, 150) + pine(606, 330, 230) + pine(556, 334, 130);
    s += house(180, 190, 280, 140, 84, K2) + r(392, 120, 18, 40, K1);
    s += p("M170 190L320 106L470 190", "none", 0.6, A, 1.4);
    s += win(204, 214, 54, 50, 2, 2, 0.9) + win(382, 214, 54, 50, 2, 2, 0.9) + win(204, 282, 54, 46, 2, 2, 0.75) + win(382, 282, 54, 46, 2, 2, 0.75) + win(296, 150, 48, 38, 2, 2, 0.8);
    s += r(290, 262, 60, 68, K0) + win(298, 270, 20, 52, 1, 3, 0.9) + r(326, 268, 18, 60, K1) + c(358, 290, 3, A2) + c(358, 290, 9, A, 0.2);
    s += r(278, 252, 84, 8, K0) + r(280, 260, 4, 70, K0) + r(356, 260, 4, 70, K0);
    s += p("M300 330H340L400 400H240Z", A, 0.16);
    s += r(520, 296, 3, 40, K0) + r(494, 292, 3, 44, K0);
    s += r(100, 290, 5, 60, K0) + r(60, 270, 86, 40, K0) + '<rect x="64" y="274" width="78" height="32" fill="none" stroke="' + A + '" stroke-width="1.4"/>' + '<text x="103" y="295" text-anchor="middle" font-family="Martian Mono,monospace" font-size="10" letter-spacing="2" fill="' + A2 + '">FOR SALE</text>';
    s += r(60, 310, 86, 3, K0) + cone(103, 268, 40, 360, 170, 360, 0.15);
    return s;
  };

  /* 9 Event venues: string lights over round tables, an arch behind */
  S[9] = function () {
    var s = "", k, j, x, y;
    s += r(0, 0, 640, 400, K2) + r(0, 300, 640, 100, K0) + r(0, 296, 640, 4, K3);
    s += p("M220 296V140Q220 70 320 70Q420 70 420 140V296Z", K0) + p("M232 296V142Q232 82 320 82Q408 82 408 142V296Z", "#2a1d0b");
    for (k = 0; k < 7; k++) s += l(248 + k * 24, 296, 248 + k * 24, 86 + Math.abs(k - 3) * 6, K0, 1.5, 0.6);
    for (j = 0; j < 4; j++) { var yy = 38 + j * 34, sag = 20 + j * 4; s += p("M-10 " + (yy - 10) + "Q320 " + (yy + sag * 2 - 10) + " 650 " + (yy - 10), "none", 0.55, K0, 1.2); for (k = 0; k <= 30; k++) { x = -10 + k * 22; var t = (x + 10) / 660; y = (yy - 10) * (1 - t) * (1 - t) + 2 * (yy + sag * 2 - 10) * t * (1 - t) + (yy - 10) * t * t; s += bulb(x.toFixed(1), (y + 5).toFixed(1), 2.4); } }
    for (k = 0; k < 4; k++) { var tx = 90 + k * 150; s += e(tx, 340 + (k % 2) * 10, 52, 12, K1) + e(tx, 334 + (k % 2) * 10, 46, 9, K3) + r(tx - 2, 340 + (k % 2) * 10, 4, 28, K0) + e(tx, 330 + (k % 2) * 10, 46, 8, B, 0.14) + c(tx, 322 + (k % 2) * 10, 5, A2) + c(tx - 66, 336 + (k % 2) * 10, 11, K0) + c(tx + 66, 336 + (k % 2) * 10, 11, K0); }
    s += cone(320, 70, 120, 400, 520, 400, 0.12);
    return s;
  };

  /* 10 Tour & activity operators: ridgelines, tent, campfire, a trail */
  S[10] = function () {
    var s = "", k, q = rnd(31);
    s += p("M-40 180L120 70L200 130L300 20L420 140L520 90L700 200V400H-40Z", "#1b1409");
    s += p("M-40 230L90 150L190 200L330 96L450 210L560 150L700 240V400H-40Z", "#120e08");
    s += p("M300 20L282 56L300 48L314 70L330 52Z", B, 0.2);
    s += p("M-40 300L60 240L160 280L280 220L400 290L520 236L700 300V400H-40Z", K0);
    for (k = 0; k < 18; k++) s += pine(20 + k * 38 + ((k * 13) % 17), 336 + (k % 3) * 8, 70 + ((k * 23) % 40));
    s += r(0, 342, 640, 58, K0);
    s += p("M430 400Q380 360 330 346Q290 336 250 324", "none", 0.28, A, 14) + p("M430 400Q380 360 330 346Q290 336 250 324", "none", 0.5, A2, 2);
    s += p("M240 322L300 322L270 252Z", K1) + p("M270 252L246 322H294Z", K0) + p("M270 274L258 322H282Z", A, 0.95) + p("M270 274L258 322H282Z", "url(#cn)", 0.5) + l(270, 252, 270, 246, K0, 2);
    s += cone(270, 316, 120, 360, 420, 360, 0.15);
    s += l(116, 346, 156, 330, K0, 5) + l(116, 330, 156, 346, K0, 5) + p("M126 340Q132 316 140 318Q150 306 146 340Z", A) + p("M132 340Q138 322 140 326Q146 318 142 340Z", A2) + c(136, 330, 36, A, 0.12);
    s += r(194, 322, 8, 16, K0) + r(196, 318, 4, 4, A2) + c(198, 320, 12, A, 0.2);
    return s + stars(10, 0, 0);
  };

  /* 11 Rental companies: the lot under one light, a car, a van, a key */
  S[11] = function () {
    var s = "";
    s += r(0, 308, 640, 92, K0) + p("M0 308H640", "none", 0.45, B, 1);
    s += r(0, 266, 640, 42, K1) + r(20, 250, 150, 58, K2) + win(34, 270, 56, 30, 2, 1, 0.8) + win(100, 270, 56, 30, 2, 1, 0.8) + r(18, 244, 154, 8, K0);
    s += lampPost(250, 322, 120, false);
    s += p("M270 320L275 290Q282 268 306 262L336 246Q352 240 380 240H430Q454 244 470 268L488 286Q498 292 498 306V320Z", K0) + p("M316 262Q342 248 372 248V280H304Z", "#2a1d0b") + p("M386 248H428Q444 252 456 276V280H386Z", "#2a1d0b") + c(322, 320, 18, K0) + c(322, 320, 7, K3) + c(448, 320, 18, K0) + c(448, 320, 7, K3);
    s += p("M275 290Q282 268 306 262L336 246Q352 240 380 240H430Q454 244 470 268", "none", 0.9, A, 1.1);
    s += r(510, 236, 124, 78, K0) + r(520, 228, 100, 10, K1) + r(536, 252, 70, 26, "#2a1d0b") + r(524, 248, 4, 66, K0) + c(540, 316, 17, K0) + c(540, 316, 6, K3) + c(604, 316, 17, K0) + c(604, 316, 6, K3);
    s += p("M510 236L634 236", "none", 0.8, A, 1.1);
    s += g("translate(490 18) rotate(18)", l(0, -20, 0, 70, K0, 2, 0) + '<circle cx="0" cy="108" r="30" fill="' + K0 + '" stroke="' + A + '" stroke-width="2.4"/><circle cx="0" cy="108" r="12" fill="' + K2 + '"/><path d="M0 138V252M0 190h26M0 218h18M0 244h22" stroke="' + K0 + '" stroke-width="12" stroke-linecap="butt"/><path d="M0 138V252M0 190h26M0 218h18M0 244h22" stroke="' + A + '" stroke-width="1.6" fill="none" opacity=".9"/>');
    return s;
  };

  window.MORVEX_SCENES = {
    count: S.length,
    draw: function (i) { return S[i](); },
    stars: function (i) { return stars(i, 54, 190); },
    /* shared gradients: sky (sk) and the amber light cone (cn). Injected once per page. */
    defs: function () {
      return '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' +
        '<linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050504"/><stop offset=".55" stop-color="#14100a"/><stop offset="1" stop-color="#3a260a"/></linearGradient>' +
        '<linearGradient id="cn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb02e" stop-opacity=".95"/><stop offset="1" stop-color="#ffb02e" stop-opacity="0"/></linearGradient></defs></svg>';
    }
  };
})();
