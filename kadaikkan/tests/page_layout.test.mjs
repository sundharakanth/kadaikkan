// The redesigned page keeps every element the scripts and runtime use, says Verify is

// built, and keeps the runtime's white text readable on the new colours.

import { test } from "node:test";

import assert from "node:assert/strict";

import { readFile } from "node:fs/promises";
 
const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
 
const IDS = ["agent-app", "assistant-heading", "assistant-status", "assistant", "demo-note",

  "hero-heading", "how-heading", "how", "results-heading", "results-notes", "results-status",

  "results-table", "results", "store-list", "stores-heading", "stores", "top"];
 
/**

* Relative luminance of a #rrggbb colour (WCAG 2).

*/

function luminance(hex) {

  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)

    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;

}
 
test("all 17 element IDs the scripts and runtime use are still on the page", () => {

  for (const id of IDS) {

    assert.ok(html.includes(`id="${id}"`), `index.html lost id="${id}".`);

  }

  for (const slot of ["header", "chat", "agents", "settings"]) {

    assert.ok(html.includes(`data-ns-slot="${slot}"`), `index.html lost the ${slot} slot.`);

  }

});
 
test("Verify is described as built, and the top bar has no Tamil word", () => {

  assert.ok(!html.includes("Coming next"));

  assert.ok(!html.includes("wordmark-tamil"));

  assert.ok(html.includes('Kadaikkan (<span lang="ta">கடைக்கண்</span>) is Tamil for a sideways glance.'));

});
 
test("white text on --ns-primary and --ns-accent has at least 4.5:1 contrast", () => {

  for (const name of ["--ns-primary", "--ns-accent"]) {

    const match = css.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`));

    assert.ok(match, `styles.css does not set ${name}.`);

    const ratio = 1.05 / (luminance(match[1]) + 0.05);

    assert.ok(ratio >= 4.5, `${name} ${match[1]} gives only ${ratio.toFixed(2)}:1 with white.`);

  }

});

 
