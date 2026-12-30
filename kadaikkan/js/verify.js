// Kadaikkan's check of the stores' offers against what each store publishes. Each store
// publishes its offers as offers.json on its own website. This module reads that file for
// every store that answered and compares each field the ranking uses with the offer the
// store's own code sent. A match shows that the offer was not changed on its way and agrees
// with what the store publishes. It does not show that a price is commercially true. It
// touches no page elements.
import { Ranker } from "./rank.js";
 
/**
 * Compares offers with the stores' published offers.json files.
 */
export class Verifier {
  /**
   * The longest to wait for one store's file, in milliseconds.
   */
  static TIMEOUT_MS = 4000;
 
  /**
   * The fields of an offer the ranking uses, and so the fields that must match.
   */
  static FIELDS = ["youPayINR", "deliveryFeeINR", "deliveryDays", "warrantyMonths", "inStock"];
 
  /**
   * What each compared field is called when a mismatch is described.
   */
  static LABELS = {
    youPayINR: "price",
    deliveryFeeINR: "delivery fee",
    deliveryDays: "delivery days",
    warrantyMonths: "warranty months",
    inStock: "stock",
    conditional: "conditional offers",
  };
 
  /**
   * The address of a store's published offers file.
   *
   * :param store: The store from the directory.
   * :return: The address.
   */
  static publishedUrl(store) {
    return new URL("offers.json", store.website).href;
  }
 
  /**
   * Join a list of conditional offers the way the intake does, so the two can be compared.
   *
   * :param list: The conditional offers, or anything else.
   * :return: One text, with the offers joined by " | " and cut at 300 characters.
   */
  static joinConditional(list) {
    return Array.isArray(list) ? list.filter((item) => typeof item === "string").join(" | ").slice(0, 300) : "";
  }
 
  /**
   * Read one store's published offers file.
   *
   * :param store: The store from the directory.
   * :param options: fetcher (a fetch function) and timeoutMs, both optional.
   * :return: {ok: true, byVariant} or {ok: false, why} in plain words. It never throws.
   */
  static async fetchPublished(store, options) {
    const given = options || {};
    const fetcher = given.fetcher || (typeof globalThis.fetch === "function" ? globalThis.fetch.bind(globalThis) : null);
    if (!fetcher) {
      return { ok: false, why: "this browser cannot fetch files" };
    }
    const ms = given.timeoutMs || Verifier.TIMEOUT_MS;
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    let timer = null;
    const timeout = new Promise((resolve) => {
      timer = setTimeout(() => {
        if (controller) {
          controller.abort();
        }
        resolve({ ok: false, why: "it did not answer within " + Math.round(ms / 1000) + " seconds" });
      }, ms);
    });
    const work = (async () => {
      try {
        const response = await fetcher(Verifier.publishedUrl(store), { cache: "no-store", credentials: "omit", signal: controller ? controller.signal : undefined });
        if (!response.ok) {
          return { ok: false, why: "it answered HTTP " + response.status };
        }
        const file = await response.json();
        if (!file || typeof file !== "object" || !file.store || file.store.id !== store.id || !Array.isArray(file.offers)) {
          return { ok: false, why: "the file is not this store's offers" };
        }
        const byVariant = new Map();
        for (const entry of file.offers) {
          if (entry && typeof entry.variantId === "string") {
            byVariant.set(entry.variantId, entry);
          }
        }
        return { ok: true, byVariant: byVariant };
      } catch (error) {
        return { ok: false, why: "the browser could not read it (the store is offline, or blocks other sites)" };
      }
    })();
    work.catch(() => null);
    const out = await Promise.race([work, timeout]);
    clearTimeout(timer);
    return out;
  }
 
  /**
   * Compare one offer with the matching entry of the store's published file.
   *
   * :param offer: The offer as the intake read it.
   * :param entry: The published entry for the same version, or undefined.
   * :return: {status: "match"}, {status: "missing"} or {status: "mismatch", differences}.
   */
  static compare(offer, entry) {
    if (!entry) {
      return { status: "missing" };
    }
    const differences = [];
    for (const field of Verifier.FIELDS) {
      if (entry[field] !== offer[field]) {
        differences.push({ field: field, offer: offer[field], published: entry[field] });
      }
    }
    const published = Verifier.joinConditional(entry.conditionalOffers);
    if (published !== offer.conditional) {
      differences.push({ field: "conditional", offer: offer.conditional, published: published });
    }
    return differences.length > 0 ? { status: "mismatch", differences: differences } : { status: "match" };
  }
 
  /**
   * Check every offer of every store that answered. The files are read together.
   *
   * :param answered: Each store with its offers, from PrivateOffers.gather().
   * :param options: fetcher and timeoutMs, both optional.
   * :return: results (by "storeId/variantId") and unreadable (the stores whose file could not be read).
   */
  static async checkAll(answered, options) {
    const files = await Promise.all(answered.map((item) => Verifier.fetchPublished(item.store, options)));
    const results = new Map();
    const unreadable = [];
    answered.forEach((item, index) => {
      const file = files[index];
      if (!file.ok) {
        unreadable.push({ storeId: item.store.id, store: item.store.name, why: file.why });
      }
      for (const offer of item.offers) {
        const key = item.store.id + "/" + offer.variantId;
        results.set(key, file.ok ? Verifier.compare(offer, file.byVariant.get(offer.variantId)) : { status: "unchecked", why: file.why });
      }
    });
    return { results: results, unreadable: unreadable };
  }
 
  /**
   * Show one compared value in plain words.
   *
   * :param field: The field.
   * :param value: Its value.
   * :return: The text.
   */
  static show(field, value) {
    if (field === "youPayINR" || field === "deliveryFeeINR") {
      return Number.isInteger(value) ? Ranker.money(value) : String(value);
    }
    if (field === "inStock") {
      return value === true ? "in stock" : value === false ? "not in stock" : String(value);
    }
    if (field === "conditional") {
      return value === "" ? "none" : "\"" + value + "\"";
    }
    return String(value);
  }
 
  /**
   * Describe how an offer differs from the published file, with both values.
   *
   * :param check: A mismatch or missing result.
   * :return: A phrase that says what does not match.
   */
  static describe(check) {
    if (check.status === "missing") {
      return "that is not listed in its published offers.json";
    }
    const parts = check.differences.map((item) => Verifier.LABELS[item.field] + " (offer " + Verifier.show(item.field, item.offer) + ", published " + Verifier.show(item.field, item.published) + ")");
    return "that does not match its published offers.json: " + parts.join("; ");
  }
}
