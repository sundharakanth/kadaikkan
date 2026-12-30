// Registers the store's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
// Each action wraps a method on App.page; the business rules stay in script.js.
import { App } from "./script.js";

/**
 * Describes the store's operations as actions the assistant can call.
 *
 * Each action wraps a function the page already uses, so the assistant and the page's
 * own buttons share one set of rules. The runtime validates arguments against
 * inputSchema before execute runs, and asks the visitor to confirm "irreversible"
 * actions first.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.compareAction());
    actions.register(SiteActions.addToCartAction());
    actions.register(SiteActions.setQuantitiesAction());
    actions.register(SiteActions.placeOrderAction());
  }

  /**
   * Describe the read action that returns the catalogue, the store's facts and the cart.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_store_state",
      description: "Read today's date, the store (name, website, network), the catalogue (each product with its variants: id, label, structured specs, prices formatted and as INR numbers, what the visitor pays, stock and delivery days), the store's facts (offers, delivery, pickup, warranty, replacements, installation, limits, hours, address, contact), the cart with its version, total and delivery day, and the latest demo order. Call it before answering about products, prices, stock, delivery or the cart, and again in each turn that needs it: the visitor can also use the page.",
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
   * :return: The page state as plain JSON data.
   */
  static readState() {
    return App.page.getState();
  }

  /**
   * Describe the read that compares versions side by side.
   *
   * :return: The action definition.
   */
  static compareAction() {
    return {
      name: "compare_variants",
      description: "Compare 2 to 4 product versions side by side: what the visitor pays, the price difference from the cheapest, MRP, discounts, other offers, stock, delivery day, warranty and highlights, with a short summary and the same values as INR numbers. The store works out every difference, so use its values rather than doing the arithmetic. Call it for any comparison question, with variant ids from website_get_store_state. Changes nothing.",
      effect: "read",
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
              enum: App.page.catalogIds(),
            },
          },
        },
      },
      execute: SiteActions.compare,
    };
  }

  /**
   * Compare through the page's own comparison.
   *
   * :param args: The validated arguments with variantIds.
   * :return: The comparison, or a refusal.
   */
  static compare(args) {
    return App.page.compareVariants(args.variantIds);
  }

  /**
   * Describe the write that adds units of one variant to the cart.
   *
   * :return: The action definition.
   */
  static addToCartAction() {
    return {
      name: "add_to_cart",
      description: "Call it only when the visitor asks to add a product. Adds units of one variant to the visible cart, keeping what is already there. Use a variant id from website_get_store_state, matching the version the visitor named. Returns the updated cart with its new version, or ok false with a reason, such as out of stock or over the limit. Does not place an order.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["variantId", "quantity"],
        properties: {
          variantId: {
            type: "string",
            enum: App.page.catalogIds(),
            description: "Variant id from website_get_store_state.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: 10,
            description: "How many units to add.",
          },
        },
      },
      execute: SiteActions.addToCart,
    };
  }

  /**
   * Add units through the site's own cart function.
   *
   * :param args: The validated arguments with variantId and quantity.
   * :return: The updated cart, or a refusal.
   */
  static addToCart(args) {
    return App.page.addItem(args.variantId, args.quantity);
  }

  /**
   * Describe the write that sets exact quantities in the cart.
   *
   * :return: The action definition.
   */
  static setQuantitiesAction() {
    return {
      name: "set_cart_quantities",
      description: "Call it only when the visitor asks to change or remove cart items. Sets the exact quantity of each listed variant; 0 removes it, and variants not listed stay as they are. Every line is checked before anything changes. Returns the updated cart with its new version, or ok false with a reason.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["items"],
        properties: {
          items: {
            type: "array",
            minItems: 1,
            maxItems: 15,
            description: "The variants to set, each listed once.",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["variantId", "quantity"],
              properties: {
                variantId: {
                  type: "string",
                  enum: App.page.catalogIds(),
                  description: "Variant id from website_get_store_state.",
                },
                quantity: {
                  type: "integer",
                  minimum: 0,
                  maximum: 10,
                  description: "The new quantity; 0 removes it.",
                },
              },
            },
          },
        },
      },
      execute: SiteActions.setQuantities,
    };
  }

  /**
   * Set quantities through the site's own cart function.
   *
   * :param args: The validated arguments with items.
   * :return: The updated cart, or a refusal.
   */
  static setQuantities(args) {
    return App.page.setQuantities(args.items);
  }

  /**
   * Describe the irreversible demo order that the visitor must confirm.
   *
   * :return: The action definition.
   */
  static placeOrderAction() {
    return {
      name: "place_demo_order",
      description: "Place the demo order for the whole current cart. First ask for the visitor's name and whether they want home delivery (then their 6-digit PIN code) or store pickup. In the turn you call it, first call website_get_store_state and wait for its result: this needs its current cart version, and results from earlier turns are not kept. The browser asks the visitor to confirm. The site refuses a stale expectedVersion. Returns the order number, what was ordered, the total and when it arrives. No payment is taken.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["customerName", "fulfillment", "expectedVersion"],
        properties: {
          customerName: {
            type: "string",
            minLength: 1,
            maxLength: 80,
            description: "The name the visitor gave.",
          },
          fulfillment: {
            type: "string",
            enum: ["delivery", "pickup"],
            description: "\"delivery\" for home delivery or \"pickup\" for store pickup, as the visitor chose.",
          },
          pincode: {
            type: "string",
            maxLength: 6,
            description: "For delivery only: the 6-digit PIN code the visitor gave.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: "The latest cart version in this turn: from website_get_store_state, or from a cart change made after that read.",
          },
        },
      },
      execute: SiteActions.placeOrder,
    };
  }

  /**
   * Place the order through the same function the page's own form uses.
   *
   * :param args: The validated, visitor-confirmed arguments.
   * :return: The order receipt, or {ok: false, reason} when the site refuses the order.
   */
  static placeOrder(args) {
    return App.page.placeOrder(args);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
