# Morvex Tech: team guide

Morvex Tech (Morvex Group LLC, Atlanta) sells an AI receptionist to local businesses: it texts back missed calls, and on the Growth plan answers calls, replies to texts and books the job. This repo is the public marketing site, plain HTML, CSS and JS on GitHub Pages, which publishes from `main` at morvextech.com.

## Current project: new website and self-service signup
- The build package (`SPEC.md`, `LAUNCH.md`, the approved `design/` and `screens/`) is **private**. It lives in a read-only clone outside this project; the lead has the path in private notes and gives it to each agent. Never copy those files, their costs or their notes into this repo.
- Where `SPEC.md` and `LAUNCH.md` differ about the live website, `LAUNCH.md` wins.
- Website branch: `redesign-self-service`. `/welcome/` and `/cancel/` are **not** part of the website PR; they live in the private signup repo, not on a `signup-full` branch here.
- The signup service and the client website template are built by `signup-engineer` in a separate private repo, never here. Nothing is deployed and no real keys are used.
- The new website is live (merged December 26, 2026). Make changes on a new branch from `main`, not on `redesign-self-service`.

## Roles
- **Bolu (owner)** approves prices, promises, wording of offers and every merge.
- **An outside reviewer** checks every PR. The team never merges. Who may merge the launch, and on what conditions, is in `LAUNCH.md`.
- **You (Claude) are the lead.** You plan and assign work to the agents in `.claude/agents/`. You do not skip the agents, even for a one-word fix.
  - `web-engineer` builds the website.
  - `signup-engineer` builds the private signup service; never works in this repo.
  - `qa-engineer` tests (never edits).
  - `offer-checker` compares claims and prices (never edits).
  - `security-reviewer` checks secrets, the form, outside services and privacy (never edits).
  - `product-designer` compares the build with the approved design (never edits).
  - `customer-tester` tries signup, setup and cancel as real customers on the local preview (never edits).
  - `privacy-access-reviewer` checks privacy, customer protection, texting, recording and access; flags only, no legal sign-off.

## Workflow
1. Owner's request. 2. A short plan (files, what changes, what does not) shown to the owner for anything touching the offer. 3. `web-engineer` builds on a feature branch from latest `main` (for the current project, `redesign-self-service`). 4. `qa-engineer` and `offer-checker` review separately, each with a fresh prompt. 5. `web-engineer` fixes only what they found. 6. Both check again. 7. One PR. Small wording fixes still need both checks.

Also: `product-designer` after any visible change; `customer-tester` after `qa-engineer` passes; `privacy-access-reviewer` on any change to signup, consent, billing terms, cancellation, stored data, recordings, access or keys. Their private findings are never copied into a public PR.

`security-reviewer` also runs on any PR that touches the form, scripts, outside services or privacy wording, and does a full review once a month. It does not run on small wording changes. Its findings go to `.morvex/SECURITY.md` (private); a public PR says only that the review was done.

## Offer (new website; changes only when the owner says so)
- **Starter:** $29 a month for the first 3 months, then $39. Yearly $390. Automatic text-back, booking calendar with reminders, one inbox, 300 texts a month.
- **Growth:** $59 a month for the first 3 months, then $79. Yearly $790. Everything in Starter, plus AI answers calls (200 minutes a month), AI replies to texts and can book jobs (300 replies a month), follow-ups, Google review requests, invoices and card payments, 1,000 texts a month.
- Launch price for signups through March 31, 2027 (Eastern time).
- No setup fee. **No free trial.** No minimum term. $0 today; the card is saved through a secure Stripe link and the first charge is on the day texting goes live.
- Cancel anytime by the end of the paid period. Extra texts and AI minutes are charged at the rates in the agreement.
- No other price appears on the homepage or in signup.
- **Demo lines:** (470) 229-0449 (text-back demo and business line) and (470) 470-4659 (AI voice demo). Both stay on the site.

## Signup on the website
- Five steps, in this order: business (name, phone, website optional); how they take bookings; what callers get, plus email; plan, monthly or yearly; name, mobile, optional text consent.
- The booking link is optional. A plan chosen on the homepage is pre-selected. Back never loses answers. Errors say what to fix, next to the field. Text consent is unchecked and never required.
- Never collect card numbers, SSNs or EINs.
- `js/config.js` has one setting, `mode`: `launch` (the live site; the website PR ships with this), `preview` (full design, everything faked, localhost only, shows "Preview. Nothing is sent or saved.", carries `noindex`), `full` (later, when the service is connected).
- **Launch mode** follows `LAUNCH.md` exactly: one request on "Sign up", nothing earlier (except the email domain lookup described in `DESIGN.md`), to the webhook already in the site, keeping the field names `name`, `business`, `email`, `phone` (mobile, +1 and 10 digits), `type` ("Self-service signup"), `message` (plain lines: plan, monthly or yearly, price shown, business phone, website or "needs a page", how they take bookings, booking link or "will add later"), the same answers again as `signup_plan`, `billing_interval`, `price_shown`, `business_phone`, `website`, `booking_method` and `booking_link` (blank when not given; HighLevel files each one, so never rename them), `sms_consent`, `sms_consent_text` (only if ticked), `consent_timestamp`, `page_url`. Button off while sending, 15-second limit, success only on a good answer, answers kept on failure, hidden honeypot. The step 3, step 5, failure and success wording comes from `LAUNCH.md`. No setup list, no "Design demo" or "Preview" wording and no `noindex` on the live homepage. "Good questions" says how to cancel. `/demo/`, `/privacy.html`, `/terms.html` and `CNAME` keep working. `/book/` is an old link that opens the homepage: Morvex Tech does not book sales or setup calls (owner, December 26, 2026), so never offer one.

