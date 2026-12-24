# Morvex Tech: "Ground Station" redesign

## Concept
Every missed call is a signal lost in space. Morvex is the ground station that catches it.
The site reads as mission control for a local business: cinematic, precise, a little strange.
Motion exists only to tell that story (a signal arrives, is missed, is caught, becomes a conversation, becomes a booking).

## Do not change (carried over exactly)
- Form fields, validation, webhook URL and payload, SMS consent wording, every notice beside a phone number.
- Demo numbers: (470) 229-0449 (text-back), (470) 470-4659 (AI voice receptionist).
- Prices, trial and plan terms, claims. "Sample data" / "Example" labels.
- Wording of `privacy.html` / `terms.html` (restyled only). SEO tags and structured data (only `og-image.png` is replaced).
- No invented clients, testimonials, logos, results. The voice AI is never said to complete bookings.

## Color
| Token | Value | Use |
|---|---|---|
| `--void` | `#0a0a09` | page background (near-black, slightly warm) |
| `--void-2` | `#11110f` | planet disc, inset panels |
| `--void-3` | `#181815` | inputs, raised surfaces |
| `--bone` | `#ece6d8` | text, thin lines, particles |
| `--bone-dim` | `#a8a293` | secondary text (7.4:1 on void) |
| `--line` / `--line-strong` | bone at 16% / 34% | hairlines, ticks |
| `--amber` | `#ffb02e` | the one accent: signal, links, primary button, "caught" |
| `--amber-ink` | `#140d00` | text on amber (11:1) |
| `--red` | `#ff4d3a` | ONLY "missed" |
| `--green` | `#39d98a` | ONLY "booked" |

Rules: no gradients, no blur, no glow, no glass. Surfaces are flat, separated by hairlines. Amber is never used for decoration that is not signal, link or primary action.

## Type
- Display: **Big Shoulders Display** 800/900, uppercase, line-height .86 to .92. Headlines only.
- Body: **Instrument Sans** 400/500/600/700, 17px base, 1.55 line-height.
- Data: **Martian Mono** 400/500, only real data: times, phone numbers, counts, prices-as-data, the sample timestamps.

Scale (fluid, `clamp`):
| Step | Desktop | 390px |
|---|---|---|
| Hero h1 | 8vw (max 8.4rem) | 17vw (about 66px) |
| Section h2 | 6vw (max 6.2rem) | 13vw |
| Giant numeral (demo numbers) | 9vw | 11.5vw |
| h3 | 1.9rem | 1.6rem |
| Body | 1.0625rem | 1.0625rem |
| Small / notice | .875rem | .875rem |
| Data | .8125rem to 1.25rem | same |

## Grid
- 12 columns, max width 1440, outer margin `clamp(20px, 4vw, 56px)`, gutter 24px (16px on phones).
- Sections deliberately differ in shape: hero is a full-bleed scene with copy on cols 1 to 7 and the message log on cols 9 to 12; demos are a split screen at unequal widths (7 / 5); cost is a console (asymmetric 5 / 7); how-it-works is one pinned stage; pricing is two unequal columns, calm.
- Left-aligned, ragged. No centered stacks, no rows of identical cards. Hairlines (1px, `--line`) and tick marks carry structure.
- Radius: 0 to 2px everywhere. No pills.

## Motion rules
1. Every animation shows a state change in the call story. If it does not explain or guide the eye, it is removed.
2. No scroll fade-ups. Content is present and readable on load. Reveals are masks (clip-path wipes) tied to the signal line crossing them, never opacity fades.
3. Eases: `power2.out` for arrivals, `power3.inOut` for the catch, linear for the signal line. Durations .15 to 1.2s except the 8s hero sequence.
4. Never trap scroll: pinned scenes are driven by normal scroll with `scrub`, never `preventDefault`; max pin length 300vh; none on phones (stacked scenes instead).
5. `prefers-reduced-motion`: no WebGL, no pins, no parallax; hero shows a designed still and the finished conversation; all content static.
6. Pause everything offscreen (IntersectionObserver) and when the tab is hidden. Phones render a lighter scene (about 14% of the particles, DPR capped at 1.5, 30fps idle).
7. Colour semantics in motion: bone = a caller, red = missed, amber = caught by Morvex, green = booked.

