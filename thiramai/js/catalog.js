// The catalogue's rules: prices, look-ups and comparisons. This file is the same in every
// Kadaikkan demo store; each store's own data is in store-data.js.
// The page (script.js) and the action bridge (bridge/bridge-actions.js) both read this
// module, so it touches no page elements.
import { FACTS, PRODUCTS, STORE } from "./store-data.js";

/**
 * The store's catalogue, facts and pricing rules, as plain data and pure functions.
 */
export class Catalog {
  /**
   * The store's identity and its texts.
   */
  static STORE = STORE;

  /**
   * The products, each with its variants.
   */
  static PRODUCTS = PRODUCTS;

  /**
   * The store's facts by topic.
   */
  static FACTS = FACTS;

  /**
   * The most units of one variant a visitor may order.
   */
  static MAX_PER_VARIANT = STORE.maxPerVariant;

  /**
   * Each variant's specifications as numbers and names, so a comparison never has to
   * read them out of a label. These are facts about the product, the same in every
   * store, so they live here with the shared rules.
   */
  static SPECS = {
    "orbix-nova-5g-8-128": { ramGB: 8, storageGB: 128 },
    "orbix-nova-5g-8-256": { ramGB: 8, storageGB: 256 },
    "orbix-nova-pro-12-256": { ramGB: 12, storageGB: 256 },
    "orbix-nova-pro-12-512": { ramGB: 12, storageGB: 512 },
    "vela-s3-6-128": { ramGB: 6, storageGB: 128 },
    "vela-s3-8-128": { ramGB: 8, storageGB: 128 },
    "vela-edge-12-256": { ramGB: 12, storageGB: 256 },
    "aruvi-smart-32": { screenInches: 32, resolution: "HD Ready", panel: "LED" },
    "aruvi-smart-43": { screenInches: 43, resolution: "Full HD", panel: "LED" },
    "aruvi-4k-55": { screenInches: 55, resolution: "4K UHD", panel: "LED" },
    "lumora-4k-43": { screenInches: 43, resolution: "4K UHD", panel: "LED" },
    "lumora-qled-55": { screenInches: 55, resolution: "4K UHD", panel: "QLED" },
    "lumora-qled-65": { screenInches: 65, resolution: "4K UHD", panel: "QLED" },
  };

  /**
   * The fewest and most variants one comparison takes.
   */
  static COMPARE_MIN = 2;
  static COMPARE_MAX = 4;

  /**
   * Format whole rupees the way the page shows them, such as "₹18,999".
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
   * Find a variant and the product it belongs to.
   *
   * :param variantId: The variant id.
   * :return: {product, variant}, or null when no variant has that id.
   */
  static find(variantId) {
    for (const product of Catalog.PRODUCTS) {
      for (const variant of product.variants) {
        if (variant.id === variantId) {
          return { product: product, variant: variant };
        }
      }
    }
    return null;
  }

  /**
   * List every variant id, for the assistant's action schemas.
   *
   * :return: The ids in catalogue order.
   */
  static variantIds() {
    const ids = [];
    for (const product of Catalog.PRODUCTS) {
      for (const variant of product.variants) {
        ids.push(variant.id);
      }
    }
    return ids;
  }

  /**
   * The price a visitor pays for one unit: the price less any instant discount.
   *
   * :param variant: The variant.
   * :return: The amount in whole rupees.
   */
  static unitPrice(variant) {
    return variant.price - variant.instantDiscount;
  }

  /**
   * Tell whether the MRP is above what the visitor pays, so the page shows it struck out.
   *
   * :param variant: The variant.
   * :return: True when the MRP is higher.
   */
  static showsMrp(variant) {
    return variant.mrp > Catalog.unitPrice(variant);
  }

  /**
   * Copy a variant's structured specifications.
   *
   * :param variantId: The variant id.
   * :return: The specifications, or an empty object when none are listed.
   */
  static specs(variantId) {
    return { ...(Catalog.SPECS[variantId] || {}) };
  }

