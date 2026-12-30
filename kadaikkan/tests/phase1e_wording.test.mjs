// Phase 1e: Kadaikkan takes every number from website_rank_offers, never from a store's reply.

import assert from "node:assert/strict";

import { readFile } from "node:fs/promises";

import test from "node:test";
 
const hocon = await readFile(new URL("../kadaikkan.hocon", import.meta.url), "utf8");
 
test("the assistant takes every number from the ranking, never from a store's reply", () => {

  assert.match(hocon, /Take every number from its result, never from a store's reply\./);

});

