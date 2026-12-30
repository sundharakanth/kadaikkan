// The store's page: the catalogue, comparison, the cart, the checkout form and the demo
// order. This file is the same in every Kadaikkan demo store; the store's own data and
// texts are in js/store-data.js.
// The page's own buttons and form, and the assistant (site-actions.js and site.js), call
// the same methods on App.page, so both follow one set of rules.
import { Catalog } from "./js/catalog.js";

/**
 * Runs the store's page and keeps its state in page memory.
 *
 * One instance, App.page, exists per page. Its operations check their whole input
 * first, refuse by returning {ok: false, reason, field} and change nothing then. Focus
 * moves and form resets stay in the page's own handlers, so the assistant never moves
 * focus or erases what the visitor typed.
 */
export class App {
  /**
   * An Indian PIN code: six digits, not starting with 0.
   */
  static PINCODE = /^[1-9]\d{5}$/;

  /**
   * The readable label of each store fact, in the order the page lists them.
   */
  static FACT_LABELS = {
    offers: "Offers",
    delivery: "Delivery",
    pickup: "Store pickup",
    warranty: "Warranty",
    returns: "Replacements",
    installation: "TV installation",
    limits: "Order limits",
    hours: "Opening hours",
    address: "Address",
    contact: "Contact",
  };

  /**
   * The page object that the page, site-actions.js and site.js share. Set once below.
   */
  static page = null;

  /**
   * A fixed clock for tests, as a date-time string such as "2026-12-21T11:00:00", or
   * null for the real clock.
   */
  static fixedNow = null;

  /**
   * Find the page's elements and start with an empty cart.
   */
  constructor() {
    // Cart: variant id -> quantity, in the order the variants were first added.
    this.cart = new Map();
    // Goes up on every cart change, so an order never uses a cart the visitor did not see.
    this.version = 0;
    this.latestOrder = null;
    // The category the page's own filter shows: "all", "phone" or "tv".
    this.filter = "all";
    // The versions picked with the cards' Compare buttons, in the order picked.
    this.comparing = [];
    // The variant each product card shows: product id -> variant id.
    this.selected = new Map();
    for (const product of Catalog.PRODUCTS) {
      this.selected.set(product.id, App.firstInStock(product).id);
    }
    this.form = document.querySelector("#checkout-form");
    this.nameField = document.querySelector("#customer-name");
    this.fulfillment = document.querySelector("#fulfillment");
    this.pincode = document.querySelector("#pincode");
    this.cartList = document.querySelector("#cart-items");
    this.productList = document.querySelector("#product-list");
    this.filters = document.querySelector("#filters");
    this.confirmation = document.querySelector("#confirmation");
    this.compareTable = document.querySelector("#compare-table");
  }

  /**
   * Return the current time, or the fixed test clock when one is set.
   *
   * :return: The current date and time.
   */
  static now() {
    return App.fixedNow === null ? new Date() : new Date(App.fixedNow);
  }

  /**
   * The address of the folder that holds the store's page, which also holds this script.
   *
   * :return: The address, ending in "/".
   */
  static siteUrl() {
    return new URL("./", import.meta.url).href;
  }

  /**
   * Pick the variant a product card shows first: the first one in stock.
   *
   * :param product: The product.
   * :return: The variant.
   */
  static firstInStock(product) {
    for (const variant of product.variants) {
      if (variant.stock > 0) {
        return variant;
      }
    }
    return product.variants[0];
  }

  /**
   * Build a refusal: nothing changed, and the reason says what to fix.
   *
   * :param reason: The message for the visitor.
   * :param field: The input the message is about.
   * :return: The refusal.
   */
  static refusal(reason, field) {
    return {
      ok: false,
      reason: reason,
      field: field,
    };
  }