  /**
   * Describe the store: its id and name, and where its page and agent network are.
   *
   * :param siteUrl: The address of the folder that holds the store's page.
   * :return: The store's id, name, website, network URL and currency.
   */
  static storeInfo(siteUrl) {
    return {
      id: Catalog.STORE.id,
      name: Catalog.STORE.name,
      website: siteUrl,
      network: new URL(Catalog.STORE.network, siteUrl).href,
      currency: "INR",
    };
  }

  /**
   * Work out one variant's amounts as numbers, in whole rupees.
   *
   * :param variant: The variant.
   * :return: The price, MRP, instant discount, what a shopper pays, the delivery fee and
   *   the total payable for one unit.
   */
  static amounts(variant) {
    const pay = Catalog.unitPrice(variant);
    return {
      priceINR: variant.price,
      mrpINR: variant.mrp,
      instantDiscountINR: variant.instantDiscount,
      youPayINR: pay,
      deliveryFeeINR: Catalog.STORE.deliveryFeeINR,
      totalPayableINR: pay + Catalog.STORE.deliveryFeeINR,
    };
  }

  /**
   * Describe the catalogue as plain JSON: amounts as the page shows them and as numbers,
   * and each variant's structured specifications.
   *
   * :return: One entry per product, each with its variants.
   */
  static catalogState() {
    const products = [];
    for (const product of Catalog.PRODUCTS) {
      const variants = [];
      for (const variant of product.variants) {
        variants.push({
          id: variant.id,
          label: variant.label,
          price: Catalog.money(variant.price),
          mrp: Catalog.money(variant.mrp),
          instantDiscount: variant.instantDiscount ? Catalog.money(variant.instantDiscount) : "none",
          youPay: Catalog.money(Catalog.unitPrice(variant)),
          ...Catalog.amounts(variant),
          specs: Catalog.specs(variant.id),
          otherOffers: variant.otherOffers.slice(),
          inStock: variant.stock > 0,
          unitsInStock: variant.stock,
          deliveryDays: variant.deliveryDays,
        });
      }
      products.push({
        id: product.id,
        category: product.category === "tv" ? "TV" : "Phone",
        brand: product.brand,
        name: product.name,
        highlights: product.highlights,
        colours: product.colours.slice(),
        warrantyMonths: product.warrantyMonths,
        variants: variants,
      });
    }
    return products;
  }

  /**
   * Copy the store's facts.
   *
   * :return: The facts by topic.
   */
  static facts() {
    return { ...Catalog.FACTS };
  }

  /**
   * Build the store's published offers file, offers.json: one record per variant, with
   * the same fields and numbers the store's agent reports. A comparison site can read it
   * straight from this site and check that no AI step changed a number on the way.
   *
   * :return: The file's content.
   */
  static offersFile() {
    const offers = [];
    for (const product of Catalog.PRODUCTS) {
      for (const variant of product.variants) {
        offers.push({
          variantId: variant.id,
          productId: product.id,
          product: product.name,
          variant: variant.label,
          specs: Catalog.specs(variant.id),
          ...Catalog.amounts(variant),
          inStock: variant.stock > 0,
          deliveryDays: variant.deliveryDays,
          warrantyMonths: product.warrantyMonths,
          conditionalOffers: variant.otherOffers.slice(),
        });
      }
    }
    return {
      version: 1,
      store: {
        id: Catalog.STORE.id,
        name: Catalog.STORE.name,
        network: Catalog.STORE.network,
        currency: "INR",
      },
      note: "Sample data for a fictional demo store. Built from js/store-data.js by tools/build_offers.mjs; do not edit by hand.",
      offers: offers,
    };
  }

