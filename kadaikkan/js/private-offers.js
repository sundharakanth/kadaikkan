// Kadaikkan's intake of the stores' private offers. Each store's own code builds its offer
// as numbers and sends it here as private context (sly_data), so no AI model reads or
// retypes a price. This module checks every record, turns the valid ones into the lines
// Ranker.rank() takes, and names any store that sent nothing usable. It touches no page
// elements.
import { Declined } from "./declined.js";
import { PRODUCTS, STORES } from "./directory.js";
import { Ranker } from "./rank.js";
 
/**
 * Reads the stores' private offers and ranks them with the page's own ranking.
 */
export class PrivateOffers {
  /**
   * What the page says about these prices: where they came from, and that nothing checked
   * them against independent evidence.
   */
  static VERIFICATION = "Not independently verified yet: these offers came straight from each store's own code as numbers, and no AI model read or retyped them.";
 
  /**
   * The private-context key a store writes its offers under.
   *
   * :param storeId: The store id.
   * :return: The key.
   */
  static key(storeId) {
    return "offer_" + storeId;
  }
 
  /**
   * Every key Kadaikkan accepts, one per participating store.
   *
   * :return: The keys, in the directory's order.
   */
  static keys() {
    return STORES.map((store) => PrivateOffers.key(store.id));
  }
 
  /**
   * Tell whether a value is a whole number from 0 to a limit.
   *
   * :param value: The value.
   * :param max: The largest allowed.
   * :return: True when it is.
   */
  static whole(value, max) {
    return Number.isInteger(value) && value >= 0 && value <= max;
  }
 
  /**
   * Check one record a store sent and turn it into the line the ranking takes.
   *
   * :param storeId: The store whose key the record came under.
   * :param entry: The record.
   * :return: {offer} when it is valid, or {why} in plain words when it is not.
   */
  static read(storeId, entry) {
    if (entry === null || typeof entry !== "object") {
      return { why: "it sent something that is not an offer" };
    }
    if (entry.storeId !== storeId) {
      return { why: "an offer names another store" };
    }
    if (!PRODUCTS.some((product) => product.variantId === entry.variantId)) {
      return { why: "an offer names a version Kadaikkan does not list" };
    }
    if (!PrivateOffers.whole(entry.youPayINR, 10000000) || !PrivateOffers.whole(entry.deliveryFeeINR, 100000)
      || !PrivateOffers.whole(entry.deliveryDays, 60) || !PrivateOffers.whole(entry.warrantyMonths, 120)) {
      return { why: "an offer has an amount that is not a whole number in range" };
    }
    if (typeof entry.inStock !== "boolean") {
      return { why: "an offer does not say whether it is in stock" };
    }
    if (entry.totalPayableINR !== undefined && entry.totalPayableINR !== entry.youPayINR + entry.deliveryFeeINR) {
      return { why: "an offer's total does not add up" };
    }
    const joined = Array.isArray(entry.conditionalOffers)
      ? entry.conditionalOffers.filter((item) => typeof item === "string").join(" | ")
      : "";
    return {
      offer: {
        storeId: storeId,
        variantId: entry.variantId,
        youPayINR: entry.youPayINR,
        deliveryFeeINR: entry.deliveryFeeINR,
        deliveryDays: entry.deliveryDays,
        warrantyMonths: entry.warrantyMonths,
        inStock: entry.inStock,
        conditional: joined.slice(0, 300),
      },
    };
  }
 
