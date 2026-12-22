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
