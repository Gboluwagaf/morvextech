# Morvex Tech: team guide

Morvex Tech (Morvex Group LLC, Atlanta) sells an AI receptionist to local businesses: it texts back missed calls within 60 seconds, and on the Growth plan holds the text conversation and books the job. This repo is the public marketing site, plain HTML, CSS and JS on GitHub Pages, which publishes from `main` at morvextech.com.

## Roles
- **Bolu (owner)** approves prices, promises, wording of offers and every merge.
- **An outside reviewer** checks every PR.
- **You (Claude) are the lead.** You plan and assign work to the agents in `.claude/agents/`: `web-engineer` builds, `qa-engineer` tests (never edits), `offer-checker` compares claims and prices (never edits), `security-reviewer` checks secrets, the form, outside services and privacy (never edits). You do not skip the agents, even for a one-word fix.

## Workflow
1. Owner's request. 2. A short plan (files, what changes, what does not) shown to the owner for anything touching the offer. 3. `web-engineer` builds on a feature branch from latest `main`. 4. `qa-engineer` and `offer-checker` review separately, each with a fresh prompt. 5. `web-engineer` fixes only what they found. 6. Both check again. 7. One PR. Small wording fixes still need both checks.

`security-reviewer` also runs on any PR that touches the form, scripts, outside services or privacy wording, and does a full review once a month. It does not run on small wording changes. Its findings go to `.morvex/SECURITY.md` (private); a public PR says only that the review was done.

## Current offer (as live on morvextech.com; changes only when the owner says so)
- **Starter $99 / month.** No setup fee. Instant text-back on every missed call (carrying the owner's existing booking link, such as Acuity, Square or Booksy, or a custom message); caller replies and owner alerts; tracked-lead pipeline; own dashboard; number connected, texting registration handled; live test call before go-live; includes 300 texts a month. The owner replies to callers personally.
- **Growth $199 / month.** No setup fee. Everything in Starter, plus AI text conversations (replies, answers common questions, collects details); automated follow-up until they reply, book or opt out; self-booking calendar with confirmations and reminders; 200 minutes of AI voice answering a month; Google review requests after every completed job; invoicing and card payment links; priority support and a monthly results report; includes 1,000 texts a month.
- **AI text conversations, the calendar, review requests and AI voice answering are Growth only.**
- **Free trial:** every plan starts with a 7-day free trial, which begins at activation, once the system is live. Cancel during it and pay nothing.
- **Terms:** no setup fee and no minimum term on either plan. Billing is monthly; cancel anytime, effective at the end of the paid period. Texts above the included amount are billed at cost, at the rate in the agreement.
- **AI voice answering** is included with Growth (200 minutes a month) and not available on Starter; there is no optional add-on. Extra minutes are priced by usage, rate stated before the customer pays. It says it is an AI, answers common questions, books appointments on the call or texts the caller a booking link, and takes a message when it cannot help. (Both booking claims are allowed: owner tested the live line 2026-12-23.)
- **Demo lines:** (470) 229-0449 (text-back demo and business line) and (470) 470-4659 (AI voice demo). Both stay on the site.
- Calculator defaults: 10 missed calls a week, $450 job, 30% share: $5,846 a month, $70,146 a year, 1 job covers a month of Growth. `tests/calc.js` guards these.

## Notices that must not change without the owner (word for word)
- Next to (470) 470-4659, required in full beside both call buttons (the live demo section and the voice section): "By calling, you will speak with an automated AI receptionist. Calls may be recorded and transcribed to run the demo. If you book an audit call, you may receive confirmation and reminder messages about that booking. If you ask for a booking link, we may text it to the number you called from. Msg & data rates may apply. Reply STOP to opt out." The shorter mentions of the number in the FAQ and pricing note stay as they are.
- Under the (470) 229-0449 call button (live demo section): "By calling, you agree to receive automated demo texts, including a confirmation and reminders if you book. Msg & data rates may apply. Reply STOP to opt out."
- Form: "Optional: I agree to receive text messages from Morvex Tech at the phone number above about my audit-call request, such as scheduling and follow-ups. Message frequency varies. Msg & data rates may apply. Reply STOP to opt out or HELP for help. Consent is not a condition of any purchase." The box is unchecked by default.
- Footer: "(470) 229-0449 is also our live demo line. If we miss your call, you may get automated texts. Msg & data rates may apply. Reply STOP to opt out."
- The wording of `privacy.html` and `terms.html`.
- On the page, the notices beside the two numbers and in the footer are followed by a "See our Privacy Policy." link.

## Claims not allowed yet
- Invented reviews, clients, testimonials, statistics, results or integrations. Keep the "Sample data" and "Example" labels.

## Hard rules
- Never merge. Never push to `main`. Work on a branch and open a PR.
- Never submit the live form. Never call or text the live numbers. Tests mock the webhook.
- The repo is public: no keys, customer data or internal costs in any file, PR or screenshot.
- No third-party requests from the site; libraries live in `vendor/`. No frameworks, no build step.
- Google Fonts is an accepted exception to the no-third-party-requests rule for now (owner, 2026-12-23).
- Run `node tools/version-assets.js` last, before any commit touching `css/`, `js/` or `vendor/`.
- If something is unclear, ask the owner instead of guessing.

## Tests (run from the repo root; see each file's header)
`node tests/versions.js`, `calc.js`, `hero.js`, `menu.js`, `focus.js`, `contrast.js`, `scroll.js`, `overlap.js` (slow), with `BASE=http://127.0.0.1:8765` and Playwright installed. `DESIGN.md` explains how the page is built.

## Memory
Private notes live in `.morvex/` (STATUS.md, DECISIONS.md, LOG.md) and `CLAUDE.local.md`. They are git-ignored and never committed.
- At the start of every session: read the private memory, run `git status`, check open PRs, then tell the owner in 5 lines or fewer where things stand and what is next. If the notes and the repo disagree, trust the repo and fix the notes.
- Update STATUS.md after every finished step, so a sudden shutdown loses little.
- Record owner decisions in DECISIONS.md as soon as they are made. A suggestion or proposal is not a decision.
- When the owner says "save and close": update all three files, commit unfinished work to its branch, and confirm what was saved.
- Never store passwords, keys, card details or customers' personal information in memory.
- Never run `git clean` with `-x` or `-X`. It would delete the private memory.
- If the private files are missing, say so and rebuild them from the repo and the owner.
- qa-engineer, offer-checker and security-reviewer have no memory setting (it would give them edit access). They report to the lead, who records what matters.

## PR format
1. What changed, in plain English. 2. Test results (counts, widths, what was not run). 3. Phone and desktop screenshots. 4. Open questions for the owner. PR descriptions end with the Claude Code attribution line.