  /**
   * Go through every store's private offers.
   *
   * :param slyData: The private context this call may read, or undefined.
   * :param args: The call's arguments; only noAnswer is used, to say a store was declined.
   * :return: answered (each store with its valid offers), noAnswer, rejected and variantIds.
   */
  static gather(slyData, args) {
    const declared = new Map();
    for (const entry of (args && args.noAnswer) || []) {
      declared.set(entry.storeId, entry.reason);
    }
    const answered = [];
    const noAnswer = [];
    const rejected = [];
    for (const store of STORES) {
      const list = slyData ? slyData[PrivateOffers.key(store.id)] : undefined;
      if (!Array.isArray(list)) {
        noAnswer.push({ storeId: store.id, reason: Declined.has(store.website) ? "declined" : (declared.get(store.id) || "failed") });
        continue;
      }
      const good = [];
      const seen = new Set();
      for (const entry of list) {
        const read = PrivateOffers.read(store.id, entry);
        if (!read.offer) {
          rejected.push({ storeId: store.id, why: read.why });
          continue;
        }
        if (seen.has(read.offer.variantId)) {
          rejected.push({ storeId: store.id, why: "a second offer for " + read.offer.variantId + " was ignored" });
          continue;
        }
        seen.add(read.offer.variantId);
        good.push(read.offer);
      }
      if (list.length > 0 && good.length === 0) {
        noAnswer.push({ storeId: store.id, reason: "failed" });
        continue;
      }
      answered.push({ store: store, offers: good });
    }
    const wanted = new Set();
    for (const item of answered) {
      for (const offer of item.offers) {
        wanted.add(offer.variantId);
      }
    }
    const variantIds = PRODUCTS.map((product) => product.variantId).filter((id) => wanted.has(id));
    return { answered: answered, noAnswer: noAnswer, rejected: rejected, variantIds: variantIds };
  }
 
  /**
   * Build a refusal: nothing changed, and the reason says what to do.
   *
   * :param reason: The message.
   * :return: The refusal.
   */
  static refusal(reason) {
    return { ok: false, reason: reason, field: "offers" };
  }
 
  /**
   * Rank the stores' offers. The offers arrive as private context; lines the model passes in
   * are still accepted, for a store that answers in OFFER lines.
   *
   * :param slyData: The private context this call may read, or undefined.
   * :param args: The call's arguments, which may be empty.
   * :param page: The page, with rankOffers() and the latest result.
   * :return: The ranking, or a refusal that changes nothing.
   */
  static rank(slyData, args, page) {
    const given = args || {};
    const arrived = PrivateOffers.keys().some((key) => slyData && Array.isArray(slyData[key]));
    if (!arrived) {
      if (given.mode && Array.isArray(given.variantIds) && Array.isArray(given.offers)) {
        return page.rankOffers(given);
      }
      return PrivateOffers.refusal("No store's offers have arrived. Ask the three stores first, then call this with no arguments.");
    }
    const got = PrivateOffers.gather(slyData, given);
    if (got.variantIds.length === 0) {
      return PrivateOffers.refusal("None of the stores that answered has an offer for what was asked, or the request was too broad. Ask again with the product name and its memory and storage, or screen size.");
    }
    if (got.variantIds.length > Ranker.MAX_VARIANTS) {
      return PrivateOffers.refusal("The offers cover " + got.variantIds.length + " versions, and no more than " + Ranker.MAX_VARIANTS + " can be compared at once. Ask again naming the memory and storage, or the screen size.");
    }
    const offers = [];
    const notSold = [];
    for (const item of got.answered) {
      const has = new Set(item.offers.map((offer) => offer.variantId));
      offers.push(...item.offers);
      for (const id of got.variantIds) {
        if (!has.has(id)) {
          notSold.push({ storeId: item.store.id, variantId: id });
        }
      }
    }
    const result = page.rankOffers({
      mode: got.variantIds.length === 1 ? "exact" : "alternatives",
      variantIds: got.variantIds,
      offers: offers,
      notSold: notSold,
      noAnswer: got.noAnswer,
    });
    if (!result.ok) {
      return result;
    }
    if (page.latest) {
      page.latest.verification = PrivateOffers.VERIFICATION;
      if (typeof page.renderResults === "function") {
        page.renderResults();
      }
    }
    const out = { ...result, verification: PrivateOffers.VERIFICATION, source: "private context from the stores' own code" };
    if (got.rejected.length > 0) {
      out.rejected = got.rejected;
    }
    return out;
  }
}
