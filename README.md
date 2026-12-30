# Kadaikkan (கடைக்கண்)
 
**One glance across every store.** A customer's agent asks each store's own agent for an offer, with the customer's permission, and plain code ranks the answers.
 
Kadaikkan is an entry for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/). *Kadai* is Tamil for shop and *kan* for eye: a sideways glance across every store.
 
> **All stores, products and prices here are fictional sample data.** Nothing is sold and no payment is taken.
 
## What is in this repo
 
Four independent websites, each deployable on its own as a static site:
 
| Folder | What it is | Live site |
|---|---|---|
| `kadaikkan/` | The customer's comparison assistant | https://kadaikkan.netlify.app |
| `valimai/` | ValimAI Electronics (வலிமை, strength): widest range, fastest delivery | https://valimai-onlinestore.netlify.app |
| `thiramai/` | ThiramAI Electronics (திறமை, skill): instant discounts, card and exchange offers | https://thiramai-onlinestore.netlify.app |
| `nermai/` | NermAI Electronics (நேர்மை, honesty): one fair price, longest warranty, fewer models | https://nermai-onlinestore.netlify.app |
| `tools/` | `serve-cors.mjs`: a local-only test server (see "Run it locally") | not deployed |
 
Each folder holds its own copy of the challenge's browser runtime in `runtime/`.
 
## How a comparison works
 
1. **The customer asks** for a phone or TV. Kadaikkan's agent runs in the customer's browser, on the customer's own AI model key.
2. **The customer allows each store.** A consent card shows every store call. Nothing is sent until it is allowed.
3. **Each store's own agent answers.** It calls its `get_offer` action. The store's own code matches the request to its versions and builds the offer from its own data. The offer goes back as private context (`sly_data`), so no AI model reads or retypes a price.
4. **Plain code ranks the offers** in `kadaikkan/js/`. It validates every field, then ranks by the total the customer pays, delivery fee included. Ties go to faster delivery, then to longer warranty. Card and exchange offers are listed but never subtracted from the total. Out-of-stock offers are listed, not ranked. A store that sends nothing usable is named, never guessed.
5. **Verify.** The page fetches each store's published `offers.json` and reports how many of the offers it received match it.
6. **The customer orders on the store's own site.** Kadaikkan never touches a cart.
 
## How it follows the Open Agentic Web
 
- Every site publishes its agent network as data: `agent-manifest.json`, `<name>.network.json`, `links.json`, `agent-mcp.json`, `.well-known/nsdeploy*.json` and an action bridge, `bridge/action-bridge.html`.
- The agents run in the visitor's browser with the challenge runtime. The visitor chooses the model and key.
- `_headers` sends `Access-Control-Allow-Origin: *` for the public agent files and `offers.json` when hosted on Netlify.
- Each store's bridge shares only read actions with other sites. Carts and orders stay on the store's own page.
- Kadaikkan lists the three store origins in `allowed_peers`. A test checks that the store directory and the allowed peers agree.
- Offers travel as private context, accepted only under named keys: `offer_valimai`, `offer_thiramai`, `offer_nermai`.
 
You can check this yourself with the challenge's scripts (see below), for example:
 
```bash
node agentic-web/skills/agentify-website/scripts/check_partner.mjs https://valimai-onlinestore.netlify.app/valimai_electronics --origin https://kadaikkan.netlify.app
```
 
## Run it locally
 
You need Node.js 22 or newer. This was developed on Node 24 and 26.
 
```bash
# 1. Get the challenge's toolkit inside this folder (it is git-ignored)
git clone https://github.com/cognizant-ai-labs/agentic-web.git
 
# 2. Start the stores, one terminal each. tools/serve-cors.mjs adds the CORS header that Netlify
#    adds through _headers; without it, Verify cannot read offers.json locally.
node tools/serve-cors.mjs valimai 8081
node tools/serve-cors.mjs thiramai 8082
node tools/serve-cors.mjs nermai 8083
 
# 3. Start Kadaikkan on localhost (not 127.0.0.1), so the visitor's key stays with Kadaikkan
node agentic-web/skills/agentify-website/scripts/serve_site.mjs kadaikkan --port 8080 --open-as localhost
```
 
Open http://localhost:8080/ and add a model in **AI model settings**. Use a model that supports tool calls.
 
**No key? Try the flow with the stand-in.** It is not an AI: it follows fixed rules so you can watch the consent cards, the store calls, the ranking and Verify.
 
```bash
node kadaikkan/tools/stand_in_model.mjs
```
 
In **AI model settings, Advanced**, set the Provider URL to `http://127.0.0.1:9100/v1`, any key, and the model `stand-in`. Then ask: `Compare Orbix Nova 5G 8 GB RAM 128 GB across all stores`.
 
## Tests
 
No packages to install. From the repo folder:
 
```bash
for s in kadaikkan valimai thiramai nermai; do echo "== $s"; (cd "$s" && node --test 2>&1 | grep -E "^ℹ (tests|pass|fail)|^✖"); done
```
 
Expected: Kadaikkan 50, each store 30, so 140 in all, with none failing. They cover consent and confirmation dialogs, partner rules, the ranking worked out by hand, offer matching, the offer data contract and the Verify step. Tests show the behaviour works under tested conditions; they are not a claim about production reliability.
 
## Host it
 
Each folder is a complete static site. Deploy all four together, for example by dragging each folder into Netlify.
 
Before hosting, change Kadaikkan's three store addresses from `http://127.0.0.1:808x` to the stores' `https://` addresses in `kadaikkan/js/directory.js`, `kadaikkan/kadaikkan.hocon` and `kadaikkan/agent-manifest.json`. Then rebuild:
 
```bash
node agentic-web/skills/agentify-website/scripts/build_network.mjs kadaikkan/kadaikkan.hocon --manifest kadaikkan/agent-manifest.json
```
 
Do not deploy Kadaikkan on its own: it expects the stores' `get_offer` action.
 
## Limits
 
- **No automatic discovery.** Kadaikkan asks a configured list of stores.
- **Fictional stores and data.** There are no real retailers.
- **Verify is a consistency check.** A store's code and its published `offers.json` use the same data, so a match shows that nothing changed the numbers on the way, not that a price is commercially true.
- **It needs a capable model.** A comparison takes roughly nine model calls: Kadaikkan's own plus two per store. The runtime gives each message 90 seconds. Very small local models can fail to follow the steps, and free plans with low per-minute token limits (for example 8,000 tokens a minute) cannot finish one.
- **Up to three versions per request.** A request that names more is refused, with a hint to narrow it.
 
## Licence and credits
 
Apache License 2.0, see `LICENSE`. The `runtime/` folders are copies of the browser runtime from [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web), under their own `runtime/license.txt`.
 
Built for the Open Agentic Web Challenge. Parts of the code and documentation were written with AI coding assistants; the author ran and tested everything. Author: Sundharakanthan Selvaraj (https://github.com/sundharakanth).
