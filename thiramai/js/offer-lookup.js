// Finds the product versions a comparison site's request names, and builds this store's
// offers for them from the store's own data. It reads and changes no page, and it is the
// same in every Kadaikkan demo store: only store-data.js differs.
import { Catalog } from "./catalog.js";
 
/**
 * Turns a request such as "Orbix Nova 5G 8 GB RAM 128 GB" into this store's offers, in code.
 * No AI model reads or retypes a number: the offers go to the caller as private context.
 */
export class OfferLookup {
  /**
   * The most versions one request may name; more is too broad to compare.
   */
  static MAX_VARIANTS = 3;
 
  /**
   * The name and version of the offer record.
   */
  static SCHEMA = "kadaikkan-offer/1";
 
  /**
   * Split text into lowercase letters-and-digits words.
   *
   * :param text: The text.
   * :return: The words.
   */
  static words(text) {
    return String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
  }
 
  /**
   * Read the sizes a request gives: memory or storage in GB, and screen sizes in inches.
   *
   * :param text: The request.
   * :return: gb (each in GB) and inches.
   */
  static sizes(text) {
    const lower = String(text || "").toLowerCase();
    const gb = [];
    for (const found of lower.matchAll(/(\d+)\s*(gb|tb)\b/g)) {
      gb.push(Number(found[1]) * (found[2] === "tb" ? 1024 : 1));
    }
    const inches = [];
    for (const found of lower.matchAll(/(\d+)\s*[- ]?\s*(?:inch|inches)\b/g)) {
      inches.push(Number(found[1]));
    }
    for (const found of lower.matchAll(/(\d+)\s*"/g)) {
      inches.push(Number(found[1]));
    }
    return { gb: gb, inches: inches };
  }
 
  /**
   * Tell which of this store's versions the request names.
   *
   * :param request: The request text, with or without version ids.
   * :return: variantIds (this store's ids, at most MAX_VARIANTS) and a note for when none.
   */
  static match(request) {
    const text = String(request || "");
    const lower = text.toLowerCase();
    const exact = Catalog.variantIds().filter((id) => lower.includes(id));
    if (exact.length > 0) {
      return OfferLookup.limit(exact);
    }
    const tokens = new Set(OfferLookup.words(text));
    let products = Catalog.PRODUCTS.filter((product) => OfferLookup.words(product.name).every((word) => tokens.has(word)));
    if (products.length === 0) {
      // Without the brand: "Nova 5G" names the Orbix Nova 5G.
      products = Catalog.PRODUCTS.filter((product) => {
        const rest = OfferLookup.words(product.name).slice(1);
        return rest.length >= 2 && rest.every((word) => tokens.has(word));
      });
    }
    const sizes = OfferLookup.sizes(text);
    const ramAsked = sizes.gb.filter((value) => value <= 24);
    const storageAsked = sizes.gb.filter((value) => value >= 32);
    const bare = [...tokens].map(Number).filter((value) => Number.isInteger(value) && value >= 20 && value <= 100);
    const picked = [];
    for (const product of products) {
      for (const variant of product.variants) {
        const specs = Catalog.specs(variant.id);
        let fits = true;
        if (specs.ramGB !== undefined) {
          if (ramAsked.length > 0 && !ramAsked.includes(specs.ramGB)) fits = false;
          if (storageAsked.length > 0 && !storageAsked.includes(specs.storageGB)) fits = false;
        } else if (specs.screenInches !== undefined) {
          const asked = sizes.inches.length > 0 ? sizes.inches : bare;
          if (asked.length > 0 && !asked.includes(specs.screenInches)) fits = false;
        }
        if (fits) picked.push(variant.id);
      }
    }
    return OfferLookup.limit(picked);
  }
 
  /**
   * Refuse a list that is empty or too long to compare, with a note that says what to do.
   *
   * :param ids: The matched variant ids.
   * :return: variantIds and a note.
   */
  static limit(ids) {
    if (ids.length === 0) {
      return { variantIds: [], note: "No version named in the request is sold here." };
    }
    if (ids.length > OfferLookup.MAX_VARIANTS) {
      return { variantIds: [], note: "The request names " + ids.length + " versions here; name the memory and storage, or the screen size, to narrow it to " + OfferLookup.MAX_VARIANTS + " or fewer." };
    }
    return { variantIds: ids, note: "" };
  }
 
  /**
   * Build this store's offer records for some variant ids, with the numbers the store's own
   * data gives, the same fields as its published offers.json.
   *
   * :param variantIds: The variant ids.
   * :return: One record per id the store sells.
   */
  static offers(variantIds) {
    const file = Catalog.offersFile();
    const checkedAt = new Date().toISOString();
    return file.offers
      .filter((entry) => variantIds.includes(entry.variantId))
      .map((entry) => ({ schema: OfferLookup.SCHEMA, storeId: file.store.id, ...entry, checkedAt: checkedAt }));
  }
 
  /**
   * Answer a comparison site's request: the offers, and a short note for a model to relay.
   *
   * :param request: The request text.
   * :return: ok, prepared (how many), variantIds, note and offers.
   */
  static answer(request) {
    const found = OfferLookup.match(request);
    const offers = OfferLookup.offers(found.variantIds);
    const note = offers.length > 0
      ? "Offer prepared for " + offers.length + " version" + (offers.length === 1 ? "" : "s") + "."
      : found.note;
    return { ok: true, prepared: offers.length, variantIds: found.variantIds, note: note, offers: offers };
  }
}
