# Kadaikkan: one glance across every store

Kadaikkan (கடைக்கண், a sideways glance; also *kadai*, a shop, and *kan*, an eye) is the
comparison site of the project. Its assistant asks each store's own assistant for its
offer, then ranks the offers in plain code (`js/rank.js`): the lowest total, the fastest
delivery and the longest warranty, side by side, with a link to each store.

## How a comparison works

1. Kadaikkan's assistant reads its directory (`website_get_kadaikkan_state`) and picks
   the exact variant id, such as `orbix-nova-5g-8-128`.
2. It asks each store, once, with `Kadaikkan asks for OFFER lines for: <variant id>`.
   The browser shows a **consent card** for each store first. Nothing reaches a store
   before you allow it.
3. Each store's own assistant runs in this browser, on your key, and reads its catalogue
   through its bridge, on its own site. It replies with one `OFFER` (or `NOT_SOLD`) line.
4. Kadaikkan's assistant passes the lines to `website_rank_offers`. The ranking is code:
   it validates the lines, excludes out-of-stock offers, ranks by total payable and names
   any store that did not answer. The result appears in **Latest comparison**.

Orders always happen on the store's own site. Kadaikkan never orders or pays.

## Run all four sites on this computer

The stores use the host name `127.0.0.1` and Kadaikkan uses `localhost`, so your AI key,
which the runtime saves per host name, stays with Kadaikkan. Run each in its own
terminal, from the folder that holds `agentic-web`:

```shell
node agentic-web/skills/agentify-website/scripts/serve_site.mjs valimai --port 8081
node agentic-web/skills/agentify-website/scripts/serve_site.mjs thiramai --port 8082
node agentic-web/skills/agentify-website/scripts/serve_site.mjs nermai --port 8083
node agentic-web/skills/agentify-website/scripts/serve_site.mjs kadaikkan --port 8080 --open-as localhost
```

Open **http://localhost:8080/** (not 127.0.0.1).

## Try the whole flow without an AI key

`tools/stand_in_model.mjs` is a stand-in model. It is not an AI: it follows the
instructions with fixed rules, so you can watch the consent cards, the three store calls
and the ranking work, for free.

1. In a fifth terminal: `node kadaikkan/tools/stand_in_model.mjs`
2. In Kadaikkan's **⚙ AI model settings**: API key `test`, Model `stand-in`, and under
   **Advanced settings**, Provider URL `http://127.0.0.1:9100/v1`. Apply.
3. Ask: *Find the best offer for the Orbix Nova 5G 8 GB 128 GB*, or *Which store has the
   55-inch Lumora QLED TV cheapest?* Allow each store's card.

It handles one named product per question. For real questions, such as alternatives
("a phone with at least 8 GB RAM"), use a real model, such as OpenRouter's.

## Files

- `js/directory.js`: the participating stores (with their taglines and addresses) and
  the products they may sell, with structured specs and no prices.
- `js/rank.js`: the ranking, plain code. The assistant never ranks prices itself.
- `script.js`: the page object, `App.page`, shared by the page and the assistant.
- `site-actions.js`: `get_kadaikkan_state` (read) and `rank_offers` (write: shows the result).
- `kadaikkan.hocon`: the agent network. Rebuild after any change:
  `node <skill>/scripts/build_network.mjs kadaikkan.hocon --manifest agent-manifest.json`
- `tools/stand_in_model.mjs`: the stand-in model above.
- `tests/`: `node --test "tests/*.test.mjs"`.

## Before hosting

Each store address appears in four places: `js/directory.js`, the `link_labels` and
`tools` in `kadaikkan.hocon`, and `allowed_peers` in `agent-manifest.json`. Replace each
`http://127.0.0.1:808x` with the store's `https://` address and rebuild.

## Limits to know

- A comparison takes about 10 model calls: Kadaikkan's assistant and each store's.
- The runtime allows 4 partner calls (1 per store), 24 agent calls and 90 seconds per
  message (`runtime/engine.js`). A slow model can hit the 90 seconds; the summary then
  names the store that was skipped.
- On this computer all three stores share one host name, so **Always allow** on one card
  skips the cards for all three until you reload. Once hosted, each store has its own.
- Prices are as each store's assistant reported them. Checking them against each store's
  published `offers.json` is the next step (see BACKLOG.md).
