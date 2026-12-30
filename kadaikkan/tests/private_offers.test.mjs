// Checks Kadaikkan's intake of the stores' private offers: the offers rank exactly as the
// explicit OFFER lines do, a store that sends nothing usable is named and never guessed,
// and nothing invented can reach the ranking. These tests use no model and no page.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PRODUCTS, STORES } from "../js/directory.js";
import { PrivateOffers } from "../js/private-offers.js";
import { Ranker } from "../js/rank.js";
 
const ID = "orbix-nova-5g-8-128";
 
/** A page with the two members the intake uses, ranking with the real Ranker. */
function page() {
  return {
    latest: null,
    renders: 0,
    rankOffers(input) {
      const result = Ranker.rank(input);
      if (!result.ok) {
        return result;
      }
      this.latest = result;
      this.renderResults();
      return JSON.parse(JSON.stringify(result));
    },
    renderResults() {
      this.renders += 1;
    },
  };
}
 
/** One store's offer record, as a store's own code sends it. */
function record(storeId, variantId, youPayINR, deliveryFeeINR, deliveryDays, warrantyMonths, inStock, conditionalOffers) {
  return {
    schema: "kadaikkan-offer/1",
    storeId: storeId,
    variantId: variantId,
    productId: "x",
    youPayINR: youPayINR,
    deliveryFeeINR: deliveryFeeINR,
    totalPayableINR: youPayINR + deliveryFeeINR,
    deliveryDays: deliveryDays,
    warrantyMonths: warrantyMonths,
    inStock: inStock,
    conditionalOffers: conditionalOffers || [],
    checkedAt: "2026-12-30T00:00:00.000Z",
  };
}
 
/** The three stores' Orbix Nova 5G, 8 GB RAM, 128 GB, as their data gives them. */
function threeStores() {
  return {
    offer_valimai: [record("valimai", ID, 18999, 0, 1, 12, true)],
    offer_thiramai: [record("thiramai", ID, 17999, 0, 2, 12, true, ["Thiram Card: extra 5% off, up to ₹1,000.", "Exchange bonus up to ₹2,000 for an old phone, checked at delivery."])],
    offer_nermai: [record("nermai", ID, 18299, 0, 3, 24, true)],
  };
}
 
/** The same offers as the explicit lines the model used to pass in. */
function lines() {
  return {
    mode: "exact",
    variantIds: [ID],
    offers: [
      { storeId: "valimai", variantId: ID, youPayINR: 18999, deliveryFeeINR: 0, deliveryDays: 1, warrantyMonths: 12, inStock: true, conditional: "none" },
      { storeId: "thiramai", variantId: ID, youPayINR: 17999, deliveryFeeINR: 0, deliveryDays: 2, warrantyMonths: 12, inStock: true, conditional: "Thiram Card: extra 5% off, up to ₹1,000. | Exchange bonus up to ₹2,000 for an old phone, checked at delivery." },
      { storeId: "nermai", variantId: ID, youPayINR: 18299, deliveryFeeINR: 0, deliveryDays: 3, warrantyMonths: 24, inStock: true, conditional: "none" },
    ],
    notSold: [],
    noAnswer: [],
  };
}
 
test("private offers rank by hand: ThiramAI lowest, ValimAI fastest, NermAI longest warranty", () => {
  const result = PrivateOffers.rank(threeStores(), {}, page());
  assert.equal(result.ok, true, result.reason);
  assert.deepEqual(result.ranking.map((row) => row.storeId), ["thiramai", "nermai", "valimai"]);
  assert.deepEqual(result.ranking.map((row) => row.totalPayable), ["₹17,999", "₹18,299", "₹18,999"]);
  assert.equal(result.summary, "Lowest total: ThiramAI Electronics, Orbix Nova 5G (8 GB RAM, 128 GB), at ₹17,999, delivered in 2 days with a 12-month warranty. Fastest delivery: ValimAI Electronics, in 1 day, for ₹1,000 more. Longest warranty: NermAI Electronics, 24 months, for ₹300 more.");
  assert.match(result.ranking[0].conditional, /Thiram Card/);
  assert.equal(result.ranking[0].totalPayableINR, 17999, "A conditional offer is never taken off the total.");
  assert.equal(result.mode, "exact");
});
 
test("private offers give the same ranking as the explicit OFFER lines", () => {
  const privately = PrivateOffers.rank(threeStores(), {}, page());
  const explicit = Ranker.rank(lines());
  assert.deepEqual(privately.ranking, explicit.ranking);
  assert.equal(privately.summary, explicit.summary);
  assert.deepEqual(privately.highlights, explicit.highlights);
});
 
test("the page says where the prices came from, and that nothing independent checked them", () => {
  const shown = page();
  const result = PrivateOffers.rank(threeStores(), {}, shown);
  assert.match(result.verification, /no AI model read or retyped them/);
  assert.match(result.verification, /Not independently verified/);
  assert.equal(shown.latest.verification, result.verification);
  assert.equal(shown.renders, 2, "The page shows the ranking, then its note.");
});
 
