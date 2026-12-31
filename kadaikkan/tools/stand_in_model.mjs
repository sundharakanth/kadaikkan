// A stand-in for an AI model, to try Kadaikkan's whole flow on this computer without a
// key. It is not an AI: it follows Kadaikkan's and the stores' instructions with fixed
// rules, so you can watch the consent cards, the store calls and the ranking work.
//
// Run:   node tools/stand_in_model.mjs
// Then, in Kadaikkan's AI model settings: API key "test", Model "stand-in", and under
// Advanced settings, Provider URL http://127.0.0.1:9100/v1
import { createServer } from "node:http";

const PORT = Number(process.env.PORT) || 9100;

/** Read a message's text, whether it is a string or a list of parts. */
function textOf(content) {
  if (Array.isArray(content)) {
    return content.map((part) => (part && part.text) || "").join(" ");
  }
  return content || "";
}

/** Pick the product version the visitor named, from Kadaikkan's product list. */
function pickVariant(userText, products) {
  const text = userText.toLowerCase();
  let best = null;
  let bestScore = 0;
  for (const entry of products) {
    let score = 0;
    if (text.includes(entry.product.toLowerCase())) score += 10;
    for (const word of entry.product.toLowerCase().split(" ")) {
      if (word.length > 2 && text.includes(word)) score += 1;
    }
    for (const number of entry.variant.match(/\d+/g) || []) {
      if (new RegExp(`\\b${number}\\b`).test(text)) score += 3;
    }
    if (score > bestScore) {
      best = entry;
      bestScore = score;
    }
  }
  return bestScore >= 10 ? best : null;
}

