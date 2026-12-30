// Kadaikkan's ranking: plain code that ranks the offers the stores reported. The
// assistant passes the stores' OFFER lines in; it never ranks, adds or compares prices
// itself. This module touches no page elements.
import { PRODUCTS, STORES } from "./directory.js";

/**
 * Ranks store offers by the total a shopper pays, and notes the fastest delivery and the
 * longest warranty separately, so the cheapest offer is never presented as the only
 * thing that matters.
 */
export class Ranker {
  /**
   * The most variants one comparison may ask about.
   */
  static MAX_VARIANTS = 3;

  /**
   * Format whole rupees as the stores show them, such as "₹18,999".
   *
   * :param rupees: The amount in whole rupees.
   * :return: The formatted amount.
   */
  static money(rupees) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(rupees);
  }

  /**
   * Find a store by id.
   *
   * :param id: The store id.
   * :return: The store, or null.
   */
  static store(id) {
    return STORES.find((store) => store.id === id) || null;
  }

  /**
   * Find a product variant by id.
   *
   * :param id: The variant id.
   * :return: The product entry, or null.
   */
  static product(id) {
    return PRODUCTS.find((entry) => entry.variantId === id) || null;
  }

  /**
   * Build a refusal: nothing changed, and the reason says what to fix.
   *
   * :param reason: The message.
   * :param field: The input the message is about.
   * :return: The refusal.
   */
  static refusal(reason, field) {
    return { ok: false, reason: reason, field: field };
  }

  /**
   * Check the whole input before ranking anything.
   *
   * :param input: mode, variantIds, offers, notSold and noAnswer.
   * :return: A refusal, or null when the input is valid.
   */
  static check(input) {
    const ids = input.variantIds || [];
    if (ids.length === 0 || ids.length > Ranker.MAX_VARIANTS) {
      return Ranker.refusal(`Name 1 to ${Ranker.MAX_VARIANTS} variant ids.`, "variantIds");
    }
    if (new Set(ids).size !== ids.length) {
      return Ranker.refusal("Name each variant id only once.", "variantIds");
    }
    for (const id of ids) {
      if (Ranker.product(id) === null) {
        return Ranker.refusal(`No product has the variant id "${id}".`, "variantIds");
      }
    }
    if (input.mode === "exact" && ids.length !== 1) {
      return Ranker.refusal("An exact match compares one variant across stores. Use mode \"alternatives\" for several variants.", "mode");
    }
    const seen = new Set();
    const lines = [...(input.offers || []), ...(input.notSold || [])];
    for (const line of lines) {
      if (Ranker.store(line.storeId) === null) {
        return Ranker.refusal(`No participating store has the id "${line.storeId}".`, "storeId");
      }
      if (!ids.includes(line.variantId)) {
        return Ranker.refusal(`A line names ${line.variantId}, which this comparison did not ask about.`, "variantId");
      }
      const key = `${line.storeId}/${line.variantId}`;
      if (seen.has(key)) {
        return Ranker.refusal(`There are two lines for ${line.variantId} from ${line.storeId}. Give each store's line once.`, "offers");
      }
      seen.add(key);
    }
    for (const entry of input.noAnswer || []) {
      if (Ranker.store(entry.storeId) === null) {
        return Ranker.refusal(`No participating store has the id "${entry.storeId}".`, "storeId");
      }
    }
    return null;
  }

  /**
   * Rank the offers the stores reported, with every difference worked out here.
   *
   * :param input: mode ("exact" or "alternatives"), variantIds, offers (each with
   *   storeId, variantId, youPayINR, deliveryFeeINR, deliveryDays, warrantyMonths, inStock
   *   and conditional), notSold (storeId and variantId) and noAnswer (storeId and reason).
   * :return: {ok: true, ranking, unavailable, missing, highlights, summary, verification},
   *   or a refusal.
   */
  static rank(input) {
    const refused = Ranker.check(input);
    if (refused !== null) {
      return refused;
    }
    const eligible = [];
    const unavailable = [];
    for (const offer of input.offers || []) {
      const store = Ranker.store(offer.storeId);
      const product = Ranker.product(offer.variantId);
      const row = {
        storeId: store.id,
        store: store.name,
        website: store.website,
        variantId: product.variantId,
        product: product.product,
        variant: product.variant,
        youPayINR: offer.youPayINR,
        deliveryFeeINR: offer.deliveryFeeINR,
        totalPayableINR: offer.youPayINR + offer.deliveryFeeINR,
        deliveryDays: offer.deliveryDays,
        warrantyMonths: offer.warrantyMonths,
        conditional: (offer.conditional || "").trim() || "none",
        // Option C fills this in from each store's published offers.json.
        verification: "not checked",
      };
      if (offer.inStock) {
        eligible.push(row);
      } else {
        unavailable.push({ ...row, why: "out of stock" });
      }
    }
    for (const line of input.notSold || []) {
      const store = Ranker.store(line.storeId);
      const product = Ranker.product(line.variantId);
      unavailable.push({ storeId: store.id, store: store.name, website: store.website, variantId: product.variantId, product: product.product, variant: product.variant, why: "not sold here" });
    }
    // Cheapest total first; then faster delivery, longer warranty, then the directory's order.
    const order = (row) => STORES.findIndex((store) => store.id === row.storeId);
    eligible.sort((a, b) => a.totalPayableINR - b.totalPayableINR
      || a.deliveryDays - b.deliveryDays
      || b.warrantyMonths - a.warrantyMonths
      || order(a) - order(b));
    const best = eligible[0] || null;
    const ranking = eligible.map((row, index) => ({
      rank: index + 1,
      ...row,
      youPay: Ranker.money(row.youPayINR),
      totalPayable: Ranker.money(row.totalPayableINR),
      differenceINR: row.totalPayableINR - best.totalPayableINR,
      difference: index === 0 ? "Lowest total" : `${Ranker.money(row.totalPayableINR - best.totalPayableINR)} more`,
    }));
    const missing = Ranker.missing(input);
    const highlights = Ranker.highlights(ranking);
    return {
      ok: true,
      mode: input.mode,
      variantIds: input.variantIds.slice(),
      ranking: ranking,
      unavailable: unavailable,
      missing: missing,
      highlights: highlights,
      summary: Ranker.summary(ranking, highlights, unavailable, missing),
      priceNote: "Totals are what the store charges now, delivery included. Conditional offers, such as card or exchange offers, are listed but never taken off the total.",
      verification: "Not checked yet: prices are as each store's assistant reported them.",
    };
  }

  /**
   * Find the stores that gave no line for a variant and did not report that they could
   * not answer, so the summary says so instead of ranking as if they had.
   *
   * :param input: The ranking input.
   * :return: One entry per store that is missing, with what is missing.
   */
  static missing(input) {
    const noAnswer = new Map();
    for (const entry of input.noAnswer || []) {
      noAnswer.set(entry.storeId, entry.reason);
    }
    const covered = new Set();
    for (const line of [...(input.offers || []), ...(input.notSold || [])]) {
      covered.add(`${line.storeId}/${line.variantId}`);
    }
    const missing = [];
    for (const store of STORES) {
      if (noAnswer.has(store.id)) {
        missing.push({ storeId: store.id, store: store.name, website: store.website, why: Ranker.reasonText(noAnswer.get(store.id)) });
        continue;
      }
      const gaps = input.variantIds.filter((id) => !covered.has(`${store.id}/${id}`));
      if (gaps.length) {
        missing.push({ storeId: store.id, store: store.name, website: store.website, why: `gave no line for ${gaps.join(", ")}` });
      }
    }
    return missing;
  }

  /**
   * Say why a store did not answer, in plain words.
   *
   * :param reason: "declined", "failed" or "skipped".
   * :return: The words.
   */
  static reasonText(reason) {
    if (reason === "declined") {
      return "not asked: you declined to contact it";
    }
    if (reason === "skipped") {
      return "not asked: the assistant reached a limit";
    }
    return "did not answer";
  }

  /**
   * Pick the fastest delivery and the longest warranty among the ranked offers, besides
   * the lowest total, each with what it costs over the lowest.
   *
   * :param ranking: The ranked offers, cheapest first.
   * :return: lowestTotal, fastestDelivery and longestWarranty, each a row or null.
   */
  static highlights(ranking) {
    if (ranking.length === 0) {
      return { lowestTotal: null, fastestDelivery: null, longestWarranty: null };
    }
    let fastest = ranking[0];
    let longest = ranking[0];
    for (const row of ranking) {
      if (row.deliveryDays < fastest.deliveryDays) {
        fastest = row;
      }
      if (row.warrantyMonths > longest.warrantyMonths) {
        longest = row;
      }
    }
    const brief = (row) => ({ storeId: row.storeId, store: row.store, variantId: row.variantId, totalPayable: row.totalPayable, deliveryDays: row.deliveryDays, warrantyMonths: row.warrantyMonths, extraINR: row.differenceINR });
    return {
      lowestTotal: brief(ranking[0]),
      fastestDelivery: fastest.deliveryDays < ranking[0].deliveryDays ? brief(fastest) : null,
      longestWarranty: longest.warrantyMonths > ranking[0].warrantyMonths ? brief(longest) : null,
    };
  }

  /**
   * Write the result in a few plain sentences.
   *
   * :param ranking: The ranked offers.
   * :param highlights: From highlights().
   * :param unavailable: Offers out of stock or not sold.
   * :param missing: Stores with no answer.
   * :return: The summary.
   */
  static summary(ranking, highlights, unavailable, missing) {
    const parts = [];
    if (ranking.length === 0) {
      parts.push("No store has it in stock right now.");
    } else {
      const low = highlights.lowestTotal;
      const days = (n) => `${n} day${n === 1 ? "" : "s"}`;
      const product = ranking[0];
      parts.push(`Lowest total: ${low.store}, ${product.product} (${product.variant}), at ${low.totalPayable}, delivered in ${days(low.deliveryDays)} with a ${low.warrantyMonths}-month warranty.`);
      if (highlights.fastestDelivery) {
        const f = highlights.fastestDelivery;
        parts.push(`Fastest delivery: ${f.store}, in ${days(f.deliveryDays)}, for ${Ranker.money(f.extraINR)} more.`);
      }
      if (highlights.longestWarranty) {
        const w = highlights.longestWarranty;
        parts.push(`Longest warranty: ${w.store}, ${w.warrantyMonths} months, for ${Ranker.money(w.extraINR)} more.`);
      }
    }
    for (const row of unavailable) {
      parts.push(`${row.store}: ${row.product} (${row.variant}) is ${row.why}.`);
    }
    for (const row of missing) {
      parts.push(`${row.store} ${row.why}, so it is not in this comparison.`);
    }
    return parts.join(" ");
  }
}
