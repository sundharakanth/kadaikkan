// Checks Kadaikkan's verification of the stores' offers against each store's published
// offers.json: a match is shown, a mismatch is held back and named with both values, and a
// file that cannot be read never blocks the ranking. These tests use fake files and no
// network, no model and no page.
import assert from "node:assert/strict";
import test from "node:test";
import { STORES } from "../js/directory.js";
import { PrivateOffers } from "../js/private-offers.js";
import { Ranker } from "../js/rank.js";
import { VerifiedRank } from "../js/verified-rank.js";
import { Verifier } from "../js/verify.js";
 
const ID = "orbix-nova-5g-8-128";
const NOW = () => new Date(2026, 11, 30, 12, 41);
 
/** A page with the members the ranking uses, ranking with the real Ranker. */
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
 
/** The three stores' Orbix Nova 5G, 8 GB RAM, 128 GB. */
function threeStores() {
  return {
    offer_valimai: [record("valimai", ID, 18999, 0, 1, 12, true)],
    offer_thiramai: [record("thiramai", ID, 17999, 0, 2, 12, true, ["Thiram Card: extra 5% off, up to ₹1,000.", "Exchange bonus up to ₹2,000 for an old phone, checked at delivery."])],
    offer_nermai: [record("nermai", ID, 18299, 0, 3, 24, true)],
  };
}
 
/** The fields of an offer as a store publishes them in offers.json. */
function published(r) {
  return {
    variantId: r.variantId,
    productId: r.productId,
    youPayINR: r.youPayINR,
    deliveryFeeINR: r.deliveryFeeINR,
    totalPayableINR: r.totalPayableINR,
    deliveryDays: r.deliveryDays,
    warrantyMonths: r.warrantyMonths,
    inStock: r.inStock,
    conditionalOffers: r.conditionalOffers.slice(),
  };
}
 
/** The published files that agree with the offers, one per store, by address. */
function files(data) {
  const out = new Map();
  for (const store of STORES) {
    const list = data["offer_" + store.id] || [];
    out.set(Verifier.publishedUrl(store), { version: 1, store: { id: store.id, name: store.name, network: store.network, currency: "INR" }, note: "x", offers: list.map(published) });
  }
  return out;
}
 
/** A fetch stand-in: a body is served, an Error is thrown, and an unknown address is a 404. */
function fetcherFor(map, calls) {
  return async (url, init) => {
    calls.push({ url: url, init: init });
    if (!map.has(url)) {
      return { ok: false, status: 404, json: async () => ({}) };
    }
    const body = map.get(url);
    if (body instanceof Error) {
      throw body;
    }
    return { ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(body)) };
  };
}
 
/** Run the verified ranking with the given files. */
async function ranked(data, map, shown) {
  const calls = [];
  const result = await VerifiedRank.rank(data, {}, shown || page(), { fetcher: fetcherFor(map, calls), now: NOW });
  return { result: result, calls: calls };
}
 
test("compare: a matching offer, a changed price and a changed conditional offer", () => {
  const offer = PrivateOffers.read("thiramai", threeStores().offer_thiramai[0]).offer;
  const entry = published(threeStores().offer_thiramai[0]);
  assert.deepEqual(Verifier.compare(offer, entry), { status: "match" });
  const changed = Verifier.compare(offer, { ...entry, youPayINR: 18999, deliveryDays: 5 });
  assert.equal(changed.status, "mismatch");
  assert.deepEqual(changed.differences.map((item) => item.field), ["youPayINR", "deliveryDays"]);
  assert.deepEqual(changed.differences[0], { field: "youPayINR", offer: 17999, published: 18999 });
  const text = Verifier.compare(offer, { ...entry, conditionalOffers: ["Something else"] });
  assert.equal(text.differences[0].field, "conditional");
  assert.deepEqual(Verifier.compare(offer, undefined), { status: "missing" });
});
 
test("describe: both values are shown, in rupees and plain words", () => {
  const offer = PrivateOffers.read("valimai", threeStores().offer_valimai[0]).offer;
  const entry = published(threeStores().offer_valimai[0]);
  const text = Verifier.describe(Verifier.compare(offer, { ...entry, youPayINR: 19999, inStock: false }));
  assert.equal(text, "that does not match its published offers.json: price (offer ₹18,999, published ₹19,999); stock (offer in stock, published not in stock)");
  assert.equal(Verifier.describe({ status: "missing" }), "that is not listed in its published offers.json");
});
 