  /**
   * Create an element with optional text and class. textContent keeps visitor input as data.
   *
   * :param tag: The tag name.
   * :param text: The text, or undefined for none.
   * :param className: The class, or undefined for none.
   * :return: The new element.
   */
  static element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) {
      node.textContent = text;
    }
    if (className) {
      node.className = className;
    }
    return node;
  }

  /**
   * Create a button with an accessible label.
   *
   * :param text: The visible text.
   * :param label: The aria-label.
   * :param handler: The click handler.
   * :return: The new button.
   */
  static button(text, label, handler) {
    const node = App.element("button", text);
    node.type = "button";
    node.setAttribute("aria-label", label);
    node.addEventListener("click", handler);
    return node;
  }

  /**
   * Describe a day as the actions take it and as a reader says it.
   *
   * :param date: The day.
   * :return: The date as YYYY-MM-DD and the same day with its weekday.
   */
  static describeDay(date) {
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

  /**
   * Describe today, worked out from the clock each time, since the page may stay open
   * past midnight.
   *
   * :return: Today's date and weekday.
   */
  static today() {
    return App.describeDay(App.now());
  }

  /**
   * Work out the delivery day for an order placed today.
   *
   * :param days: The delivery days from the order day.
   * :return: The delivery date and weekday.
   */
  static deliveryDay(days) {
    const date = App.now();
    date.setDate(date.getDate() + days);
    return App.describeDay(date);
  }

  /**
   * Connect the form and render the filters, the catalogue, the facts and the empty cart.
   */
  start() {
    this.form.addEventListener("input", this.clearMessage.bind(this));
    this.fulfillment.addEventListener("change", this.updateFulfillment.bind(this));
    this.form.addEventListener("submit", this.onSubmit.bind(this));
    this.renderFilters();
    this.renderProducts();
    this.renderCompare();
    document.querySelector("#compare-clear").addEventListener("click", this.clearCompare.bind(this));
    document.querySelector("#compare-tray-clear").addEventListener("click", this.clearCompare.bind(this));
    this.renderFacts();
    this.renderCart();
    this.updateFulfillment();
  }

  /**
   * List the variant ids, for the assistant's action schemas.
   *
   * :return: The ids in catalogue order.
   */
  catalogIds() {
    return Catalog.variantIds();
  }

  /**
   * Render the category filter as three buttons that show which one is on.
   */
  renderFilters() {
    const choices = [["all", "All products"], ["phone", "Phones"], ["tv", "TVs"]];
    this.filters.replaceChildren();
    for (const [value, text] of choices) {
      const node = App.button(text, `Show ${text.toLowerCase()}`, this.setFilter.bind(this, value));
      node.setAttribute("aria-pressed", String(this.filter === value));
      this.filters.append(node);
    }
  }

  /**
   * Show only one category on the page. The assistant does not use this.
   *
   * :param value: "all", "phone" or "tv".
   */
  setFilter(value) {
    this.filter = value;
    this.renderFilters();
    this.renderProducts();
  }

  /**
   * Show another variant on a product card.
   *
   * :param productId: The product id.
   * :param variantId: The variant id.
   */
  selectVariant(productId, variantId) {
    this.selected.set(productId, variantId);
    this.renderProducts();
  }

  /**
   * Render one card per product in the chosen category: its variants, price, stock,
   * delivery day and an Add to cart button for the variant it shows.
   */
  renderProducts() {
    this.productList.replaceChildren();
    for (const product of Catalog.PRODUCTS) {
      if (this.filter !== "all" && product.category !== this.filter) {
        continue;
      }
      const variant = Catalog.find(this.selected.get(product.id)).variant;
      const card = App.element("article", undefined, "product");
      const head = App.element("div", undefined, "product-head");
      head.append(App.element("p", product.category === "tv" ? "TV" : "Phone", "product-kind"),
        App.element("h3", product.name));
      const options = App.element("div", undefined, "variants");
      options.setAttribute("role", "group");
      options.setAttribute("aria-label", `${product.name} versions`);
      for (const option of product.variants) {
        const pick = App.button(option.label, `${product.name}, ${option.label}`,
          this.selectVariant.bind(this, product.id, option.id));
        pick.setAttribute("aria-pressed", String(option.id === variant.id));
        options.append(pick);
      }
      const price = App.element("div", undefined, "price");
      price.append(App.element("strong", Catalog.money(Catalog.unitPrice(variant))));
      if (Catalog.showsMrp(variant)) {
        const mrp = App.element("s", Catalog.money(variant.mrp));
        mrp.setAttribute("aria-label", `MRP ${Catalog.money(variant.mrp)}`);
        price.append(mrp);
      } else {
        price.append(App.element("span", "Same as MRP", "fair"));
      }
      if (variant.instantDiscount) {
        price.append(App.element("span", `Includes ${Catalog.money(variant.instantDiscount)} instant discount`, "offer"));
      }
      // Conditional offers sit in their own box, apart from the price: they are only
      // described and never taken off what the visitor pays.
      let offersBox = null;
      if (variant.otherOffers.length) {
        offersBox = App.element("div", undefined, "offers-box");
        offersBox.append(App.element("p", "Offers, conditions apply", "offers-title"));
        const offerList = App.element("ul");
        for (const note of variant.otherOffers) {
          offerList.append(App.element("li", note, "offer-note"));
        }
        offersBox.append(offerList);
      }
      const availability = variant.stock > 0
        ? `In stock. Delivery by ${App.deliveryDay(variant.deliveryDays).day}.`
        : "Out of stock.";
      const add = App.button("Add to cart", `Add ${product.name}, ${variant.label}, to cart`,
        this.stepFromButton.bind(this, variant.id, 1));
      add.className = "add";
      add.disabled = variant.stock === 0;
      const picked = this.comparing.includes(variant.id);
      const compare = App.button(picked ? "Comparing" : "Compare", `Compare ${product.name}, ${variant.label}`,
        this.toggleCompare.bind(this, variant.id));
      compare.className = "compare-toggle";
      compare.setAttribute("aria-pressed", String(picked));
      const buttons = App.element("div", undefined, "card-buttons");
      buttons.append(add, compare);
      card.append(head, App.element("p", product.highlights, "highlights"),
        App.element("p", `Colours: ${product.colours.join(", ")}. ${product.warrantyMonths}-month warranty.`, "spec"),
        options, price);
      if (offersBox !== null) {
        card.append(offersBox);
      }
      card.append(App.element("p", availability, variant.stock > 0 ? "stock" : "stock out"), buttons);
      this.productList.append(card);
    }
  }

  /**
   * Compare 2 to 4 versions side by side, with the differences worked out by the store's
   * own rules. It changes nothing; the page's comparison panel and the assistant use it.
   *
   * :param variantIds: The variant ids, each once.
   * :return: The comparison, or a refusal.
   */
  compareVariants(variantIds) {
    return Catalog.compare(variantIds, App.deliveryDay);
  }

  /**
   * Add a version to the page's comparison, or take it out. The assistant does not use this.
   *
   * :param variantId: The variant id.
   */
  toggleCompare(variantId) {
    const at = this.comparing.indexOf(variantId);
    if (at >= 0) {
      this.comparing.splice(at, 1);
    } else if (this.comparing.length >= Catalog.COMPARE_MAX) {
      document.querySelector("#compare-status").textContent =
        `You can compare up to ${Catalog.COMPARE_MAX} versions. Take one out first.`;
      return;
    } else {
      this.comparing.push(variantId);
    }
    this.renderProducts();
    this.renderCompare();
  }

  /**
   * Empty the page's comparison.
   */
  clearCompare() {
    this.comparing = [];
    this.renderProducts();
    this.renderCompare();
  }

  /**
   * Render the page's comparison panel: a hint until 2 versions are picked, then a table
   * with one column per version.
   */
  renderCompare() {
    const status = document.querySelector("#compare-status");
    document.querySelector("#compare-clear").hidden = this.comparing.length === 0;
    this.renderCompareTray();
    this.compareTable.replaceChildren();
    if (this.comparing.length < Catalog.COMPARE_MIN) {
      this.compareTable.hidden = true;
      status.textContent = this.comparing.length
        ? "Pick one more version with Compare on its card."
        : "Pick 2 to 4 versions with Compare on their cards to see them side by side.";
      return;
    }
    const result = this.compareVariants(this.comparing);
    const labels = [
      ["product", "Product"], ["version", "Version"], ["youPay", "You pay"],
      ["priceDifference", "Difference"], ["mrp", "MRP"], ["instantDiscount", "Instant discount"],
      ["otherOffers", "Other offers"], ["stock", "Stock"], ["deliveryBy", "Delivery by"],
      ["warranty", "Warranty"], ["highlights", "Highlights"], ["colours", "Colours"],
    ];
    const body = App.element("tbody");
    for (const [key, label] of labels) {
      const row = App.element("tr");
      const head = App.element("th", label);
      head.setAttribute("scope", "row");
      row.append(head);
      result.rows[key].forEach((value, index) => {
        const cell = App.element("td", value);
        if (key === "priceDifference" && result.columns[index] === result.cheapest) {
          cell.className = "best";
        }
        row.append(cell);
      });
      body.append(row);
    }
    this.compareTable.append(body);
    this.compareTable.hidden = false;
    status.textContent = result.summary;
  }

  /**
   * Show the comparison tray at the foot of the screen while any version is picked, with
   * the picked versions' names. "Compare now" appears once 2 are picked.
   */
  renderCompareTray() {
    const count = this.comparing.length;
    document.querySelector("#compare-tray").hidden = count === 0;
    const names = this.comparing.map((id) => {
      const found = Catalog.find(id);
      return `${found.product.name} ${found.variant.label}`;
    });
    document.querySelector("#compare-tray-text").textContent = count
      ? `Comparing ${count}: ${names.join("; ")}${count < Catalog.COMPARE_MIN ? ". Pick one more." : ""}`
      : "";
    document.querySelector("#compare-now").hidden = count < Catalog.COMPARE_MIN;
  }

  /**
   * Render the store's facts as a list of labelled lines.
   */
  renderFacts() {
    const list = document.querySelector("#store-facts");
    list.replaceChildren();
    const facts = Catalog.facts();
    for (const [topic, label] of Object.entries(App.FACT_LABELS)) {
      if (facts[topic]) {
        list.append(App.element("dt", label), App.element("dd", facts[topic]));
      }
    }
  }

  /**
   * Read the page's data and state for the assistant: today's date, the catalogue, the
   * store's facts, the cart with its version and the latest demo order in this tab.
   *
   * :return: The state as plain JSON, with copies rather than live objects.
   */
  getState() {
    return {
      today: App.today(),
      store: Catalog.storeInfo(App.siteUrl()),
      catalog: Catalog.catalogState(),
      storeFacts: Catalog.facts(),
      cart: this.cartState(),
      latestOrder: this.latestOrder === null ? null : JSON.parse(JSON.stringify(this.latestOrder)),
    };
  }

  /**
   * Add up the cart at the prices a visitor pays.
   *
   * :return: The total in whole rupees.
   */
  cartTotal() {
    let total = 0;
    for (const [id, quantity] of this.cart) {
      total += Catalog.unitPrice(Catalog.find(id).variant) * quantity;
    }
    return total;
  }

  /**
   * Find the latest delivery day of the cart's items.
   *
   * :return: The delivery date and weekday, or null for an empty cart.
   */
  cartDelivery() {
    let days = 0;
    for (const id of this.cart.keys()) {
      days = Math.max(days, Catalog.find(id).variant.deliveryDays);
    }
    return this.cart.size ? App.deliveryDay(days) : null;
  }

  /**
   * List the cart's lines in the order the variants were first added.
   *
   * :return: One entry per line, with ids, names, quantity, unit price and line total.
   */
  cartLines() {
    const lines = [];
    for (const [id, quantity] of this.cart) {
      const found = Catalog.find(id);
      lines.push({
        variantId: id,
        product: found.product.name,
        variant: found.variant.label,
        quantity: quantity,
        unitPrice: Catalog.money(Catalog.unitPrice(found.variant)),
        lineTotal: Catalog.money(Catalog.unitPrice(found.variant) * quantity),
      });
    }
    return lines;
  }

  /**
   * Describe the cart: its version, each line, the total and the delivery day.
   *
   * :return: The cart as plain JSON.
   */
  cartState() {
    return {
      version: this.version,
      items: this.cartLines(),
      total: Catalog.money(this.cartTotal()),
      deliveryBy: this.cartDelivery(),
    };
  }

  /**
   * Check cart lines without changing anything.
   *
   * :param lines: A list of {variantId, quantity}.
   * :return: A refusal, or null when every line is valid.
   */
  static checkLines(lines) {
    if (!Array.isArray(lines) || lines.length === 0) {
      return App.refusal("Name at least one product version.", "items");
    }
    const seen = new Set();
    for (const line of lines) {
      const found = Catalog.find(line.variantId);
      if (found === null) {
        return App.refusal(`The store has no product version with the id "${line.variantId}".`, "variantId");
      }
      if (seen.has(line.variantId)) {
        return App.refusal("List each product version only once.", "variantId");
      }
      seen.add(line.variantId);
      if (!Number.isInteger(line.quantity) || line.quantity < 0) {
        return App.refusal("Give each quantity as a whole number, 0 or more.", "quantity");
      }
      const name = `${found.product.name} (${found.variant.label})`;
      if (line.quantity > 0 && found.variant.stock === 0) {
        return App.refusal(`${name} is out of stock.`, "quantity");
      }
      if (line.quantity > Catalog.MAX_PER_VARIANT) {
        return App.refusal(`You can order up to ${Catalog.MAX_PER_VARIANT} units of ${name}.`, "quantity");
      }
      if (line.quantity > found.variant.stock) {
        return App.refusal(`Only ${found.variant.stock} units of ${name} are in stock.`, "quantity");
      }
    }
    return null;
  }

  /**
   * Set the exact quantity of each listed variant. 0 removes it, and variants not listed
   * stay as they are. Every line is checked before anything changes.
   *
   * :param lines: A list of {variantId, quantity}.
   * :return: {ok: true, cart} with the new version, or a refusal.
   */
  setQuantities(lines) {
    const refused = App.checkLines(lines);
    if (refused !== null) {
      return refused;
    }
    const messages = [];
    for (const line of lines) {
      if (line.quantity) {
        this.cart.set(line.variantId, line.quantity);
      } else {
        this.cart.delete(line.variantId);
      }
      const found = Catalog.find(line.variantId);
      messages.push(`${found.product.name} (${found.variant.label}): ${line.quantity} in cart.`);
    }
    this.version += 1;
    this.renderCart();
    document.querySelector("#cart-status").textContent =
      `${messages.join(" ")} Total ${Catalog.money(this.cartTotal())}.`;
    return {
      ok: true,
      cart: this.cartState(),
    };
  }

  /**
   * Add a quantity of one variant to the cart, keeping the rest.
   *
   * :param variantId: The variant id.
   * :param quantity: How many to add, 1 or more.
   * :return: {ok: true, cart} with the new version, or a refusal.
   */
  addItem(variantId, quantity) {
    if (Catalog.find(variantId) === null) {
      return App.refusal(`The store has no product version with the id "${variantId}".`, "variantId");
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      return App.refusal("Add at least one unit, as a whole number.", "quantity");
    }
    return this.setQuantities([
      {
        variantId: variantId,
        quantity: (this.cart.get(variantId) || 0) + quantity,
      },
    ]);
  }

  /**
   * Change one variant's quantity by a step, never below 0. The page's buttons use this.
   *
   * :param variantId: The variant id.
   * :param change: The step, such as 1 or -1.
   * :return: {ok: true, cart}, or a refusal.
   */
  changeQuantity(variantId, change) {
    return this.setQuantities([
      {
        variantId: variantId,
        quantity: Math.max(0, (this.cart.get(variantId) || 0) + change),
      },
    ]);
  }

  /**
   * Handle a button that steps a quantity: show the site's reason when it refuses, and
   * keep keyboard focus in the cart.
   *
   * :param variantId: The variant id.
   * :param change: The step, such as 1 or -1.
   */
  stepFromButton(variantId, change) {
    const label = this.focusedCartLabel();
    const result = this.changeQuantity(variantId, change);
    if (!result.ok) {
      document.querySelector("#cart-status").textContent = result.reason;
    }
    this.restoreCartFocus(label);
  }

  /**
   * Handle a cart line's Remove button, keeping keyboard focus in the cart.
   *
   * :param variantId: The variant id.
   */
  removeFromButton(variantId) {
    const label = this.focusedCartLabel();
    this.setQuantities([
      {
        variantId: variantId,
        quantity: 0,
      },
    ]);
    this.restoreCartFocus(label);
  }

  /**
   * Read the label of the cart button that has focus, before the cart is rebuilt.
   *
   * :return: The button's aria-label, or null when focus is not in the cart.
   */
  focusedCartLabel() {
    const active = document.activeElement;
    if (active && this.cartList.contains(active)) {
      return active.getAttribute("aria-label");
    }
    return null;
  }

  /**
   * Put focus back on the rebuilt button with the same label, or on the name field when
   * that line is gone.
   *
   * :param label: The label from focusedCartLabel(), or null to do nothing.
   */
  restoreCartFocus(label) {
    if (!label) {
      return;
    }
    let next = null;
    for (const node of this.cartList.querySelectorAll("button")) {
      if (next === null && node.getAttribute("aria-label") === label) {
        next = node;
      }
    }
    (next || this.nameField).focus();
  }

  /**
   * Rebuild the cart list, its total, the delivery day and the order button. It moves
   * no focus.
   */
  renderCart() {
    this.cartList.replaceChildren();
    for (const line of this.cartLines()) {
      const name = `${line.product}, ${line.variant}`;
      const row = App.element("li");
      const text = App.element("div", undefined, "cart-line");
      text.append(App.element("strong", line.product), App.element("span", line.variant),
        App.element("span", line.lineTotal, "line-total"));
      const controls = App.element("div", undefined, "quantity-controls");
      const remove = App.button("Remove", `Remove ${name}`, this.removeFromButton.bind(this, line.variantId));
      remove.className = "remove";
      controls.append(App.button("−", `Decrease ${name} quantity`, this.stepFromButton.bind(this, line.variantId, -1)),
        App.element("span", String(line.quantity), "quantity"),
        App.button("+", `Increase ${name} quantity`, this.stepFromButton.bind(this, line.variantId, 1)), remove);
      row.append(text, controls);
      this.cartList.append(row);
    }
    const delivery = this.cartDelivery();
    document.querySelector("#empty-cart").hidden = this.cart.size > 0;
    document.querySelector("#cart-total").textContent = Catalog.money(this.cartTotal());
    document.querySelector("#cart-delivery").textContent = delivery === null
      ? ""
      : `Home delivery by ${delivery.day}, ${Catalog.STORE.cartNote}.`;
    document.querySelector("#place-order").disabled = this.cart.size === 0;
    let units = 0;
    for (const quantity of this.cart.values()) {
      units += quantity;
    }
    document.querySelector("#cart-count").textContent = `(${units})`;
  }

  /**
   * Show the PIN code field only for delivery, and require it then.
   */
  updateFulfillment() {
    const delivery = this.fulfillment.value === "delivery";
    document.querySelector("#pincode-fields").hidden = !delivery;
    this.pincode.disabled = !delivery;
    this.pincode.required = delivery;
  }

  /**
   * Check a demo order against the current cart without placing it. The confirmation
   * dialog calls this too, so it shows exactly what would be ordered.
   *
   * :param details: customerName, fulfillment ("delivery" or "pickup"), pincode (for
   *   delivery) and expectedVersion.
   * :return: A refusal, or {ok: true} with the name, how it arrives, items and total.
   */
  checkOrder(details) {
    if (!this.cart.size) {
      return App.refusal("Your cart is empty. Add a product to get started.", "cart");
    }
    if (details.expectedVersion !== this.version) {
      return App.refusal("The cart has changed since it was read. Read it again and check it with the visitor before ordering.", "expectedVersion");
    }
    const name = String(details.customerName || "").trim();
    if (!name) {
      return App.refusal("Please enter your name.", "customerName");
    }
    if (details.fulfillment !== "delivery" && details.fulfillment !== "pickup") {
      return App.refusal("Please choose home delivery or store pickup.", "fulfillment");
    }
    const delivery = details.fulfillment === "delivery";
    // The page's PIN code field is disabled for pickup, so a PIN code is used only for delivery.
    const pincode = delivery ? String(details.pincode || "").trim() : "";
    if (delivery && !App.PINCODE.test(pincode)) {
      return App.refusal("Please enter a 6-digit PIN code that does not start with 0.", "pincode");
    }
    const arrives = delivery
      ? `Home delivery to PIN code ${pincode} by ${this.cartDelivery().day}`
      : Catalog.STORE.pickup;
    return {
      ok: true,
      name: name,
      fulfillment: details.fulfillment,
      pincode: pincode,
      arrives: arrives,
      items: this.cartLines(),
      total: Catalog.money(this.cartTotal()),
    };
  }

  /**
   * Place the demo order for the whole cart, show its confirmation and empty the cart.
   * Nothing is paid or shipped. It leaves the page's form and focus alone.
   *
   * :param details: The same details as checkOrder().
   * :return: {ok: true, order, cart}, or a refusal from checkOrder().
   */
  placeOrder(details) {
    const check = this.checkOrder(details);
    if (!check.ok) {
      return check;
    }
    const order = {
      orderId: `${Catalog.STORE.orderPrefix}-${App.now().getTime()}`,
      name: check.name,
      fulfillment: check.fulfillment,
      pincode: check.pincode,
      arrives: check.arrives,
      items: check.items,
      total: check.total,
    };
    document.querySelector("#order-summary").textContent =
      `${order.name}, your demo order ${order.orderId} is placed. ${order.arrives}.`;
    const rows = [];
    for (const line of order.items) {
      rows.push(App.element("li", `${line.quantity} × ${line.product}, ${line.variant}: ${line.lineTotal}`));
    }
    document.querySelector("#order-items").replaceChildren(...rows);
    document.querySelector("#order-total").textContent = `Total: ${order.total}`;
    this.latestOrder = order;
    this.cart.clear();
    this.version += 1;
    this.renderCart();
    // An old refusal on the page's form must not sit next to the new confirmation.
    this.nameField.setCustomValidity("");
    this.pincode.setCustomValidity("");
    this.confirmation.hidden = false;
    return {
      ok: true,
      order: JSON.parse(JSON.stringify(order)),
      cart: this.cartState(),
    };
  }

  /**
   * Find the form field a refusal is about.
   *
   * :param field: The refusal's field name.
   * :return: The form field, or null when the refusal is not about one.
   */
  formField(field) {
    if (field === "customerName") {
      return this.nameField;
    }
    if (field === "pincode") {
      return this.pincode;
    }
    return null;
  }

  /**
   * Handle the checkout form: place the order with the cart the visitor sees, or show
   * the site's message on the field it is about. Then reset the form and focus the
   * confirmation.
   *
   * :param event: The submit event.
   */
  onSubmit(event) {
    event.preventDefault();
    if (!this.cart.size) {
      return;
    }
    const result = this.placeOrder({
      customerName: this.nameField.value,
      fulfillment: this.fulfillment.value,
      pincode: this.pincode.value,
      expectedVersion: this.version,
    });
    if (!result.ok) {
      const field = this.formField(result.field);
      if (field !== null) {
        field.setCustomValidity(result.reason);
        this.form.reportValidity();
      } else {
        document.querySelector("#cart-status").textContent = result.reason;
      }
      return;
    }
    this.form.reset();
    this.updateFulfillment();
    this.confirmation.focus();
  }

  /**
   * Clear a field's message as soon as the visitor edits it.
   *
   * :param event: The input event.
   */
  clearMessage(event) {
    event.target.setCustomValidity("");
  }
}

// Start only on the store's page.
if (typeof document !== "undefined" && document.querySelector("#product-list")) {
  App.page = new App();
  App.page.start();
}
