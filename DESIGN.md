# Morvex Tech website: how it is built

Plain HTML, CSS and JavaScript on GitHub Pages. No framework, no build step, nothing loaded from another site.

## Files
| File | What it is |
|---|---|
| `index.html` | Homepage, including the five-step signup (all five steps are in the page; one shows at a time) |
| `privacy.html`, `terms.html` | Legal pages. Wording changes only when the owner approves them |
| `css/site.css` | The only stylesheet |
| `js/config.js` | The one setting, `mode` |
| `js/site.js` | Example tabs, "who picks up", monthly/yearly, plan choice, signup |
| `assets/fonts/` | Figtree (self-hosted) and its licence (SIL Open Font License) |
| `assets/photos/` | The three homepage photos |
| `book/index.html` | Short link that opens the booking calendar |

## Look
White page, near-black `#17140d`, amber `#ffb02e` used sparingly, borders `#e2dfd9`, soft surface `#f7f6f5`,
secondary text `#4b463a`, error text `#b42318`. Figtree. Corners 16px on cards, 10px on buttons and fields.
No gradients, glow or scroll effects. Nothing pins or holds the page. Content is 1200px wide at most.
Layouts wrap by themselves; below 760px the header links are hidden and the lead board has two columns.
Reduced motion turns off smooth scrolling and transitions.

## Page order
Header, hero, example conversation, "What it does while you work", "Keep the number you have",
"Try it from your phone", pricing, "Good questions", signup (`id="book"`, so `/#book` links work), footer.

## Modes (`js/config.js`)
| Mode | Behaviour |
|---|---|
| `launch` | The live site. "Sign up" sends one request |
| `preview` | Only on `localhost` or `127.0.0.1`: nothing is sent, the page adds `noindex` and shows "Preview. Nothing is sent or saved." On any other host it behaves as `launch` |
| `full` | For later. Not built, so it behaves as `launch` |

## Signup
Steps: business; how they take bookings; what callers get, plus email; plan; name, mobile, optional text consent.
- Answers stay in the page. Nothing is stored or sent before "Sign up". One exception: the part of the email after the @ may be looked up with Google Public DNS, to catch addresses that cannot receive email. The full address is never sent, and any doubt lets the customer through.
- Errors show under the field they belong to (the bookings message sits above the four choices). The first
  problem and its field are scrolled into view below the header. Every step is checked again before sending.
- After a failed send, focus moves to the failure message.
- Tabbing to a control in the form scrolls it fully onto the screen. Mouse and touch are left alone.
- A plan or monthly/yearly choice on the pricing cards carries into step 4.
- "Sign up" sends one `POST` (JSON) to the HighLevel webhook with `name`, `business`, `email`, `phone`
  (+1 and 10 digits), `type` ("Self-service signup"), `message` (plain lines: plan, billing, price shown,
  business phone, website or "needs a page", how they take bookings, and for booking-link users the link or
  "will add later"), `sms_consent`, `sms_consent_text` and `consent_timestamp` (both empty unless ticked),
  `page_url`.
- While sending, the buttons are off. The limit is 15 seconds. Success shows only on a 2xx answer.
- On any failure the answers stay, and the page says it may not have gone through.
- A hidden field catches bots: if it is filled, nothing is sent and the failure message shows.
- The second click of a double-click cannot press the next button.
- Without JavaScript the form is hidden and the email address is offered. If the script does not arrive, the
  button stays off.
- No card number, Social Security number or EIN is ever asked for.

## Rules that stay
- Notices beside the two demo numbers, the text-consent wording and the footer notice are word for word
  (see `CLAUDE.md`). The full AI-line notice sits beside every call button for (470) 470-4659.
- Keep the "Sample data" and "Example business and conversation" labels.
- Photos show no customers: no names, no quotes.

## Changing a CSS or JS file
Run `node tools/version-assets.js` last. It rewrites the `?v=` values; do not edit them by hand.

## Tests
Serve the folder (`python3 -m http.server 8765 --bind 127.0.0.1`), then, with Playwright available:
- `node tests/mode.js` (no browser): mode is `launch`, notices, prices, nothing pretend, no outside files.
- `node tests/versions.js`: the `?v=` values are current.
- `BASE=http://127.0.0.1:8765 node tests/signup.js`: the 16 signup paths, failure cases and mode rules.
- `BASE=http://127.0.0.1:8765 node tests/pages.js`: widths 320 to 1840, scrolling, keyboard, contrast, `/book/`.

The browser tests stop every request that leaves the computer and answer the webhook with a fake.
