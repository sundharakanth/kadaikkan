# Kadaikkan backlog (master copy)
 
Last updated: 1 Jan 2027 (b). Keep this file in the repo root and update it at every step.
Deadline: 11 Jan 2027, 16:00 UTC (9:30 PM IST). Freeze target: 8 to 9 Jan.
 
## Ground rules (agreed)
- Honesty: the stand-in is a fixed-rule test server, not an AI. Never present provider failures as a real-model success.
- Netlify Free plan: 300 credits a month, hard limit. Production deploy = 15 credits per site. Preview deploys are free.
  Test on free previews first, then ONE production deploy of all four sites. Never deploy Kadaikkan alone.
- Discuss and approve before code changes. Changes arrive as paste-only Terminal commands (no downloads on the Mac).
- UI build keeps all 17 element IDs and 4 runtime slots in kadaikkan/index.html (checked by tests/page_layout.test.mjs).
- Local run: Kadaikkan with serve_site.mjs on 8080 (--open-as localhost); stores with tools/serve-cors.mjs on 8081-8083
  (needed so Verify can read each store's offers.json); stand-in model: node kadaikkan/tools/stand_in_model.mjs (9100).
 
## Decisions log
| Date | Decision |
|---|---|
| 30 Dec | Phase 1e option A: stores answer through website_get_offer; no model-written prices |
| 31 Dec | Repo public: https://github.com/sundharakanth/kadaikkan |
| 31 Dec | Video v1 on localhost now; v2 after UI changes. YouTube or Vimeo, public, 2:00 max, own voice |
| 31 Dec | Previews before production; Netlify CLI from the deploy copy; tag the deployed commit |
| 31 Dec | UI option B; changes on Kadaikkan only; stores keep their design |
| 31 Dec | Trust option A now (own features only, no third-party badge); option C in Iteration 2 |
| 31 Dec | Wireframe v3 approved: no Tamil word in top bar; "Kadaikkan (கடைக்கண்) is Tamil for..." |
| 1 Jan | Pass 1 built: dark indigo theme, chat colours via --ns-* variables, light side panel |
| 1 Jan | Hero explains what Kadaikkan is, what is new (asks each store's own agent) and what to type first |
| 1 Jan | Further visual polish parked to Iteration 2 |
| 1 Jan | Request phrase renamed now (8f option B), not in Iteration 2 |
| 1 Jan | 'What was shared' card shows only provable facts; 'Always allow' stated honestly |
 
## Iteration 1 (must do before Submit)
| # | Item | Status |
|---|---|---|
| 1 | Phases 1a to 1e, Verify, "Hi" fix | Done |
| 2 | Leak and spike scans, README, .gitignore, LICENSE, GitHub push | Done |
| 3 | GitHub link on Devpost "Try it out" | Done |
| 4 | Deploy copy (../kadaikkan-deploy) with live https store addresses | Done, not deployed; needs Pass 1 copied in |
| 5 | Agent Customs: 4 old live sites cleared 29 Dec | Done; optional re-check, not on the page |
| 6 | Deck v7.2, Devpost text, 12 gallery images, sponsor check | Done (text needs updates, see D-list) |
| 7 | Video v1: trial run, record on localhost, upload public, link on Devpost | Next (you) |
| 8 | UI Pass 1: hero, flow, 4 steps, Trust, For stores, Which model, new theme | Done; 143/143 tests (Kadaikkan 53, stores 30 each) |
| 8f | Request phrase renamed to 'Kadaikkan requests offers for:'; stores accept the old phrase for this release | Done (1 Jan) |
| 9 | 'What was shared' card after each consent answer; 7th Trust card; AI-key line dropped (not provable) | Done (1 Jan), incl. 9a exact request text |
| 10 | Otari fields: Otari account email plus a one-to-two-sentence problem and improvement | Needs you |
| 11 | Check Devpost registration email and Resources tab for Otari credits | Needs you |
| 12 | Real-model run: Otari with alibaba/qwen3.8-flash first; then finalise "Which model?" wording | Open |
| 13 | Preview script, free preview of all 4, full cross-site test | After #9 |
| 14 | One production deploy (about 60 credits), tag release-v1, live checks | After #13 |
| 15 | Conformance check on all 4 live URLs; keep the output | After #14 |
| 17 | README: template section; local run commands (tools/serve-cors.mjs) | Open |
| 18 | Docs pull request and NANDA Index registration | After #14 |
| 19 | Slack: GitHub publishing and Employee Prize questions | Needs you |
| 20 | Paul follow-up on 4 Jan | 4 Jan |
| 21 | ZIP upload only if the Devpost form asks | Check form |
| 22 | Devpost text D1 to D12; deck v7.3; new gallery screenshots | After #14 |
| 23 | Video v2 with the new UI | After #14 |
| 24 | Keep all 4 sites live 11 to at least 18 Jan | Ongoing |
| 25 | Final checks, then Submit | By 11 Jan |
 
## Devpost text tracker
| # | Update | When |
|---|---|---|
| D1 | Offers travel as private data; no AI model retypes a price | Now |
| D2 | Verify checks each offer against the store's offers.json | After deploy |
| D3 | Test count 155, none failing (re-run first) | Now |
| D4 | Ties go to faster delivery, then longer warranty | Now |
| D5 | GitHub link | Done |
| D7 | Stand-in honesty line and real-model status | Now, then update |
| D8 | Short threat model: what is shared, with whom | With #9 |
| D9 | New front page and Trust section; new gallery screenshots | After #14 |
| D10 | Video link (v1, then v2) | After #7 and #23 |
| D11 | Live demo note: Chrome recommended; own AI key or stand-in | After deploy |
| D12 | Otari email and problem sentence | After #10 |
 
## Iteration 2 (parked)
- Trust option C: signed offers, change alerts for store agent files, comparison receipt.
- Visual polish: hero background, card depth, spacing.
- Remove the old request phrase; declined-store wording in results ('Declined by you').
- Alternatives mode, quality-based ranking, shopping-specific models, page tour, Verify levels, updated _generator.

| P1 | Badge says "Test model (not AI)" for the stand-in (runtime/ui.js, one guarded line) | Done |
| P2 | Shared card: "Checkout details: None asked for here" replaces the broad personal-data claim | Done |
| P3 | Declined "What was shared" card has no checkout row | Done |
| P4 | A declined store reads "was not asked because you declined"; recorded by code, not the model | Done |