## Hero (built in phase 2)
Scene (Three.js, hero only): a planet limb curving across the lower part of the frame; above it a particle field shaped like a sound wave (equalizer columns following the arc, tallest at the ground station, with fainter reflections below the limb); a dial of tick marks on the limb; a small ground station (mast and dish) at the apex; a sparse starfield.
Sequence (about 8s, then calm idle), driven by one GSAP timeline whose time is set from our own clock (so it can pause, replay and seek):
| t | State |
|---|---|
| 0.1 to 1.2s | a streak of light arrives from the top right (bone) |
| 0.9 to 2.6s | it pulses three times as the phone rings (thin expanding rings) |
| 2.7 to 3.8s | nobody answers: it turns red and drifts away, slowing |
| 3.8 to 4.7s | the station reaches out with an amber line; the signal snaps to amber and is pulled in |
| 4.7 to 5.2s | the signal lands on the corner of a message card; the card unfolds from that point |
| 5.2 to 7.4s | the example conversation plays line by line |
| 7.4s | the signal and the last line turn green: booked |
| after | idle: slow wave, steady green marker. "Miss a call" replays |
The wave spikes when the signal is caught. Pointer: nearby particles push away slightly and the field shifts a few pixels (desktop only).
Fallbacks: headline, copy and buttons are plain HTML/CSS and render before any script. A pre-rendered still (`assets/hero-still-*.webp`, identical to the sequence's frame 0) shows until WebGL is ready, and permanently for reduced motion or no WebGL (with the finished conversation visible). Three.js is vendored (`vendor/`) and loaded only after first paint.
Debug: `/?freeze=5.4` renders the hero frozen at that second.

## Section plan (final order)
| # | Section | Shape and pace | Signal line | Phase |
|---|---|---|---|---|
| 0 | Header | thin bar, wordmark with ground-station mark, hairline | starts here | 2 |
| 1 | Hero | full-bleed scene, oversized 4-line headline left, message log right, data readouts along the bottom | the signal | 2 |
| 2 | Text it or talk to it | full-screen split 7/5, both numbers huge in mono, each with its own notice directly beside it, one labelled "Text-back", the other "AI voice receptionist" | line splits into two paths | 3 |
| 3 | Missed-call cost | control panel: three sliders and big readouts; as the loss rises, more red points drift off a small field | line enters the panel | 3 |
| 4 | How it works | one pinned scene (desktop) where one call moves through missed, texted, booked, reviewed; stacked scenes on phones. Replaces the old step demo | line is the call | 3 |
| 5 | Dashboard | the signal lands as a new lead card and moves across the pipeline columns (sample data, labelled) | line ends in a card | 3 |
| 6 | Industries | huge list type; hover or tap swaps photo and sample message | line crosses photo with a masked reveal | 3 + 4 |
| 7 | Built your way | calm, two-column text, no motion | line passes through | 3 |
| 8 | Process | numbered vertical line, minimal | none | 3 |
| 9 | Pricing | two plans as unequal columns separated by a hairline, prices in mono | none | 3 |
| 10 | FAQ | plain accordion | none | 3 |
| 11 | Book a call | the existing form, restyled only | line terminates | 3 |
| 12 | Footer | hairline, legal links | none | 3 |
Copy: repeated phrases ("your own dashboard", "in one place") are cut to a single clear mention per page, claims unchanged.

## Images (phase 4)
Every image: dark, high contrast, slight amber tint, fine grain (one shared CSS/SVG treatment so they look like one set), AVIF + WebP in several widths, lazy-loaded below the hero, accurate alt text, never presented as a real client.

## Budgets
Mobile Lighthouse: performance 85+, accessibility 95+. Main content visible under 2.5s. Zero layout shift (reserved sizes for hero scene, images, fonts with fallbacks). Zero console errors.

## Open questions (copy stays as-is until answered)
1. Does Starter include a calendar? The site says every plan includes "pipeline, inbox and calendar", but Starter's list shows no calendar.
2. Which plans include AI text conversations? Neither plan lists them, while the hero and demo imply them.
3. Can a customer cancel during the 7-day free trial with no further charge, and is Growth's setup fee refundable?


---

# As built (hero pass 2, scroll story, images, performance)

## Hero (final)
- Planet: custom GLSL disc, lit amber rim, thin atmosphere, ridged terrain on the lit side, faint city lights on the dark side (desktop only).
- Wave: one continuous ribbon of points (desktop 36 x 1400, phones 14 x 520). It surges on each ring, collapses on the miss, surges again on the catch.
- Signal: diamond head with white core, particle trail, breakup into red fragments on the miss, beam and shockwave on the catch.
- Label follows the signal ("Incoming call - 2:14 PM", "No answer", "Caught"). It is placed along the line station -> signal, pushed outward by the reticle size, clamped to the scene, and kept clear of the stage ladder and, on desktop, the intro text box.
- Desktop (above 1000px): the station sits to the right of the intro text and the signal path is computed from the text's measured right edge, so labels, particles and wave never cross the headline, buttons or pricing note.
- Phones: scene is 840-900px tall; the horizon sits at ~33%; a dashed "standby" frame holds the card slot until the conversation opens (no empty dark planet, no layout shift).
- Three.js loads on phones only after the first scroll/touch/key or when half the scene is visible. A visitor who never moves just sees the still.
- Frame-rate guard: below 45 fps for two 1.5 s windows (one window below 24 fps) it drops a tier (fewer layers, lower pixel ratio) twice, then switches to the still version.

## Page flow (in order)
1. Header, hero.
2. **Text it or talk to it**: both numbers at display size, each notice beside its number, a sound-wave divider that grows as you scroll.
3. **The cost**: a control panel; one red signal per missed call drifts off the panel.
4. **How it works**: one pinned scene on desktop (1.9 screens of scroll, finite, releases normally), three stacked scenes everywhere else.
5. **Dashboard**: numbers at display size, hairline pipeline; the signal falls into the first lead card as the board enters view.
6. **Industries**: giant type; the scene and the sample text swap as you scroll or click. On phones the picture panel is sticky at the top.
7. **Built your way** and **process**: calm, hairline columns and a ticked timeline.
8. Pricing, FAQ, form: calm, no motion.

## Signal line
A fixed 1px amber line at the left edge with 24px ticks; its diamond travels with scroll progress. Hidden detail on phones (thinner, no ticks).

## Creative-director critique (what was generic, what replaced it)
1. Two identical rounded demo panels with a pill badge -> one full-screen section, numbers as the design, notices beside them.
2. A rounded phone mockup with play/restart for "how it works" -> one pinned scene with a travelling signal and three plain message frames.
3. Rows of identical rounded stat and job cards -> display numerals with hairlines, a flat pipeline board, one card that actually lands.
4. A pill-chip list of twelve industries -> giant swapping type with a drawn scene and a sample message for each.
5. Icon-and-card trios (built your way, process) and eyebrow labels above every heading -> hairline columns, a ticked timeline, eyebrows deleted.
Removed animation that did not help: fade-up on scroll everywhere, the demo auto-player, the step-by-step restart controls.

## Images
No `/images` folder existed, so every scene is drawn in code (SVG, grain filter, amber horizon). `IMAGES.md` has the shot list, prompts and delivery rules; `tools/make-images.py` applies the house treatment and writes AVIF + WebP at four sizes. `og-image.png` is replaced.

## Answers to the three Phase 1 questions (now on the site)
Calendar is Growth only. AI text conversations are Growth only; on Starter the text-back goes out and the owner replies. The original trial and setup-fee answer is replaced by the current offer below.

## Current offer (owner decision, Dec 23, 2026)
This replaces any older price or voice wording elsewhere in this file.
- Starter: $99/month, 300 texts. No AI texting, no AI voice, no self-booking calendar.
- Growth: $199/month, 1,000 texts, AI texting, self-booking calendar and 200 AI voice minutes a month.
- Both: no setup fee, no minimum term, 7-day free trial that starts once the system is live, cancel anytime effective at the end of the paid period.
- Extra texts are billed at cost. Extra voice minutes are priced by usage, with the rate stated before the client pays.
- AI voice may be described as booking appointments on the call and as texting a booking link: the owner reports testing both on the live line on Dec 23, 2026.
- Dental and med spa are not targeted for now (HIPAA).

## Review round 2 (v4) and round 3 (v5)

### The overlap bug (Part 1 of v5)
Symptom: at `/#command` the pinned "How it works" scene drew over "Every lead, one board".
Causes, found by measuring before changing anything:
1. **Stale trigger positions.** ScrollTrigger measured the pin's start and end once, before the web fonts swapped in. The fallback font is taller, so everything above the pin got about 1,150px shorter afterwards, and the trigger stayed 1,150px late. The scene was "active" in the wrong place. Fixed by measuring again after fonts load, after `load`, on resize and whenever the page height changes, plus a self-heal that compares the trigger with where the section really is once scrolling stops.
2. **`html{scroll-behavior:smooth}`.** ScrollTrigger jumps to 0 while it measures; with smooth scrolling that jump is animated, so any refresh done while scrolled was wrong by the scroll offset. Now `scroll-behavior:auto`.
3. **A fixed-height stage.** Step text was absolutely positioned inside a fixed-height box, so a tall step spilled up over the heading. The three steps now share one grid cell, so the stage is as tall as the tallest step.
4. **No fallback for short windows.** The pinned scene needs the stage plus a 200px band for the scene. If that does not fit the window, the stacked layout is used (this happens at 1280x720 and 1366x768).
5. The scene's "Booked" label was drawn in a band that overlapped the message bubbles. The thread now reserves a fifth row for it.

`tests/overlap.js` fails if any two sections, or any two text blocks (page text, the scene's labels and bubbles) inside "How it works", overlap. It scrolls slowly and fast, uses every menu link from the top and the bottom, loads straight onto four sections, reloads halfway through the pinned scene and resizes inside it.

### Night to day (Part 2 of v5)
Hero, live demo and the cost stay near-black. "How it works" is the sunrise: the sky is a CSS gradient on the pin, driven by scroll (night to .30, first light to .50, amber sunrise at .50, off-white `#F4EFE4` by .62 when the job is booked, daylight for the review). Text never sits on the changing sky: every block sits on a solid plate that flips between near-black and off-white at the sunrise, and the scene's labels carry their own plates. From the dashboard down the page is off-white with near-black text; the footer returns to near-black.
- Amber is never text on light. `--amber` becomes near-black in light scopes; `--af` (always amber) is for fills, lines and markers. Red `#a82417`, green `#0b6b3d` on light.
- The header and the signal line switch with the background under them. Focus rings are amber on dark and near-black on light.
- Industry pictures stay night, framed on the light page with a hard amber offset.
- Phones, reduced motion and windows too short for the pin get a plain colour change at the section edge (with a 4px amber line), no scroll effect.
- `tests/contrast.js` computes WCAG contrast for every visible piece of text (and the scene's drawn labels) at 13 points through the transition.

### Final polish (v6)
- **Pricing menu link shifting ~150px:** the dashboard card hops New Lead → Contacted → Booked, so a column ends one card taller and the dashboard grew after the jump landed. `story.js` now reserves the tallest possible board height up front (and re-measures on resize and font load). `tests/menu.js` re-checks every menu link 4s after the click at 390x844, 1280x720, 1366x768, 1440x900, 1840x910 and 1920x1080.
- **Ghost "Missed call" label:** the scene canvas was never cleared between frames, so old drawings showed through. It is cleared every frame now.
- **Sunrise plates:** text plates take a tint of the sky (dark tint before the sunrise, light tint after) with a feathered edge, instead of flat black. Contrast is still checked by `tests/contrast.js`.
- **Consent checkbox:** custom box, white with a dark border when empty, dark with a white tick when ticked. Still unticked by default.
- **Highlights** on headings are `width:fit-content`, so they end with the words.

## Performance pass (hero-performance)
Measured first, then changed what the measurements pointed at. The only GPU available while working was software rendering (SwiftShader), so the numbers are relative, not Intel Iris Xe numbers.
- **Planet:** the terrain and city-light layout never move, so they are drawn once into a texture sized to the visible part of the disc (at load and on resize); the per-frame shader only lights it. Removes about 16 noise lookups per pixel per frame.
- **Hero renderer:** antialiasing off (the planet's edge is shader-smoothed, points and lines are thin), pixel ratio capped at 1.25, wave 24,000 points instead of 50,400 with slightly larger points so it reads the same, `powerPreference: "high-performance"`.
- **No stalls on resize or quality step:** the planet and wave materials are kept between rebuilds (they were recompiled every time); shaders compile in parallel (`compileAsync`) before the first frame where the browser supports it.
- **How it works while scrolling:** `--hp` and the sky tint were custom properties set on the whole section every frame (style recalculation of the subtree) and the text plates had large blurred shadows. The progress bar is now two transforms, the plate colour changes in 2.5% steps (only when it changes), and the feathered edge is a static mask instead of a blurred shadow, so a colour change repaints flat fills only. The scene canvas pixel ratio is capped at 1.25. Header theme and signal line skip work when nothing changed.
- **Frame-rate guard:** ignores the first 2s after (re)starting, any time the tab is hidden or unfocused and frames after a gap over 250ms; steps down (pixel ratio 1 and half the wave, then 0.85 and a quarter) before the still.
- **`?fps=1`** shows a live frame-rate counter (fps, slowest frame, hero step). Off by default. `window.__heroCfg` and `window.__heroBench(n)` are test hooks used by the profiling scripts.

### AI voice answering (first built as an optional add-on; now included with Growth, see Current offer)
A daylight section (`#voice-addon`) sits directly after the pinned "How it works" scene and before the dashboard, outside the pin. It carries the "Call ours" button (tel link), the existing voice-demo notice copied word for word, and an example transcript with a small CSS-animated wave (one transformed group, no script). Step 1 of the scene now reads "It texts back every call you miss".

## Scrolling pass (asset-versioning branch)

**The pinned scene is gone, at every screen size.** "How it works" used to pin for about 2.4 screens and play a canvas scene
while the colours changed from night to day. Visitors felt the page freeze, then the colours flipped. Everything that held
the page is deleted: `.how-pin`, `#howScene`, the ScrollTrigger pin and scrub, `refreshNow/refreshSoon/heal/settle`,
`__howState/__howLabels`, the phone swipe carousel, and the `ScrollTrigger.min.js` script itself. Nothing on the page now
depends on scroll position except three things that are allowed to: the menu bar and signal line (fixed), and the industry
picture (sticky, beside its list).

- **Three steps, one after another.** Each `.how-step` is a normal two-column row (text on one side, example message on the
  other, alternating sides from 901px up; stacked on phones). One IntersectionObserver adds `.in` the first time a step is
  20% on screen, which plays one short fade and rise (`.reveal-ready .how-step:not(.in)`). If JS or the observer is missing, or
  reduced motion is on, nothing is hidden.
- **Dark to light, once.** "How it works" is `data-theme="dark"`. After step 3 comes the sunrise band (`.sunrise`, a static
  full-width SVG: dark sky to amber horizon to the cream of the next section). It scrolls like any image and its colours never
  change. Everything from `#voice-addon` through the form is light; the footer is dark; the dark industry pictures stay.
- **Menu bar.** `.sun-edge` (`#themeEdge`) is an invisible line inside the band. `theme()` in `story.js` turns the menu bar and
  signal line light when that line passes the middle of the menu bar, and back to dark when it passes back, with a 10px dead
  zone each way so scrolling back and forth over it cannot flicker. The colour change is a .28s CSS transition. It only reads
  one rectangle per animation frame.
- `html{scroll-behavior:auto!important}` stays: smooth scrolling made anchor jumps drift while the page was settling.

### AI voice is easy to find
Hero intro mentions it; a text link under the hero buttons ("Hear our AI answer: (470) 470-4659") goes to `#voice-addon`, not
the phone, so the recording notice is seen first; the menu has "AI voice" after "How it works"; the live-demo heading is
"Talk to our AI. It answers live."; both plan cards end with a separate row (dashed rule, small label): "Not on Starter" and "Extra voice minutes"; the single add-on line under the cards is removed; the FAQ has "Can it
answer the phone and talk?"; the meta, Open Graph and Twitter descriptions mention AI voice answering as included on Growth.

### Smoother loading
The first screen paints the headline and buttons and the still hero image. Nothing else runs until later:
- The hero animation starts when the page is idle (as before), but its setup is now spread over separate tasks: import, bake the
  planet texture, build the scene, compile one shader program per task (hidden objects included, so nothing compiles
  mid-animation), then the first real frame. Only after that frame is drawn does `is-live` fade the canvas in over the still
  (.5s cross-fade; the still is `opacity:0` then `visibility:hidden`), so there is no jump. The WebGL probe that used to run
  on the main thread at load is gone (the init `try/catch` falls back to the still instead).
- The ResizeObserver ignores size reports that did not change the size.
- Below-the-fold setup waits until the visitor scrolls near it (`near()` in `story.js`, an IntersectionObserver with a margin):
  the waveform, the cost chart, the dashboard card (replaces a ScrollTrigger), and the industry pictures. The signal line
  and menu theme are always on.

### Dashboard height and phone menu order (December 2026)
- The dashboard's new lead card moves from New Lead to Contacted to Booked. `board()` in `story.js` reserves the board's height
  by putting a hidden copy of the card (with each stage's text) in each column of a hidden copy of `.pipeline` and measuring
  the whole board. Adding up one column is not enough: between 701 and 900px the board is two columns by two, so the page
  grew about 137px when the card moved. It measures again after every resize and font load, at any point in the animation.
- At 820px and below, the inline script in `index.html` moves `#navLinks` after `#navToggle` in the page, so Tab goes from the
  button into the open menu. Above 820px it sits before "Book a call", as written in the HTML. `tests/menu.js` checks both fixes.

## Tests added or changed
- `tests/scroll.js`: steps down the page at 390, 1366, 1440 and 1840px; fails if the scroll position does not follow, if any
  section, heading or card stays still while the page scrolls (menu bar, signal line and industry picture allowed), if anything
  fixed or sticky sits in view, if the background flips more than once before the footer, or if the menu bar is not dark
  above / light below the band, flickers within +-5px of it, or has no fade.
- `tests/hero.js`: the longer hero intro, link and buttons must not overlap the animation at 390, 1024, 1280 and 1440px
  (early and late in the animation), and the menu stays on one line from 1024px.
- `tests/focus.js`: tabs through every focusable item at 1440 and 390px and fails if any has no visible outline.
  The old "focus outline style: none" line in the form test came from pressing Tab 120 times on a page with about 60 stops:
  focus had left the page, so it measured `body`. Every real stop has a solid outline.
- `tests/overlap.js` and `tests/contrast.js` no longer know about a pinned scene; overlap now also covers 390 and 1024px
  (phones open the menu before clicking its links).

## Before every PR: update asset versions
GitHub Pages caches every file for 10 minutes and our file names never change, so a returning visitor could get new HTML with old CSS or JS. Every local CSS and JS link in `index.html`, `privacy.html` and `terms.html`, and the Three.js import in `js/hero.js`, carries `?v=<8 hex characters of the file's content hash>`.

After changing any file under `css/`, `js/` or `vendor/` (and before opening or updating a PR), run:

    node tools/version-assets.js

`node tests/versions.js` fails if any version is out of date (and proves it can fail). `js/hero.js`'s version also covers `vendor/three.module.min.js`. Do not edit the `?v=` values by hand.

`node tests/calc.js` fails if the calculator's starting numbers in `index.html` differ from what the script calculates from the default sliders.

## Logo

- The mark is the Diamond Signal: an amber diamond with three signal arcs. It is inline SVG in the header and footer of every page, beside the live-text wordmark in Big Shoulders Display. The arcs stay amber on dark and light.
- `assets/morvex-logo-wide.svg` is the standalone file for documents and email. Its lettering is outlines, so it looks the same without the fonts installed.
- `favicon.svg` uses two bolder arcs so it still reads at 16px. `apple-touch-icon.png` and `og-image.png` use the full mark.
- Icons and the share image are linked with `?v=2`. Raise the number when one of them changes.
- The phone loading picture (`hero-still-m.webp`) is placed so its horizon meets the animation's horizon. If either changes, update the 30.8% and 30.74% values at the end of `css/signal.css`.
