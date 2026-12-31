import { test } from "node:test";
import assert from "node:assert/strict";
import { Declined } from "../js/declined.js";
import { PrivateOffers } from "../js/private-offers.js";
import { Ranker } from "../js/rank.js";
 
test("a declined consent card is remembered by host; allowing later clears it", () => {
  Declined.clear();
  Declined.note({ peerOrigin: "127.0.0.1:8082" }, "decline");
  assert.ok(Declined.has("http://127.0.0.1:8082/"));
  Declined.note({ peerOrigin: "http://127.0.0.1:8082" }, "allow");
  assert.ok(!Declined.has("http://127.0.0.1:8082/"));
});
 
test("gather says 'declined' from the code's own record, whatever the model reports", () => {
  const real = Declined.has;
  Declined.has = () => true;
  try {
    const got = PrivateOffers.gather({}, { noAnswer: [] });
    assert.ok(got.noAnswer.length > 0);
    assert.ok(got.noAnswer.every((e) => e.reason === "declined"));
  } finally { Declined.has = real; Declined.clear(); }
});
 
test("a declined store is worded as the visitor's choice, a failed one as no answer", () => {
  assert.equal(Ranker.reasonText("declined"), "was not asked because you declined");
  assert.equal(Ranker.reasonText("failed"), "did not answer");
});
