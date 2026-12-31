// Checks the store's get_offer: the store's own code matches a request to its versions and
// builds the offers, the numbers equal its catalogue, and the shared action keeps every
// price out of what an AI model reads. These tests use no model and no page.
import assert from "node:assert/strict";
import test from "node:test";
import { Catalog } from "../js/catalog.js";
import { OfferLookup } from "../js/offer-lookup.js";
 
const bridge = await import("../bridge/bridge-actions.js");
const shared = new Map();
await bridge.registerActions({ register: (definition) => shared.set(definition.name, definition) });
const KEY = "offer_" + Catalog.STORE.id;
 
test("the request's own words pick the versions, in code", () => {
  const cases = [
    ["orbix-nova-5g-8-128", ["orbix-nova-5g-8-128"]],
    ["Kadaikkan requests offers for: Orbix Nova 5G 8 GB RAM 128 GB", ["orbix-nova-5g-8-128"]],
    ["Kadaikkan asks for OFFER lines for: Orbix Nova 5G 8 GB RAM 128 GB", ["orbix-nova-5g-8-128"]],
    ["Compare Orbix Nova 5G 8GB 128GB phone across all stores", ["orbix-nova-5g-8-128"]],
    ["Orbix Nova 5G", ["orbix-nova-5g-8-128", "orbix-nova-5g-8-256"]],
    ["Nova 5G 256 GB", ["orbix-nova-5g-8-256"]],
    ["Lumora QLED TV 55-inch", ["lumora-qled-55"]],
    ["Aruvi 4K UHD TV 55 inch", ["aruvi-4k-55"]],
    ["Aruvi Smart TV 43", ["aruvi-smart-43"]],
    ["Vela S3 6 GB 128 GB", ["vela-s3-6-128"]],
  ];
  for (const [request, expected] of cases) {
    assert.deepEqual(OfferLookup.answer(request).variantIds, expected, request);
  }
});
 
test("a request the store cannot match gets no offers and a plain note", () => {
  for (const request of ["iPhone 17 256 GB", "hello", ""]) {
    const answer = OfferLookup.answer(request);
    assert.equal(answer.prepared, 0, request);
    assert.deepEqual(answer.offers, []);
    assert.equal(answer.note, "No version named in the request is sold here.");
  }
});
 
test("a request that names too many versions is refused with a hint, not cut short", () => {
  const answer = OfferLookup.answer("Vela S3, Aruvi Smart TV and Orbix Nova 5G");
  assert.equal(answer.prepared, 0);
  assert.match(answer.note, /name the memory and storage, or the screen size, to narrow it/);
});
 
test("the offers carry the store's own numbers, the same as its offers.json", () => {
  const answer = OfferLookup.answer("Orbix Nova 5G");
  assert.equal(answer.prepared, 2);
  const published = Catalog.offersFile().offers;
  for (const offer of answer.offers) {
    assert.equal(offer.schema, "kadaikkan-offer/1");
    assert.equal(offer.storeId, Catalog.STORE.id);
    const found = Catalog.find(offer.variantId);
    assert.equal(offer.youPayINR, found.variant.price - found.variant.instantDiscount);
    assert.equal(offer.totalPayableINR, offer.youPayINR + offer.deliveryFeeINR);
    assert.ok(Number.isInteger(offer.deliveryDays) && Number.isInteger(offer.warrantyMonths));
    assert.match(offer.checkedAt, /^\d{4}-\d{2}-\d{2}T/);
    const { schema, storeId, checkedAt, ...rest } = offer;
    assert.deepEqual(rest, published.find((entry) => entry.variantId === offer.variantId));
  }
});
 
test("a version that is out of stock still gets its offer, marked not in stock", () => {
  const empty = [];
  for (const product of Catalog.PRODUCTS) {
    for (const variant of product.variants) {
      if (variant.stock === 0) empty.push(variant.id);
    }
  }
  assert.ok(empty.length > 0, "Every demo store has at least one version out of stock.");
  const answer = OfferLookup.answer(empty[0]);
  assert.equal(answer.offers[0].inStock, false);
});
 
test("get_offer is a read that only the bridge shares, and writes only this store's key", () => {
  const definition = shared.get("get_offer");
  assert.ok(definition, "The bridge does not share get_offer.");
  assert.equal(definition.effect, "read");
  assert.equal(definition.availability, "bridge");
  assert.deepEqual(definition.slyData, { writes: [KEY] });
  assert.deepEqual(definition.inputSchema.required, ["request"]);
});
 
test("what an AI model reads has no price: the offers go in private context", async () => {
  const definition = shared.get("get_offer");
  const result = await definition.execute({ request: "Kadaikkan requests offers for: Orbix Nova 5G 8 GB RAM 128 GB" });
  const visible = { ...result };
  delete visible.sly_data;
  const text = JSON.stringify(visible);
  assert.ok(!text.includes("₹"), text);
  assert.ok(!/\d{4,}/.test(text), text);
  assert.equal(visible.prepared, 1);
  assert.deepEqual(Object.keys(result.sly_data), [KEY]);
  assert.ok(Number.isInteger(result.sly_data[KEY][0].youPayINR));
});