  /**
   * Compare 2 to 4 variants side by side, with every difference worked out here, so no
   * one has to do the arithmetic. It changes nothing.
   *
   * :param variantIds: The variant ids, each once.
   * :param dayFor: A function that turns delivery days into {date, day} from today.
   * :return: {ok: true, store, columns, rows, cheapest, summary}, or a refusal.
   */
  static compare(variantIds, dayFor) {
    if (!Array.isArray(variantIds) || variantIds.length < Catalog.COMPARE_MIN || variantIds.length > Catalog.COMPARE_MAX) {
      return { ok: false, reason: `Pick ${Catalog.COMPARE_MIN} to ${Catalog.COMPARE_MAX} versions to compare.`, field: "variantIds" };
    }
    const picked = [];
    const seen = new Set();
    for (const id of variantIds) {
      const found = Catalog.find(id);
      if (found === null) {
        return { ok: false, reason: `The store has no product version with the id "${id}".`, field: "variantIds" };
      }
      if (seen.has(id)) {
        return { ok: false, reason: "List each version only once.", field: "variantIds" };
      }
      seen.add(id);
      picked.push(found);
    }
    let cheapest = picked[0];
    let longest = picked[0];
    let fastest = picked[0];
    for (const entry of picked) {
      if (Catalog.unitPrice(entry.variant) < Catalog.unitPrice(cheapest.variant)) {
        cheapest = entry;
      }
      if (entry.product.warrantyMonths > longest.product.warrantyMonths) {
        longest = entry;
      }
      if (entry.variant.stock > 0 && (fastest.variant.stock === 0 || entry.variant.deliveryDays < fastest.variant.deliveryDays)) {
        fastest = entry;
      }
    }
    const columns = [];
    const numbers = [];
    const rows = {
      product: [],
      version: [],
      category: [],
      highlights: [],
      youPay: [],
      priceDifference: [],
      mrp: [],
      instantDiscount: [],
      otherOffers: [],
      stock: [],
      deliveryBy: [],
      warranty: [],
      colours: [],
    };
    for (const entry of picked) {
      const pay = Catalog.unitPrice(entry.variant);
      const gap = pay - Catalog.unitPrice(cheapest.variant);
      columns.push(entry.variant.id);
      numbers.push({
        variantId: entry.variant.id,
        ...Catalog.amounts(entry.variant),
        priceDifferenceINR: gap,
        inStock: entry.variant.stock > 0,
        deliveryDays: entry.variant.deliveryDays,
        warrantyMonths: entry.product.warrantyMonths,
        specs: Catalog.specs(entry.variant.id),
      });
      rows.product.push(entry.product.name);
      rows.version.push(entry.variant.label);
      rows.category.push(entry.product.category === "tv" ? "TV" : "Phone");
      rows.highlights.push(entry.product.highlights);
      rows.youPay.push(Catalog.money(pay));
      rows.priceDifference.push(gap === 0 ? "Lowest price" : `${Catalog.money(gap)} more`);
      rows.mrp.push(Catalog.money(entry.variant.mrp));
      rows.instantDiscount.push(entry.variant.instantDiscount ? Catalog.money(entry.variant.instantDiscount) : "None");
      rows.otherOffers.push(entry.variant.otherOffers.length ? entry.variant.otherOffers.join(" ") : "None");
      rows.stock.push(entry.variant.stock > 0 ? "In stock" : "Out of stock");
      rows.deliveryBy.push(entry.variant.stock > 0 ? dayFor(entry.variant.deliveryDays).day : "Not available");
      rows.warranty.push(`${entry.product.warrantyMonths} months`);
      rows.colours.push(entry.product.colours.join(", "));
    }
    const name = (entry) => `${entry.product.name} (${entry.variant.label})`;
    const summary = [`Lowest price: ${name(cheapest)} at ${Catalog.money(Catalog.unitPrice(cheapest.variant))}.`];
    if (longest.product.warrantyMonths > cheapest.product.warrantyMonths) {
      summary.push(`Longest warranty: ${name(longest)}, ${longest.product.warrantyMonths} months.`);
    }
    if (fastest !== cheapest && fastest.variant.stock > 0 && fastest.variant.deliveryDays < cheapest.variant.deliveryDays) {
      summary.push(`Fastest delivery: ${name(fastest)}.`);
    }
    if (cheapest.variant.stock === 0) {
      summary.push(`The lowest-priced version is out of stock.`);
    }
    return {
      ok: true,
      store: Catalog.STORE.name,
      columns: columns,
      rows: rows,
      numbers: numbers,
      cheapest: cheapest.variant.id,
      summary: summary.join(" "),
    };
  }
}
