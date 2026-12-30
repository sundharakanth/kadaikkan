// Registers Kadaikkan's operations with the agent runtime. Only the names in the
// manifest's "actions.agentTools" become model tools, called website_<name>.
import { App } from "./script.js";
import { PrivateOffers } from "./js/private-offers.js";
import { VerifiedRank } from "./js/verified-rank.js";

/**
 * Describes Kadaikkan's operations as actions the assistant can call.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.rankAction());
  }

  /**
   * Describe the read of the stores, the products and the latest comparison.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_kadaikkan_state",
      description: "Read the participating stores (id, name, tagline, website), the products the stores may sell (variant id, product, version, category and structured specs, with no prices) and the latest comparison on the page. Only for questions about the stores or products; not needed to compare, because each store's offers reach website_rank_offers by themselves.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readState,
    };
  }

  /**
   * Return a fresh copy of the page state.
   *
   * :return: The page state.
   */
  static readState() {
    return App.page.getState();
  }

  /**
   * Describe the write that ranks the stores' offers and shows them on the page.
   *
   * :return: The action definition.
   */
  static rankAction() {
    return {
      name: "rank_offers",
      description: "Call it only when the visitor asks for a comparison, and only after all three stores have answered. Call it with no arguments: each store's offers reach it privately, as numbers no model reads or retypes. It ranks them by total payable, works out every difference, notes the fastest delivery and longest warranty, and shows the result on the page. A store that sent no usable offer is named in the summary. Never rank or compare prices yourself: use its ranking and summary. Returns ok false with a reason when it cannot rank.",
      effect: "write",
      // The stores' offers arrive as private context under these keys; no model reads them.
      slyData: { reads: PrivateOffers.keys() },
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {},
      },
      execute: SiteActions.rank,
    };
  }

  /**
   * Rank through the page's own function, which shows the result on the page.
   *
   * :param args: The validated arguments.
   * :return: The ranking, or a refusal.
   */
  static async rank(args, context) {
    // The offers are checked against each store's published offers.json first; if a file
    // cannot be read, the ranking goes ahead and says the prices were not checked.
    return VerifiedRank.rank(context && context.slyData, args, App.page);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