test("a store that answered with no offer is not sold here; a silent store is named", () => {
  const data = threeStores();
  data.offer_nermai = [];
  delete data.offer_valimai;
  const result = PrivateOffers.rank(data, {}, page());
  assert.equal(result.ok, true, result.reason);
  assert.deepEqual(result.ranking.map((row) => row.storeId), ["thiramai"]);
  assert.match(result.summary, /NermAI Electronics: Orbix Nova 5G \(8 GB RAM, 128 GB\) is not sold here\./);
  assert.match(result.summary, /ValimAI Electronics did not answer, so it is not in this comparison\./);
});
 
test("a store the visitor declined is named as declined, only when the call says so", () => {
  const data = threeStores();
  delete data.offer_thiramai;
  assert.match(PrivateOffers.rank(data, {}, page()).summary, /ThiramAI Electronics did not answer/);
  const declined = PrivateOffers.rank(data, { noAnswer: [{ storeId: "thiramai", reason: "declined" }] }, page());
  assert.match(declined.summary, /ThiramAI Electronics not asked: you declined to contact it/);
  const ignored = PrivateOffers.rank(threeStores(), { noAnswer: [{ storeId: "thiramai", reason: "declined" }] }, page());
  assert.equal(ignored.ranking.length, 3, "A store that sent offers is never dropped because a call says declined.");
});
 
test("unusable records are refused: nothing invented can reach the ranking", () => {
  const data = threeStores();
  data.offer_thiramai[0].youPayINR = "17999";
  data.offer_valimai[0].storeId = "nermai";
  data.offer_nermai[0].totalPayableINR = 1;
  const result = PrivateOffers.rank(data, {}, page());
  assert.equal(result.ok, false);
  assert.match(result.reason, /None of the stores that answered has an offer/);
  const one = threeStores();
  one.offer_thiramai[0].variantId = "no-such-version";
  const partial = PrivateOffers.rank(one, {}, page());
  assert.equal(partial.ok, true, partial.reason);
  assert.deepEqual(partial.ranking.map((row) => row.storeId), ["nermai", "valimai"]);
  assert.match(partial.summary, /ThiramAI Electronics did not answer/);
  assert.deepEqual(partial.rejected, [{ storeId: "thiramai", why: "an offer names a version Kadaikkan does not list" }]);
});
 
test("a second offer for the same version from one store is ignored, the first kept", () => {
  const data = threeStores();
  data.offer_valimai.push(record("valimai", ID, 1, 0, 1, 12, true));
  const result = PrivateOffers.rank(data, {}, page());
  assert.equal(result.ok, true, result.reason);
  assert.equal(result.ranking.find((row) => row.storeId === "valimai").totalPayableINR, 18999);
  assert.equal(result.rejected.length, 1);
});
 
test("an out-of-stock offer is listed, never ranked", () => {
  const data = threeStores();
  data.offer_nermai[0].inStock = false;
  const result = PrivateOffers.rank(data, {}, page());
  assert.deepEqual(result.ranking.map((row) => row.storeId), ["thiramai", "valimai"]);
  assert.equal(result.unavailable[0].why, "out of stock");
});
 
test("one version ranks as exact, several as alternatives, and more than three is refused", () => {
  const two = threeStores();
  two.offer_valimai.push(record("valimai", "orbix-nova-5g-8-256", 20999, 0, 1, 12, true));
  assert.equal(PrivateOffers.rank(two, {}, page()).mode, "alternatives");
  const many = { offer_valimai: ["orbix-nova-5g-8-128", "orbix-nova-5g-8-256", "vela-s3-6-128", "vela-s3-8-128"].map((id) => record("valimai", id, 15000, 0, 1, 12, true)) };
  const refused = PrivateOffers.rank(many, {}, page());
  assert.equal(refused.ok, false);
  assert.match(refused.reason, /no more than 3 can be compared at once/);
});
 
test("with no offers and no explicit lines it refuses and changes nothing", () => {
  const shown = page();
  const result = PrivateOffers.rank({}, {}, shown);
  assert.equal(result.ok, false);
  assert.match(result.reason, /Ask the three stores first/);
  assert.equal(shown.latest, null);
  assert.equal(shown.renders, 0);
  assert.equal(PrivateOffers.rank(undefined, undefined, shown).ok, false);
});
 
test("explicit OFFER lines still work when no private offers arrive", () => {
  const shown = page();
  const result = PrivateOffers.rank(undefined, lines(), shown);
  assert.equal(result.ok, true, result.reason);
  assert.deepEqual(result.ranking.map((row) => row.storeId), ["thiramai", "nermai", "valimai"]);
  assert.match(result.verification, /^Not checked yet/);
});
 
test("the keys match the stores, and Kadaikkan's network accepts exactly those keys", async () => {
  assert.deepEqual(PrivateOffers.keys(), STORES.map((store) => "offer_" + store.id));
  const hocon = await readFile(new URL("../kadaikkan.hocon", import.meta.url), "utf8");
  const allowed = /"from_downstream": \{\s*"sly_data": \[([^\]]*)\]/.exec(hocon);
  assert.ok(allowed, "kadaikkan.hocon does not accept any private context from the stores.");
  const names = allowed[1].split(",").map((item) => item.trim().replace(/"/g, "")).filter(Boolean);
  assert.deepEqual(names, PrivateOffers.keys());
  assert.ok(PRODUCTS.length > 0);
});