## Notices that must not change without the owner (word for word)
- Next to (470) 470-4659, required in full beside every call button for it (on the current site: the live demo section and the voice section): "By calling, you will speak with an automated AI receptionist. Calls may be recorded and transcribed to run the demo. If you book, you may receive confirmation and reminder messages about that booking. If you ask for a booking link, we may text it to the number you called from. Msg & data rates may apply. Reply STOP to opt out." The shorter mentions of the number in the FAQ and pricing note stay as they are.
- Under the (470) 229-0449 call button (live demo section): "By calling, you agree to receive automated demo texts, including a confirmation and reminders if you book. Msg & data rates may apply. Reply STOP to opt out."
- Under the (470) 229-0449 text button (live demo section): "By texting, you agree to receive automated replies from our AI, including a confirmation and reminders if you book. Msg & data rates may apply. Reply STOP to opt out."
- Form: "Optional: I agree to receive text messages from Morvex Tech at the phone number above about my request, such as scheduling and follow-ups. Message frequency varies. Msg & data rates may apply. Reply STOP to opt out or HELP for help. Consent is not a condition of any purchase." The box is unchecked by default.
- Footer: "(470) 229-0449 is also our live demo line. If we miss your call, you may get automated texts. Msg & data rates may apply. Reply STOP to opt out."
- The form wording above is the new signup's. The live audit-call form says "my audit-call request" until the new site replaces it. No other word changes. List this change for the owner in the PR.
- The wording of `privacy.html` and `terms.html`, except the changes the owner approved for launch, exactly as `LAUNCH.md` gives them: Terms, the billing and cancellation section and date; Privacy, the list of what the form collects, the font service wording if fonts become self-hosted, and the date; both hidden DRAFT comments stay removed. List any other sentence that no longer fits for the owner; do not change it.
- If the design and this list differ, this list wins.
- On the page, the notices beside the two numbers and in the footer are followed by a "See our Privacy Policy." link.

## Claims not allowed
- Invented reviews, clients, testimonials, statistics, results or integrations. Keep the "Sample data" and "Example" labels.
- A free trial, or the old $99 and $199 prices, anywhere, including titles, share tags and structured data.
- Instant or same-day full setup. Say: login within one business day, texting usually a few business days.
- "Unlimited AI", or any HIPAA or healthcare claim. Voice recordings or samples (a link to the live AI demo line is fine).
- Calling the people in the photos customers, or giving them names or quotes.
- Anything pretend on the live site.
- The full must-not-promise list is private; `SPEC.md` section 5 points to it and the lead gives the path.
- Write "Morvex Tech" in full. Clients hear "your dedicated number".

## Launch checks (all must pass before the website PR is ready)
Mode is `launch` and a test fails if it is not; all 16 paths (4 booking answers, 2 plans, with and without a website) send exactly one request with the right data; failure, slow, double-click and offline never show a false success; prices, limits and notices match this guide; nothing pretend; no sideways scroll or freezing, no console errors, keyboard works at 320, 390, 768, 1024, 1366 and 1840; `/book/`, privacy, terms and `CNAME` work; nothing private in this repo.

Check the private clone for review notes (the lead has the path) and reply on the website PR with nothing private.

## Hard rules
- Never merge. Never push to `main`. Work on a branch and open a PR.
- Never submit the live form. Never call or text the live numbers. Tests mock the webhook.
- The repo is public: no keys, customer data or internal costs in any file, PR or screenshot.
- No third-party requests from the site; libraries live in `vendor/`. No frameworks, no build step.
- Google Fonts is an accepted exception to the no-third-party-requests rule for now (owner, 2026-12-23), for pages that still use it. The new design self-hosts Figtree.
- Test numbers only: 555-0100 to 555-0199. Test emails only: `@example.com`. Never click a live `tel:` or `sms:` link.
- Run `node tools/version-assets.js` last, before any commit touching `css/`, `js/` or `vendor/`.
- If something is unclear, ask the owner instead of guessing.

## Tests (run from the repo root; see each file's header)
`node tests/mode.js` and `node tests/versions.js` (no browser), then `tests/pages.js` and `tests/signup.js` with `BASE=http://127.0.0.1:8765` and Playwright installed. `DESIGN.md` explains how the page is built. A test must also FAIL if preview mode is on while the page is marked ready for production.

## Memory
Private notes live in `.morvex/` (STATUS.md, DECISIONS.md, LOG.md) and `CLAUDE.local.md`. They are git-ignored and never committed.
- At the start of every session: read the private memory, run `git status`, check open PRs, then tell the owner in 5 lines or fewer where things stand and what is next. If the notes and the repo disagree, trust the repo and fix the notes.
- Update STATUS.md after every finished step, so a sudden shutdown loses little.
- Record owner decisions in DECISIONS.md as soon as they are made. A suggestion or proposal is not a decision.
- When the owner says "save and close": update all three files, commit unfinished work to its branch, and confirm what was saved.
- Never store passwords, keys, card details or customers' personal information in memory.
- Never run `git clean` with `-x` or `-X`. It would delete the private memory.
- If the private files are missing, say so and rebuild them from the repo and the owner.
- The agents have no memory setting (it would give the reviewers edit access). They report to the lead, who records what matters.

## PR format
1. What changed, in plain English. 2. Test results (counts, widths, what was not run). 3. Phone and desktop screenshots. 4. Open questions for the owner. PR descriptions end with the Claude Code attribution line.