/** Decide the next step for one model request, as each agent's instructions say. */
function decide(messages, tools) {
  const system = textOf(messages[0].content);
  const names = (tools || []).map((tool) => tool.function.name);
  const called = [];
  for (const message of messages) {
    for (const call of message.tool_calls || []) called.push(call.function.name);
  }
  const results = messages.filter((m) => m.role === "tool").map((m) => textOf(m.content));
  const users = messages.filter((m) => m.role === "user").map((m) => textOf(m.content));
  const userText = users[users.length - 1] || "";

  if (system.includes("comparison service")) {
    // New flow: the stores prepare their offers privately, so nothing here reads a price.
    const partners = names.filter((name) => name.endsWith("_electronics"));
    if (partners.length > 0) {
      // Only a named product starts a comparison; a greeting gets a question and no calls.
      if (called.length === 0 && !/(orbix|nova|vela|aruvi|lumora|qled|\btv\b|phone|\d+\s*(gb|inch))/i.test(userText)) {
        return { text: "Which phone or TV would you like to compare? For example: Orbix Nova 5G 8 GB RAM 128 GB." };
      }
      if (!called.some((name) => name.endsWith("_electronics"))) {
        const request = ("Kadaikkan requests offers for: " + userText).slice(0, 120);
        return { calls: partners.map((name) => [name, { request }]) };
      }
      if (!called.includes("website_rank_offers")) {
        return { calls: [["website_rank_offers", {}]] };
      }
      const ranked = JSON.parse(results[results.length - 1]).result || {};
      return { text: "Here is the comparison. " + (ranked.summary || ranked.reason || "") };
    }

    if (!called.includes("website_get_kadaikkan_state")) {
      return { calls: [["website_get_kadaikkan_state", {}]] };
    }
    const state = JSON.parse(results[0]).result;
    const variant = pickVariant(userText, state.products);
    if (!variant) {
      return { text: "The stand-in model only handles one named product, such as \"Orbix Nova 5G 8 GB 128 GB\" or \"Lumora QLED TV 55-inch\". Please name one." };
    }
    if (!called.some((name) => name.endsWith("_electronics"))) {
      const request = `Kadaikkan requests offers for: ${variant.variantId}`;
      return { calls: names.filter((name) => name.endsWith("_electronics")).map((name) => [name, { request }]) };
    }
    if (!called.includes("website_rank_offers")) {
      const blob = results.join("\n");
      const offers = [];
      const notSold = [];
      for (const m of blob.matchAll(/OFFER store=(\w+) variant=([\w-]+) youPayINR=(\d+) deliveryFeeINR=(\d+) deliveryDays=(\d+) warrantyMonths=(\d+) inStock=(yes|no) conditional=([^\n"\\]*)/g)) {
        offers.push({ storeId: m[1], variantId: m[2], youPayINR: Number(m[3]), deliveryFeeINR: Number(m[4]), deliveryDays: Number(m[5]), warrantyMonths: Number(m[6]), inStock: m[7] === "yes", conditional: m[8].trim() });
      }
      for (const m of blob.matchAll(/NOT_SOLD store=(\w+) variant=([\w-]+)/g)) {
        notSold.push({ storeId: m[1], variantId: m[2] });
      }
      const answered = new Set([...offers, ...notSold].map((line) => line.storeId));
      const declined = blob.includes("The user declined");
      return { calls: [["website_rank_offers", {}]] };
    }
    const ranked = JSON.parse(results[results.length - 1]).result || {};
    return { text: `Here is the comparison. ${ranked.summary || ranked.reason || ""}` };
  }

  if (system.includes("electronics store")) {
    if (names.includes("website_get_offer") && (userText.includes("requests offers for:") || userText.includes("OFFER lines"))) {
      if (!called.includes("website_get_offer")) {
        return { calls: [["website_get_offer", { request: userText }]] };
      }
      let note = "Offer prepared.";
      try { note = JSON.parse(results[results.length - 1]).result.note || note; } catch (error) { note = "Offer prepared."; }
      return { text: note };
    }

    if (!called.includes("website_get_store_state")) {
      return { calls: [["website_get_store_state", {}]] };
    }
    const state = JSON.parse(results[results.length - 1]).result;
    const asked = (userText.includes("requests offers for:") || userText.includes("OFFER lines")) ? (userText.split("for:").pop().match(/[a-z0-9]+(?:-[a-z0-9]+)+/g) || []) : [];
    if (!asked.length) {
      return { text: `I am the stand-in model for ${state.store.name}. Ask Kadaikkan to compare a product.` };
    }
    const lines = [];
    for (const id of asked) {
      let found = null;
      for (const product of state.catalog) {
        for (const variant of product.variants) {
          if (variant.id === id) found = { product, variant };
        }
      }
      if (!found) {
        lines.push(`NOT_SOLD store=${state.store.id} variant=${id}`);
        continue;
      }
      const { product, variant } = found;
      const conditional = variant.otherOffers.join(" | ") || "none";
      lines.push(`OFFER store=${state.store.id} variant=${id} youPayINR=${variant.youPayINR} deliveryFeeINR=${variant.deliveryFeeINR} deliveryDays=${variant.deliveryDays} warrantyMonths=${product.warrantyMonths} inStock=${variant.inStock ? "yes" : "no"} conditional=${conditional}`);
    }
    return { text: lines.join("\n") };
  }
  return { text: "OK" };
}

/** Send the CORS headers a browser page needs to call this server. */
function cors(response) {
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Headers", "authorization, content-type, anthropic-dangerous-direct-browser-access");
  response.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
}

const server = createServer((request, response) => {
  cors(response);
  if (request.method === "OPTIONS") {
    response.writeHead(204).end();
    return;
  }
  if (request.method === "GET") {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ object: "list", data: [{ id: "stand-in", object: "model" }] }));
    return;
  }
  let body = "";
  request.on("data", (chunk) => { body += chunk; });
  request.on("end", () => {
    const parsed = JSON.parse(body);
    const step = decide(parsed.messages, parsed.tools);
    const delta = { role: "assistant" };
    if (step.calls) {
      delta.tool_calls = step.calls.map(([name, args], index) => ({ index, id: `call_${Date.now()}_${index}`, type: "function", function: { name, arguments: JSON.stringify(args) } }));
    } else {
      delta.content = step.text;
    }
    console.log(step.calls ? `tool calls: ${step.calls.map((c) => c[0]).join(", ")}` : `reply: ${step.text.slice(0, 120).replace(/\n/g, " / ")}`);
    const chunk = { id: "stand-in", object: "chat.completion.chunk", model: "stand-in", choices: [{ index: 0, delta, finish_reason: step.calls ? "tool_calls" : "stop" }] };
    response.writeHead(200, { "Content-Type": "text/event-stream" });
    response.end(`data: ${JSON.stringify(chunk)}\n\ndata: [DONE]\n\n`);
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Stand-in model on http://127.0.0.1:${PORT}/v1 (not an AI; for trying the flow without a key)`);
});

