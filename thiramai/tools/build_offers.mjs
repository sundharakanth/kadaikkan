// Writes offers.json, the store's published offers, from js/store-data.js.
// Run from the store's folder after changing its data:  node tools/build_offers.mjs
// The tests fail when offers.json and the data differ.
import { writeFile } from "node:fs/promises";
import { Catalog } from "../js/catalog.js";

const target = new URL("../offers.json", import.meta.url);
await writeFile(target, `${JSON.stringify(Catalog.offersFile(), null, 2)}\n`, "utf8");
console.log(`Wrote ${target.pathname} with ${Catalog.offersFile().offers.length} offers.`);
