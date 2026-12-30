// Kadaikkan's page: the participating stores, the products it can match, and the latest
// comparison. The assistant (site-actions.js) and the page use the same App.page.
import { PRODUCTS, STORES } from "./js/directory.js";
import { Ranker } from "./js/rank.js";

/**
 * Runs the Kadaikkan page and keeps the latest comparison in page memory.
 */
export class App {
  /**
   * The page object that the page, site-actions.js and site.js share. Set once below.
   */
  static page = null;

  /**
   * Find the page's elements and start with no comparison.
   */
  constructor() {
    this.latest = null;
    this.storeList = document.querySelector("#store-list");
    this.resultsTable = document.querySelector("#results-table");
    this.resultsStatus = document.querySelector("#results-status");
    this.resultsNotes = document.querySelector("#results-notes");
  }

  /**
   * Create an element with optional text and class. textContent keeps data as data.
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
   * Render the store directory and the empty results panel.
   */
  start() {
    this.renderStores();
    this.renderResults();
  }

  /**
   * List every variant id, for the assistant's action schemas.
   *
   * :return: The ids.
   */
  variantIds() {
    return PRODUCTS.map((entry) => entry.variantId);
  }

  /**
   * List every store id, for the assistant's action schemas.
   *
   * :return: The ids.
   */
  storeIds() {
    return STORES.map((store) => store.id);
  }

  /**
   * Render one card per participating store, with its tagline and a link to its site.
   */
  renderStores() {
    this.storeList.replaceChildren();
    for (const store of STORES) {
      const card = App.element("li", undefined, `store store-${store.id}`);
      const name = App.element("h3");
      const link = App.element("a", store.name);
      link.href = store.website;
      name.append(link);
      const tamil = App.element("p", `${store.tamil}, ${store.meaning}`, "store-meaning");
      tamil.setAttribute("lang", "ta");
      card.append(name, tamil, App.element("p", store.tagline, "store-tagline"));
      this.storeList.append(card);
    }
  }

  /**
   * Read the page's data and state for the assistant: the stores, the products it can
   * match and the latest comparison shown on the page.
   *
   * :return: The state as plain JSON.
   */
  getState() {
    return {
      stores: STORES.map((store) => ({ id: store.id, name: store.name, tagline: store.tagline, website: store.website, network: store.network })),
      products: JSON.parse(JSON.stringify(PRODUCTS)),
      latestComparison: this.latest === null ? null : JSON.parse(JSON.stringify(this.latest)),
    };
  }

  /**
   * Rank the offers the stores reported and show the result on the page. The ranking is
   * plain code (js/rank.js); nothing here guesses a price.
   *
   * :param input: The stores' lines, as Ranker.rank() takes them.
   * :return: The ranking, or a refusal that changes nothing.
   */
  rankOffers(input) {
    const result = Ranker.rank(input);
    if (!result.ok) {
      return result;
    }
    this.latest = result;
    this.renderResults();
    return JSON.parse(JSON.stringify(result));
  }

  /**
   * Render the latest comparison: a table of the ranked offers, then the offers that are
   * out of stock or not sold and the stores that did not answer.
   */
  renderResults() {
    this.resultsTable.replaceChildren();
    this.resultsNotes.replaceChildren();
    if (this.latest === null) {
      this.resultsTable.hidden = true;
      this.resultsStatus.textContent = "Ask the assistant below to compare a phone or TV across the stores. The result appears here.";
      return;
    }
    const head = App.element("thead");
    const headRow = App.element("tr");
    for (const label of ["Rank", "Store", "Product", "Total you pay", "Difference", "Delivery", "Warranty", "Conditional offers"]) {
      const cell = App.element("th", label);
      cell.setAttribute("scope", "col");
      headRow.append(cell);
    }
    head.append(headRow);
    const body = App.element("tbody");
    for (const row of this.latest.ranking) {
      const tr = App.element("tr", undefined, row.rank === 1 ? "best" : undefined);
      const store = App.element("td");
      const link = App.element("a", row.store);
      link.href = row.website;
      store.append(link);
      tr.append(App.element("td", String(row.rank)), store,
        App.element("td", `${row.product}, ${row.variant}`),
        App.element("td", row.totalPayable, "money"),
        App.element("td", row.difference),
        App.element("td", `${row.deliveryDays} day${row.deliveryDays === 1 ? "" : "s"}`),
        App.element("td", `${row.warrantyMonths} months`),
        App.element("td", row.conditional));
      body.append(tr);
    }
    this.resultsTable.append(head, body);
    this.resultsTable.hidden = this.latest.ranking.length === 0;
    this.resultsStatus.textContent = this.latest.summary;
    for (const note of [this.latest.priceNote, this.latest.verification]) {
      this.resultsNotes.append(App.element("li", note));
    }
  }
}

// Start only on Kadaikkan's page.
if (typeof document !== "undefined" && document.querySelector("#store-list")) {
  App.page = new App();
  App.page.start();
}
