# Image plan

`/images` did not exist when the redesign started, so the site ships with **illustrated scenes drawn in code**
(SVG, no files to download): the twelve industry scenes, the hero planet and the share image. Nothing on the
page depends on a photo being present. When real photos arrive they replace the scenes; this is the brief.

## House treatment (applied by `tools/make-images.py`, so photographers can shoot normally)
Dark, high contrast, 8:5 crop, colour pulled to ~45%, shadows near black (`#0a0a09`), highlights tinted amber
(`#ffb02e`), fine grain. One light source, ideally from one side. No people looking at the camera, no logos,
no readable brand names, no readable phone numbers, no stock-photo smiles. Evening or night, a phone lit in a hand
or on a surface somewhere in frame is welcome but not required.

## Shot list (12 industry photos, one hero-adjacent spare)
Source size 3200 × 2000 px (8:5), JPG, saved to `images-src/<filename>.jpg`. The script writes
`images/<filename>-{400,800,1200,1600}.{avif,webp}`.

| # | File name | Subject | Generator prompt (if not shot) |
|---|-----------|---------|--------------------------------|
| 1 | `contractors` | Roofer's or plumber's tools on a truck tailgate at dusk, phone face-up beside them | "Contractor tools on a pickup tailgate at dusk, a phone lit on the tailgate, dark moody cinematic, high contrast, warm amber rim light, shallow depth of field, no people, no text" |
| 2 | `restaurants` | Empty dining room before service, one table lit, phone by a reservation book | "Empty restaurant dining room at night, one table lit by a warm pendant lamp, phone on the host stand, dark cinematic, high contrast, amber light, no people, no text" |
| 3 | `salons-spas` | Salon chair and mirror after hours, scissors on the counter, phone glowing | "Barber and salon station after hours, scissors and comb on the counter, phone screen glowing, dark moody, high contrast, amber tint, no people, no text" |
| 4 | `dental` | Treatment chair and overhead lamp, dark room, phone on the tray | "Dental treatment room at night, overhead lamp on, phone on instrument tray, dark cinematic, high contrast, amber accents, no people, no text" |
| 5 | `law-firms` | Desk with closed folders and a desk lamp, phone ringing face-up | "Law office desk at night, desk lamp, closed folders, a phone lit on the desk, dark cinematic, high contrast, amber light, no people, no text" |
| 6 | `movers` | Moving truck with open rear door at night, boxes stacked, one box lit | "Moving truck open at night with stacked boxes, phone on a box, dark cinematic, high contrast, amber light from inside the truck, no people, no text" |
| 7 | `veterinary` | Quiet exam table with a leash and a bowl, soft side light | "Veterinary exam room after hours, leash and bowl on the exam table, phone beside them, dark moody, amber side light, no people, no text" |
| 8 | `med-spa` | Treatment bed and towels, a single warm lamp, calm dark room | "Med spa treatment room at night, folded towels, one warm lamp, phone on a shelf, dark cinematic, high contrast, amber tint, no people, no text" |
| 9 | `real-estate` | Front door of a house at dusk with a "for sale" sign silhouette | "House front door at dusk, sign silhouette in yard, warm window light, dark cinematic, high contrast, amber tint, no people, no readable text" |
| 10 | `event-venues` | Empty venue hall with string lights, rows of chairs | "Empty event hall with string lights and rows of chairs, dark cinematic, high contrast, amber glow, no people, no text" |
| 11 | `tours` | Trailhead or tour boat dock at dawn, a lantern, phone on a rail | "Tour trailhead gate at dawn, lantern, phone on a railing, dark moody, high contrast, amber tint, no people, no text" |
| 12 | `rentals` | Rack of keys or equipment under one light, tag blank | "Equipment rental counter at night with a row of keys on hooks under one light, dark cinematic, high contrast, amber tint, no people, no readable text" |
| spare | `hero-ground-station` | Optional: a rooftop antenna against a night sky | "Radio antenna on a rooftop at night, stars, faint amber horizon, dark cinematic, high contrast, no text" |

## Delivery rules
- Hero: no photo (the Three.js scene is the hero). All photos below the first screen: `loading="lazy"`, `decoding="async"`, explicit `width`/`height` (1600×1000) so nothing shifts.
- Markup per photo: `<picture><source type="image/avif" srcset="… 400w, … 800w, … 1200w, … 1600w"><source type="image/webp" srcset="…"><img alt="…" sizes="(max-width:900px) 100vw, 40vw" …></picture>`.
- Alt text: describe what is in the frame in one plain sentence (e.g. "A pickup tailgate with roofing tools and a lit phone at dusk"). Do not use alt text to sell.
- Budget: each 800 px AVIF under 60 KB, each 1600 px AVIF under 180 KB.
- Share image: `og-image.png` (1200 × 630) already replaced with a render of the new hero.

## How a real photo replaces a drawing
The section draws a night scene per trade in code (`js/scenes.js`). To use a photo for one trade, process it with `tools/make-images.py`, upload `images/<name>-{800,1200,1600}.{avif,webp}`, and add one line before the scripts load:
`window.MORVEX_PHOTOS = { contractors: "/images/contractors" };`
The picture box keeps the same size, grain, vignette and amber cast (they are CSS on `.ind-art`), so photos and drawings can be mixed.
