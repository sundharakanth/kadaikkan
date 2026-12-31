// The "What was shared" card says only what the consent step knows, and never invents a field.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { AssistantMount } from "../site.js";

const INFO = { label: "ThiramAI Electronics", host: "127.0.0.1:8082", request: "Kadaikkan requests offers for: orbix-nova-5g-8-128" };

test("an allowed call shows the store, its address and the exact request", () => {
  const card = AssistantMount.sharedSummary(INFO, "allow");
  assert.equal(card.title, "What was shared with ThiramAI Electronics");
  assert.deepEqual(card.rows[0], ["Store", "ThiramAI Electronics (127.0.0.1:8082)"]);
  assert.deepEqual(card.rows[1], ["Sent", INFO.request]);
});

test("a declined call says nothing was sent", () => {
  const card = AssistantMount.sharedSummary(INFO, "decline");
  assert.deepEqual(card.rows[1], ["Sent", "Nothing. You declined."]);
});

test("always-allow says later requests show no new card", () => {
  const card = AssistantMount.sharedSummary(INFO, "always");
  assert.ok(card.rows.some(([label]) => label === "Later requests"));
  assert.ok(!AssistantMount.sharedSummary(INFO, "allow").rows.some(([label]) => label === "Later requests"));
});

test("missing fields are never invented", () => {
  const card = AssistantMount.sharedSummary({ peerOrigin: "http://127.0.0.1:8083" }, "allow");
  assert.deepEqual(card.rows[0], ["Store", "http://127.0.0.1:8083"]);
  assert.deepEqual(card.rows[1], ["Sent", "The request shown on the card above"]);
});

test("the page has no personal-data form, so the card's claim holds", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(!/<input|<form|type="email"|type="tel"/i.test(html), "index.html now has a form or input.");
});

test("the card reads the runtime's own field names: peerLabel, peerOrigin, requestText", () => {
  const info = { peerLabel: "NermAI Electronics", peerOrigin: "http://127.0.0.1:8083", requestText: "Kadaikkan requests offers for: orbix-nova-5g-8-128" };
  const card = AssistantMount.sharedSummary(info, "allow");
  assert.equal(card.title, "What was shared with NermAI Electronics");
  assert.deepEqual(card.rows[0], ["Store", "NermAI Electronics (http://127.0.0.1:8083)"]);
  assert.deepEqual(card.rows[1], ["Sent", info.requestText]);
});

test("the card makes no broad claim about personal data", () => {
  const card = AssistantMount.sharedSummary({ peerLabel: "ValimAI Electronics", peerOrigin: "http://127.0.0.1:8081", requestText: "x" }, "allow");
  assert.ok(!card.rows.some(([l]) => /name, address, phone/i.test(l)));
  assert.ok(card.rows.some(([l]) => l === "Checkout details"));
});

test("the stand-in model is never called a real LLM", async () => {
  const ui = await readFile(new URL("../runtime/ui.js", import.meta.url), "utf8");
  assert.ok(ui.includes('m === "stand-in" ? "● Test model (not AI)"'), "badge guard missing");
});

test("a declined card has no checkout row, since nothing was sent", () => {
  const info = { peerLabel: "ThiramAI Electronics", peerOrigin: "http://127.0.0.1:8082", requestText: "x" };
  assert.ok(!AssistantMount.sharedSummary(info, "decline").rows.some(([l]) => l === "Checkout details"));
  assert.ok(AssistantMount.sharedSummary(info, "allow").rows.some(([l]) => l === "Checkout details"));
});
