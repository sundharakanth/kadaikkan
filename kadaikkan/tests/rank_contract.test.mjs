// Checks the wording Kadaikkan's assistant works from: it starts a comparison only when a
// phone or TV is named, asks the three stores, ranks once with no arguments, and never
// handles a price. These tests read the network file and the actions' source; they use no
// model and no page.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
 
const hocon = await readFile(new URL("../kadaikkan.hocon", import.meta.url), "utf8");
const actions = await readFile(new URL("../site-actions.js", import.meta.url), "utf8");
const standIn = await readFile(new URL("../tools/stand_in_model.mjs", import.meta.url), "utf8");
 
test("the assistant starts a comparison only when a phone or TV is named", () => {
  assert.match(hocon, /Only when the visitor names a phone or TV, or describes one they want/);
  assert.match(hocon, /reply in one or two short sentences asking which phone or TV they want to compare/);
  assert.match(hocon, /call no tool/);
});
 
test("the assistant ranks once, after all three stores have answered, with no arguments", () => {
  assert.match(hocon, /After all three stores have answered, call website_rank_offers once with no arguments/);
  assert.ok(!hocon.includes("noAnswer"), "The instructions still tell the assistant to pass noAnswer.");
  assert.match(hocon, /Never rank, add or compare prices yourself\./);
  assert.match(hocon, /Kadaikkan asks for OFFER lines for: <variant ids, comma-separated>/);
});
 
test("the read tool is for questions about the stores, and a comparison does not need it", () => {
  assert.match(actions, /not needed to compare/);
});
 
test("the stand-in model greets without calling a store, and ranks with no arguments", () => {
  assert.match(standIn, /Which phone or TV would you like to compare\?/);
  assert.ok(standIn.includes('["website_rank_offers", {}]'), "The stand-in still passes arguments to rank_offers.");
  assert.ok(!standIn.includes("noAnswer"), "The stand-in still builds a noAnswer list.");
});
