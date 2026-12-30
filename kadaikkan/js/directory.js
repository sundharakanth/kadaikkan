// Kadaikkan's directory: the stores it asks and the products it can match across them.
// The stores are fictional demo stores. Before hosting, replace each local address with
// the store's https address, here and in kadaikkan.hocon and agent-manifest.json.

/**
 * The participating stores, in the order Kadaikkan asks them.
 */
export const STORES = [
  {
    id: "valimai",
    name: "ValimAI Electronics",
    tamil: "வலிமை",
    meaning: "strength",
    tagline: "The big, strong retailer: the widest range and the fastest delivery, but rarely the cheapest.",
    website: "http://127.0.0.1:8081/",
    network: "http://127.0.0.1:8081/valimai_electronics",
  },
  {
    id: "thiramai",
    name: "ThiramAI Electronics",
    tamil: "திறமை",
    meaning: "skill",
    tagline: "The smart deal-maker: instant discounts plus card and exchange offers, often the lowest price you pay.",
    website: "http://127.0.0.1:8082/",
    network: "http://127.0.0.1:8082/thiramai_electronics",
  },
  {
    id: "nermai",
    name: "NermAI Electronics",
    tamil: "நேர்மை",
    meaning: "honesty",
    tagline: "The honest shop: one fair price with no hidden charges and the longest warranty, but fewer models.",
    website: "http://127.0.0.1:8083/",
    network: "http://127.0.0.1:8083/nermai_electronics",
  },
];

/**
 * The products every demo store may sell, by the variant id they all use, with
 * structured specs. Prices are not here: only the stores know them.
 */
export const PRODUCTS = [
  { variantId: "orbix-nova-5g-8-128", product: "Orbix Nova 5G", variant: "8 GB RAM, 128 GB", category: "Phone", specs: { ramGB: 8, storageGB: 128 } },
  { variantId: "orbix-nova-5g-8-256", product: "Orbix Nova 5G", variant: "8 GB RAM, 256 GB", category: "Phone", specs: { ramGB: 8, storageGB: 256 } },
  { variantId: "orbix-nova-pro-12-256", product: "Orbix Nova Pro", variant: "12 GB RAM, 256 GB", category: "Phone", specs: { ramGB: 12, storageGB: 256 } },
  { variantId: "orbix-nova-pro-12-512", product: "Orbix Nova Pro", variant: "12 GB RAM, 512 GB", category: "Phone", specs: { ramGB: 12, storageGB: 512 } },
  { variantId: "vela-s3-6-128", product: "Vela S3", variant: "6 GB RAM, 128 GB", category: "Phone", specs: { ramGB: 6, storageGB: 128 } },
  { variantId: "vela-s3-8-128", product: "Vela S3", variant: "8 GB RAM, 128 GB", category: "Phone", specs: { ramGB: 8, storageGB: 128 } },
  { variantId: "vela-edge-12-256", product: "Vela Edge", variant: "12 GB RAM, 256 GB", category: "Phone", specs: { ramGB: 12, storageGB: 256 } },
  { variantId: "aruvi-smart-32", product: "Aruvi Smart TV", variant: "32-inch HD Ready", category: "TV", specs: { screenInches: 32, resolution: "HD Ready", panel: "LED" } },
  { variantId: "aruvi-smart-43", product: "Aruvi Smart TV", variant: "43-inch Full HD", category: "TV", specs: { screenInches: 43, resolution: "Full HD", panel: "LED" } },
  { variantId: "aruvi-4k-55", product: "Aruvi 4K UHD TV", variant: "55-inch 4K UHD", category: "TV", specs: { screenInches: 55, resolution: "4K UHD", panel: "LED" } },
  { variantId: "lumora-4k-43", product: "Lumora 4K Smart TV", variant: "43-inch 4K UHD", category: "TV", specs: { screenInches: 43, resolution: "4K UHD", panel: "LED" } },
  { variantId: "lumora-qled-55", product: "Lumora QLED TV", variant: "55-inch QLED", category: "TV", specs: { screenInches: 55, resolution: "4K UHD", panel: "QLED" } },
  { variantId: "lumora-qled-65", product: "Lumora QLED TV", variant: "65-inch QLED", category: "TV", specs: { screenInches: 65, resolution: "4K UHD", panel: "QLED" } },
];
