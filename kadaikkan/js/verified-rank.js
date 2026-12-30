// Ranks the stores' private offers after checking each one against the store's published
// offers.json. An offer that disagrees with what its store publishes is held back and named,
// never ranked. If a store's file cannot be read, its offers are ranked and marked as not
// checked. Anything unexpected falls back to the unverified ranking. It touches no page
// elements.
import { PrivateOffers } from "./private-offers.js";
import { Ranker } from "./rank.js";
import { Verifier } from "./verify.js";
 
/**
 * Private-offer ranking with a check against the published files.
 */
export class VerifiedRank {
  /**
   * Show a time as hours and minutes on this computer's clock.
   *
   * :param date: The date.
   * :return: The time, such as "12:41".
   */
  static clock(date) {
    return String(date.getHours()).padStart(2, "0") + ":" + String(date.getMinutes()).padStart(2, "0");
  }
 
  /**
   * Write the note the page shows under the table.
   *
   * :param total: How many offers were checked or tried.
   * :param matched: How many match.
   * :param held: How many were held back.
   * :param unchecked: How many could not be checked.
   * :param unreadable: The stores whose file could not be read, with the reason.
   * :param time: The time of the check.
   * :return: The note.
   */
  static note(total, matched, held, unchecked, unreadable, time) {
    const ends = " The offers also came straight from each store's own code as numbers, and no AI model read or retyped them.";
    if (matched === 0 && held === 0) {
      const why = unreadable.map((item) => item.store + " (" + item.why + ")").join("; ");
      return "Not independently verified: the published offers.json could not be read for " + why + "." + ends;
    }
    let text = "Checked against each store's published offers.json at " + time + ": " + matched + " of " + total + " offers match";
    if (held > 0) {
      text += ", " + held + " held back because " + (held === 1 ? "it does" : "they do") + " not match";
    }
    if (unchecked > 0) {
      text += ", " + unchecked + " not checked (" + unreadable.map((item) => item.store + ": " + item.why).join("; ") + ")";
    }
    return text + "." + ends;
  }
 
  /**
   * Rank the stores' offers with the check. It never throws: it falls back to the
   * unverified ranking when anything unexpected happens.
   *
   * :param slyData: The private context this call may read, or undefined.
   * :param args: The call's arguments, which may be empty.
   * :param page: The page, with rankOffers(), renderResults() and the latest result.
   * :param options: fetcher, timeoutMs and now (a function that gives a Date), all optional.
   * :return: The ranking, or a refusal that changes nothing.
   */
  static async rank(slyData, args, page, options) {
    try {
      return await VerifiedRank.run(slyData, args, page, options || {});
    } catch (error) {
      return PrivateOffers.rank(slyData, args, page);
    }
  }
 
  /**
   * The ranking itself, as rank() calls it.
   *
   * :param slyData: The private context this call may read, or undefined.
   * :param args: The call's arguments, which may be empty.
   * :param page: The page.
   * :param options: fetcher, timeoutMs and now.
   * :return: The ranking, or a refusal.
   */
  static async run(slyData, args, page, options) {
    const arrived = PrivateOffers.keys().some((key) => slyData && Array.isArray(slyData[key]));
    if (!arrived) {
      return PrivateOffers.rank(slyData, args, page);
    }
    const got = PrivateOffers.gather(slyData, args);
    if (got.variantIds.length === 0 || got.variantIds.length > Ranker.MAX_VARIANTS) {
      return PrivateOffers.rank(slyData, args, page);
    }
    const checked = await Verifier.checkAll(got.answered, options);
    const offers = [];
    const notSold = [];
    const held = [];
    for (const item of got.answered) {
      const asked = new Set(item.offers.map((offer) => offer.variantId));
      for (const offer of item.offers) {
        const check = checked.results.get(item.store.id + "/" + offer.variantId);
        if (check.status === "mismatch" || check.status === "missing") {
          held.push({ storeId: item.store.id, store: item.store.name, variantId: offer.variantId, check: check });
        } else {
          offers.push(offer);
        }
      }
      for (const id of got.variantIds) {
        if (!asked.has(id)) {
          notSold.push({ storeId: item.store.id, variantId: id });
        }
      }
    }
    if (offers.length === 0 && held.length > 0) {
      return PrivateOffers.refusal("Every offer was held back because it does not match the store's published offers.json, so there is nothing to rank. " + held.map((item) => item.store + " has an offer for " + item.variantId + " " + Verifier.describe(item.check)).join(". ") + ".");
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
    VerifiedRank.apply(page, checked, held, got, (options.now || (() => new Date()))());
    const out = JSON.parse(JSON.stringify(page.latest));
    out.source = "private context from the stores' own code, compared with each store's published offers.json";
    if (held.length > 0) {
      out.held = held.map((item) => ({ storeId: item.storeId, variantId: item.variantId, why: Verifier.describe(item.check) }));
    }
    if (got.rejected.length > 0) {
      out.rejected = got.rejected;
    }
    return out;
  }
 
  /**
   * Put the check's outcome on the page's latest result: each row's status, the held offers
   * named in the summary, and the note.
   *
   * :param page: The page, with its latest result.
   * :param checked: The check's results.
   * :param held: The offers held back.
   * :param got: What the intake gathered.
   * :param date: The time of the check.
   */
  static apply(page, checked, held, got, date) {
    const latest = page.latest;
    let matched = 0;
    let unchecked = 0;
    let total = 0;
    for (const check of checked.results.values()) {
      total += 1;
      matched += check.status === "match" ? 1 : 0;
      unchecked += check.status === "unchecked" ? 1 : 0;
    }
    for (const row of [...latest.ranking, ...latest.unavailable]) {
      const check = checked.results.get(row.storeId + "/" + row.variantId);
      if (check && check.status === "match") {
        row.verification = "matches the store's published offers.json";
      } else if (check && check.status === "unchecked") {
        row.verification = "not checked: " + check.why;
      }
    }
    if (held.length > 0) {
      const byStore = new Map();
      for (const item of held) {
        const list = byStore.get(item.storeId) || [];
        list.push("had an offer for " + item.variantId + " " + Verifier.describe(item.check));
        byStore.set(item.storeId, list);
      }
      for (const [storeId, list] of byStore) {
        const why = list.join("; and ");
        const row = latest.missing.find((entry) => entry.storeId === storeId);
        if (row) {
          row.why = why;
        } else {
          const store = got.answered.find((item) => item.store.id === storeId).store;
          latest.missing.push({ storeId: storeId, store: store.name, website: store.website, why: why });
        }
      }
      latest.summary = Ranker.summary(latest.ranking, latest.highlights, latest.unavailable, latest.missing);
    }
    latest.verification = VerifiedRank.note(total, matched, held.length, unchecked, checked.unreadable, VerifiedRank.clock(date));
    if (typeof page.renderResults === "function") {
      page.renderResults();
    }
  }
}
