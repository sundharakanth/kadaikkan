// The actions the store shares with other agent sites, through its action bridge.
// The build names this file in bridge/agent-manifest.json. When another site's assistant
// calls this site, the bridge loads it in a hidden frame on this site's origin, which has
// no page. Only the names in the manifest's "actions.agentTools" reach a partner's agents.
// It imports only the catalogue module, which reads and changes no page.
import { Catalog } from "../js/catalog.js";
// The offer lookup also reads only the catalogue.
import { OfferLookup } from "../js/offer-lookup.js";

/**
 * Shares the store's public catalogue and facts with the agent sites that call its network.
 *
 * The read runs here, in a hidden frame on this site's origin, with this site's own data.
 * It cannot see the page or what one visitor did on it, such as a cart or an order.
 */
class BridgeActions {
  /**
   * Every site on the web. The shared read returns only what the public page shows: the
   * catalogue, prices, stock and the store's facts, so any comparison assistant may use it.
   */
  static EVERY_SITE = ["*"];

  /**
   * The address of the folder that holds the store's page, one level up from bridge/.
   */
  static SITE = new URL("../", import.meta.url).href;

  /**
   * Register the shared read. The store shares no write: orders stay on its own page.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
    actions.register(BridgeActions.compareAction());
    actions.register(BridgeActions.offerAction());
  }

  /**
   * Describe the shared read that prepares this store's offers privately. The store's own
   * code matches the request to its versions and builds the offers; they go to the caller
   * as private context (sly_data), so no AI model reads or retypes a number.
   *
   * :return: The action definition.
   */
  static offerAction() {
    return {
      name: "get_offer",
      description: "Prepare this store's offers for the product versions named in a request from a comparison site. Call it once with the request text exactly as received. The offers go to the caller privately and are not in this result, so never ask for them and never write a price. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      slyData: { writes: ["offer_" + Catalog.STORE.id] },
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["request"],
        properties: {
          request: {
            type: "string",
            minLength: 1,
            maxLength: 300,
            description: "The request text exactly as received.",
          },
        },
      },
      execute: BridgeActions.offer,
    };
  }
 
  /**
   * Prepare the offers for the versions the request names, from the store's own data.
   *
   * :param args: The validated arguments with the request text.
   * :return: A short note for the model, and the offers in sly_data.
   */
  static offer(args) {
    const answer = OfferLookup.answer(args.request);
    return {
      ok: true,
      prepared: answer.prepared,
      variantIds: answer.variantIds,
      note: answer.note,
      sly_data: { ["offer_" + Catalog.STORE.id]: answer.offers },
    };
  }
 
  /**
   * Describe the shared comparison of 2 to 4 versions, the page's own compare_variants.
   *
   * :return: The action definition.
   */
  static compareAction() {
    return {
      name: "compare_variants",
      description: "Compare 2 to 4 product versions of this store side by side: what a shopper pays, the price difference from the cheapest, MRP, discounts, other offers, stock, delivery day, warranty and highlights, with a short summary and the same values as INR numbers. The store works out every difference. Call it for any comparison question, with variant ids from website_get_store_state. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["variantIds"],
        properties: {
          variantIds: {
            type: "array",
            minItems: 2,
            maxItems: 4,
            description: "The versions to compare, each once.",
            items: {
              type: "string",
              enum: Catalog.variantIds(),
            },
          },
        },
      },
      execute: BridgeActions.compare,
    };
  }

  /**
   * Compare with the store's own rules, counting delivery days from today.
   *
   * :param args: The validated arguments with variantIds.
   * :return: The comparison, or a refusal.
   */
  static compare(args) {
    return Catalog.compare(args.variantIds, BridgeActions.dayFor);
  }

  /**
   * Describe the day a delivery arrives, counted from today.
   *
   * :param days: The delivery days.
   * :return: The date and weekday.
   */
  static dayFor(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return BridgeActions.describe(date);
  }

  /**
   * Describe the shared read of the catalogue and the store's facts.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      // The page's own action has the same name and input, so the network's instructions
      // fit both.
      name: "get_store_state",
      description: "Read today's date, the store (name, website, network), the catalogue (each product with its variants: id, label, structured specs, prices formatted and as INR numbers, what a shopper pays, stock and delivery days) and the store's facts (offers, delivery, pickup, warranty, replacements, installation, limits, hours, address, contact). Changes nothing. There is no cart here: orders are placed on this store's own page. Call it before answering about products, prices, stock or delivery.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.readState,
    };
  }

  /**
   * Read the catalogue and the store's facts, as the page's own read returns them.
   *
   * :return: Today's date, the catalogue and the facts.
   */
  static readState() {
    return {
      today: BridgeActions.describe(new Date()),
      store: Catalog.storeInfo(BridgeActions.SITE),
      catalog: Catalog.catalogState(),
      storeFacts: Catalog.facts(),
      orders: "Orders are placed on the store's own page, at its address.",
    };
  }

  /**
   * Describe a day as the page does: YYYY-MM-DD and the day with its weekday.
   *
   * :param date: The day.
   * :return: The date and weekday.
   */
  static describe(date) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return {
      date: `${date.getFullYear()}-${month}-${day}`,
      day: new Intl.DateTimeFormat("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(date),
    };
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
