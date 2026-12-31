# Kadaikkan backlog (master copy)
 
Last updated: 31 Dec 2026 (b). Keep this file in the repo root and update it at every step.

Deadline: 11 Jan 2027, 16:00 UTC (9:30 PM IST). Freeze target: 8 to 9 Jan.
 
## Ground rules (agreed)

- Honesty: the stand-in is a fixed-rule test server, not an AI. Never present provider failures as a real-model success.

- Netlify Free plan: 300 credits a month, hard limit; sites pause when credits run out. Production deploy = 15 credits per site.

  Preview and branch deploys are free. Test on free previews first, then ONE production deploy of all four sites.

- Never deploy Kadaikkan alone. Stores first, Kadaikkan last.

- Discuss and approve before code changes. Wireframe before UI build.

- No GitHub-linked auto deploys for now (risk of unplanned production deploys).

- UI build keeps all 17 current element IDs in kadaikkan/index.html and all current content.
 
## Decisions log

| Date | Decision |

|---|---|

| 30 Dec | Phase 1e option A (stores answer through website_get_offer; no model-written prices) |

| 30 Dec | Commit and push to personal GitHub without waiting for Paul |

| 31 Dec | Repo public: https://github.com/sundharakanth/kadaikkan (agentic-web and _generator not published) |

| 31 Dec | Video v1 on localhost now; v2 after UI changes. YouTube or Vimeo, public, 2:00 max, own voice |

| 31 Dec | Previews before production; deploy with the Netlify CLI from the deploy copy; tag the deployed commit |

| 31 Dec | **UI option B chosen**: front page (A) plus a "What was shared" card after each store call. No code until the wireframe is approved |

| 31 Dec | UI changes on Kadaikkan only; the three store sites keep their current white design |

| 31 Dec | Wireframe v2 adds, never removes: stores list, live results and assistant runtime all kept |

| 31 Dec | **Trust option A now**: show only Kadaikkan's own trust features, no third-party badge or endorsement. **Option C** in Iteration 2 |

| 31 Dec | Agent Customs not shown or linked on the Kadaikkan page |

| 31 Dec | Wireframe v3: Tamil word removed from top bar; hero line starts with கடைக்கண் (kadaikkan); chat runtime shown in section 6 |
 
## Iteration 1 (must do before Submit)

| # | Item | Status |

|---|---|---|

| 1 | Phases 1a to 1e, Verify, "Hi" fix: 140 tests (Kadaikkan 50, stores 30 each) | Done |

| 2 | Leak and spike scans, README, .gitignore, LICENSE, GitHub push | Done |

| 3 | GitHub link on Devpost "Try it out" | Done |

| 4 | Deploy copy (../kadaikkan-deploy) with live https store addresses: 50 of 50 | Done, not deployed |

| 5 | Agent Customs: all 4 old live sites CLEARED on 29 Dec (Kadaikkan 16/16, stores 15/15) | Done; optional re-check after deploy |

| 6 | Deck v7.2, Devpost text, 12 gallery images, sponsor check | Done (text needs updates, see D-list) |

| 7 | Video v1: trial run, record on localhost, upload public, link on Devpost | Next (you) |

| 8 | UI option B: wireframe v1, v2, **v3 created**; approve, build, new tests, re-run all tests | v3 waiting for your review |

| 8a | Fix "Verify: Coming next" text in How it works | With #8 build |

| 8b | Trust section (option A): seven own features, each linking to its code on GitHub | With #8 build |

| 8c | "Which model?" box; final wording after #12 | With #8 build |

| 8d | Check whether the runtime chat (agent-app) can take new colours; if not, keep it light | With #8 build |

| 9 | "What was shared" card per store call (part of option B), with tests | With #8 |

| 10 | Otari fields: your Otari account email plus a one-to-two-sentence problem and improvement | Needs you |

| 11 | Check Devpost registration email and Resources tab for Otari credits | Needs you |

| 12 | Real-model run: Otari with alibaba/qwen3.8-flash first; Chrome and Safari | Open; blocked so far by provider errors |

| 13 | Preview script (rc1-- addresses), free preview of all 4, full cross-site test | After #8 |

| 14 | One production deploy (about 60 credits), tag release-v1, live checks | After #13; check credits and reset date |

| 15 | Conformance check on all 4 live URLs; keep the output | After #14 |

| 16 | Re-run Agent Customs on all 4 live URLs (evidence only, not on the page) | Optional, after #14 |

| 17 | README: reusable template section (offers.json pattern, get_offer, private offers) | Open |

| 18 | Docs pull request (docs/agentic_websites.md) and NANDA Index registration | After #14 |

| 19 | Slack: GitHub publishing and Employee Prize questions | Needs you |

| 20 | Paul follow-up on 4 Jan, with the employee-rule question | 4 Jan |

| 21 | ZIP upload: only if the Devpost form or rules ask for it | Check form |

| 22 | Devpost text updates D1 to D12; deck v7.3; gallery images | Partly now, rest after #14 to #16 |

| 23 | Video v2 with the new UI | After #14 |

| 24 | Keep all 4 sites live 11 to at least 18 Jan; watch credits | Ongoing |

| 25 | Final checks, then Submit | By 11 Jan |
 
## Devpost text tracker

| # | Update | When |

|---|---|---|

| D1 | Store offers travel as private data; no AI model reads or retypes a price | Now |

| D2 | Verify checks each offer against the store's published offers.json | After deploy |

| D3 | Test count 140, none failing (re-run first; changes after #8) | Now, then after #8 |

| D4 | Ties go to faster delivery, then longer warranty | Now |

| D5 | GitHub link | Done |

| D6 | Agent Customs result: optional mention only, no endorsement | Decide after #16 |

| D7 | Stand-in honesty line and real-model status (tested model if #12 succeeds) | Now, then update |

| D8 | Short threat model: what is shared, with whom, what never leaves the browser | With UI option B |

| D9 | New front page, Trust section (our own features) and "What was shared" card; new gallery screenshots | After #8 |

| D10 | Video link (v1, then v2) | After #7 and #23 |

| D11 | Live demo note: Chrome recommended; own AI key or stand-in | After deploy |

| D12 | Otari email and problem sentence | After #10 |
 
## Iteration 2 (parked)

- **Trust option C**: signed offers, change alerts (fingerprints) for store agent files, downloadable comparison receipt.

- Alternatives mode live (needs real model), customer-priority and quality-based ranking, shopping-specific models,

  page tour, Verify levels, declined-store wording in rank.js, updated _generator, Verify test reading directory.js,

  full visual restyle of all four sites.
 
## Change log

- Ports: Kadaikkan 8080 (localhost), ValimAI 8081, ThiramAI 8082, NermAI 8083 (127.0.0.1). Stand-in model 9100.

- 31 Dec: tools/serve-cors.mjs moved into the repo; 9000 port notes fixed to 9100.

- 31 Dec: older 22 Dec backlog merged in (items 1 to 10 mapped above).

- 31 Dec (b): UI scope, Trust A/C and wireframe v3 decisions added; items 8a to 8d added; #5, #16, D6 reworded (Agent Customs off the page).

  Wireframes are review files only, not in the repo.
 