test("a store's published file is read from its own site, without cookies or a cached copy", async () => {
  const calls = [];
  const map = files(threeStores());
  const file = await Verifier.fetchPublished(STORES[0], { fetcher: fetcherFor(map, calls) });
  assert.equal(file.ok, true);
  assert.equal(file.byVariant.get(ID).youPayINR, 18999);
  assert.equal(calls[0].url, "http://127.0.0.1:8081/offers.json");
  assert.equal(calls[0].init.credentials, "omit");
  assert.equal(calls[0].init.cache, "no-store");
});
 
test("a file that cannot be used is reported in plain words and never throws", async () => {
  const good = files(threeStores());
  const url = Verifier.publishedUrl(STORES[0]);
  const cases = [
    [new Map(), /HTTP 404/],
    [new Map([[url, new Error("Failed to fetch")]]), /could not read it/],
    [new Map([[url, { store: { id: "thiramai" }, offers: [] }]]), /not this store's offers/],
    [new Map([[url, { store: { id: "valimai" } }]]), /not this store's offers/],
    [new Map([[url, null]]), /not this store's offers/],
  ];
  for (const [map, expected] of cases) {
    const file = await Verifier.fetchPublished(STORES[0], { fetcher: fetcherFor(map, []) });
    assert.equal(file.ok, false);
    assert.match(file.why, expected);
  }
  assert.equal((await Verifier.fetchPublished(STORES[0], { fetcher: fetcherFor(good, []) })).ok, true);
});
 
test("a store that never answers is given up on after the timeout", async () => {
  const never = () => new Promise(() => {});
  const started = Date.now();
  const file = await Verifier.fetchPublished(STORES[0], { fetcher: never, timeoutMs: 40 });
  assert.equal(file.ok, false);
  assert.match(file.why, /did not answer within/);
  assert.ok(Date.now() - started < 1000);
});
 
test("when every offer matches its published file, it ranks and says so", async () => {
  const shown = page();
  const { result, calls } = await ranked(threeStores(), files(threeStores()), shown);
  assert.equal(result.ok, true, result.reason);
  assert.deepEqual(result.ranking.map((row) => row.storeId), ["thiramai", "nermai", "valimai"]);
  assert.equal(calls.length, 3);
  assert.ok(result.ranking.every((row) => row.verification === "matches the store's published offers.json"));
  assert.match(shown.latest.verification, /^Checked against each store's published offers\.json at 12:41: 3 of 3 offers match\./);
  assert.match(shown.latest.verification, /no AI model read or retyped them/);
  assert.equal(shown.latest.verification, result.verification);
  assert.equal(shown.renders, 2, "The page shows the ranking, then the check.");
  assert.match(result.source, /compared with each store's published offers\.json/);
});
 
test("the verified ranking is the same as the unverified one, apart from the note", async () => {
  const verified = (await ranked(threeStores(), files(threeStores()))).result;
  const plain = PrivateOffers.rank(threeStores(), {}, page());
  assert.deepEqual(verified.ranking.map((row) => ({ ...row, verification: "" })), plain.ranking.map((row) => ({ ...row, verification: "" })));
  assert.equal(verified.summary, plain.summary);
});
 
test("an offer that disagrees with its published file is held back, named, and never ranked", async () => {
  const map = files(threeStores());
  map.get(Verifier.publishedUrl(STORES[1])).offers[0].youPayINR = 18999;
  const shown = page();
  const { result } = await ranked(threeStores(), map, shown);
  assert.equal(result.ok, true, result.reason);
  assert.deepEqual(result.ranking.map((row) => row.storeId), ["nermai", "valimai"]);
  assert.match(result.summary, /ThiramAI Electronics had an offer for orbix-nova-5g-8-128 that does not match its published offers\.json: price \(offer ₹17,999, published ₹18,999\), so it is not in this comparison\./);
  assert.doesNotMatch(result.summary, /gave no line/);
  assert.match(shown.latest.verification, /2 of 3 offers match, 1 held back because it does not match\./);
  assert.deepEqual(result.held, [{ storeId: "thiramai", variantId: ID, why: "that does not match its published offers.json: price (offer ₹17,999, published ₹18,999)" }]);
  assert.equal(shown.latest.summary, result.summary);
  assert.equal(shown.latest.missing[0].storeId, "thiramai");
});
 
test("an offer missing from the published file is held back too", async () => {
  const map = files(threeStores());
  map.get(Verifier.publishedUrl(STORES[2])).offers = [];
  const { result } = await ranked(threeStores(), map);
  assert.deepEqual(result.ranking.map((row) => row.storeId), ["thiramai", "valimai"]);
  assert.match(result.summary, /NermAI Electronics had an offer for orbix-nova-5g-8-128 that is not listed in its published offers\.json, so it is not in this comparison\./);
});
 
test("when every offer is held back there is nothing to rank, so it refuses and the page is unchanged", async () => {
  const data = threeStores();
  const map = files(data);
  for (const store of STORES) {
    map.get(Verifier.publishedUrl(store)).offers[0].deliveryDays = 9;
  }
  const shown = page();
  const { result } = await ranked(data, map, shown);
  assert.equal(result.ok, false);
  assert.match(result.reason, /Every offer was held back/);
  assert.match(result.reason, /delivery days \(offer 1, published 9\)/);
  assert.equal(shown.latest, null);
  assert.equal(shown.renders, 0);
});
 
test("a file that cannot be read does not block the ranking: that store is marked not checked", async () => {
  const map = files(threeStores());
  map.delete(Verifier.publishedUrl(STORES[0]));
  const shown = page();
  const { result } = await ranked(threeStores(), map, shown);
  assert.equal(result.ok, true, result.reason);
  assert.deepEqual(result.ranking.map((row) => row.storeId), ["thiramai", "nermai", "valimai"]);
  assert.equal(result.ranking.find((row) => row.storeId === "valimai").verification, "not checked: it answered HTTP 404");
  assert.equal(result.ranking.find((row) => row.storeId === "thiramai").verification, "matches the store's published offers.json");
  assert.match(shown.latest.verification, /2 of 3 offers match, 1 not checked \(ValimAI Electronics: it answered HTTP 404\)\./);
});
 
test("when no file can be read the note says nothing was verified", async () => {
  const shown = page();
  const { result } = await ranked(threeStores(), new Map(), shown);
  assert.equal(result.ok, true, result.reason);
  assert.equal(result.ranking.length, 3);
  assert.match(shown.latest.verification, /^Not independently verified: the published offers\.json could not be read for ValimAI Electronics \(it answered HTTP 404\); ThiramAI Electronics/);
  assert.ok(result.ranking.every((row) => row.verification.startsWith("not checked:")));
});
 
test("a store that answered with no offer or that was silent is handled as before", async () => {
  const data = threeStores();
  data.offer_nermai = [];
  delete data.offer_valimai;
  const { result } = await ranked(data, files(data));
  assert.deepEqual(result.ranking.map((row) => row.storeId), ["thiramai"]);
  assert.match(result.summary, /NermAI Electronics: Orbix Nova 5G \(8 GB RAM, 128 GB\) is not sold here\./);
  assert.match(result.summary, /ValimAI Electronics did not answer, so it is not in this comparison\./);
});
 
test("with no private offers it refuses exactly as the unverified ranking does", async () => {
  const shown = page();
  const calls = [];
  const result = await VerifiedRank.rank({}, {}, shown, { fetcher: fetcherFor(new Map(), calls), now: NOW });
  assert.equal(result.ok, false);
  assert.match(result.reason, /Ask the three stores first/);
  assert.equal(calls.length, 0, "It must not fetch a file when no offer has arrived.");
  assert.equal(shown.renders, 0);
  assert.equal((await VerifiedRank.rank(undefined, undefined, shown, {})).ok, false);
});
 
test("a fault inside the check falls back to the unverified ranking", async () => {
  const shown = page();
  const broken = { fetcher: () => { throw new Error("boom"); }, now: () => { throw new Error("clock"); } };
  const result = await VerifiedRank.rank(threeStores(), {}, shown, broken);
  assert.equal(result.ok, true, result.reason);
  assert.deepEqual(result.ranking.map((row) => row.storeId), ["thiramai", "nermai", "valimai"]);
  assert.match(result.verification, /Not independently verified yet/);
});
 
test("the note's clock shows the hour and minute of the check", () => {
  assert.equal(VerifiedRank.clock(new Date(2026, 11, 30, 9, 5)), "09:05");
  assert.equal(VerifiedRank.clock(new Date(2026, 11, 30, 23, 59)), "23:59");
});
