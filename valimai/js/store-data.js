// ValimAI Electronics' own data: who the store is, what it sells, at what price.
// Sample data for a fictional demo store. Every brand, product, price and address is
// fictional. The rules that work on this data are in catalog.js, the same in every store.
//
// Variant ids are the same in every Kadaikkan demo store, so a comparison assistant can
// match one product across stores.

/**
 * The store's identity and its texts that the page and the order use.
 */
export const STORE = {
  id: "valimai",
  name: "ValimAI Electronics",
  network: "valimai_electronics",
  orderPrefix: "VAL",
  deliveryFeeINR: 0,
  pickup: "Store pickup at ValimAI Electronics, ready within 2 hours",
  cartNote: "or store pickup within 2 hours",
  maxPerVariant: 2,
};

/**
 * Phones and TVs. Prices are whole rupees. instantDiscount comes off the price at
 * checkout. otherOffers are conditions-apply offers that are only described, never
 * applied. deliveryDays counts from the order day.
 */
export const PRODUCTS = [
  {
    id: "orbix-nova-5g",
    category: "phone",
    brand: "Orbix",
    name: "Orbix Nova 5G",
    highlights: "6.6-inch AMOLED display, 50 MP camera, 5,000 mAh battery",
    colours: ["Graphite", "Sea Blue"],
    warrantyMonths: 12,
    variants: [
      { id: "orbix-nova-5g-8-128", label: "8 GB RAM, 128 GB", price: 18999, mrp: 21999, instantDiscount: 0, otherOffers: [], stock: 14, deliveryDays: 1 },
      { id: "orbix-nova-5g-8-256", label: "8 GB RAM, 256 GB", price: 20999, mrp: 23999, instantDiscount: 0, otherOffers: [], stock: 6, deliveryDays: 1 },
    ],
  },
  {
    id: "orbix-nova-pro",
    category: "phone",
    brand: "Orbix",
    name: "Orbix Nova Pro",
    highlights: "6.7-inch 120 Hz AMOLED display, 200 MP camera, 65 W charging",
    colours: ["Titan Grey", "Ivory"],
    warrantyMonths: 12,
    variants: [
      { id: "orbix-nova-pro-12-256", label: "12 GB RAM, 256 GB", price: 32999, mrp: 37999, instantDiscount: 0, otherOffers: [], stock: 8, deliveryDays: 1 },
      { id: "orbix-nova-pro-12-512", label: "12 GB RAM, 512 GB", price: 36999, mrp: 41999, instantDiscount: 0, otherOffers: [], stock: 0, deliveryDays: 2 },
    ],
  },
  {
    id: "vela-s3",
    category: "phone",
    brand: "Vela",
    name: "Vela S3",
    highlights: "6.5-inch LCD display, 50 MP camera, 6,000 mAh battery",
    colours: ["Midnight", "Mint"],
    warrantyMonths: 12,
    variants: [
      { id: "vela-s3-6-128", label: "6 GB RAM, 128 GB", price: 12499, mrp: 14999, instantDiscount: 0, otherOffers: [], stock: 20, deliveryDays: 1 },
      { id: "vela-s3-8-128", label: "8 GB RAM, 128 GB", price: 13999, mrp: 15999, instantDiscount: 0, otherOffers: [], stock: 9, deliveryDays: 1 },
    ],
  },
  {
    id: "vela-edge",
    category: "phone",
    brand: "Vela",
    name: "Vela Edge",
    highlights: "6.8-inch curved AMOLED display, 50 MP periscope camera, 5,200 mAh battery",
    colours: ["Black Pearl"],
    warrantyMonths: 12,
    variants: [
      { id: "vela-edge-12-256", label: "12 GB RAM, 256 GB", price: 44999, mrp: 49999, instantDiscount: 0, otherOffers: [], stock: 4, deliveryDays: 2 },
    ],
  },
  {
    id: "aruvi-smart",
    category: "tv",
    brand: "Aruvi",
    name: "Aruvi Smart TV",
    highlights: "LED panel, built-in apps, two HDMI ports, 20 W speakers",
    colours: ["Black"],
    warrantyMonths: 12,
    variants: [
      { id: "aruvi-smart-32", label: "32-inch HD Ready", price: 11490, mrp: 13990, instantDiscount: 0, otherOffers: [], stock: 10, deliveryDays: 2 },
      { id: "aruvi-smart-43", label: "43-inch Full HD", price: 18990, mrp: 22990, instantDiscount: 0, otherOffers: [], stock: 7, deliveryDays: 2 },
    ],
  },
  {
    id: "aruvi-4k",
    category: "tv",
    brand: "Aruvi",
    name: "Aruvi 4K UHD TV",
    highlights: "4K UHD panel, HDR10, three HDMI ports, 30 W speakers",
    colours: ["Black"],
    warrantyMonths: 12,
    variants: [
      { id: "aruvi-4k-55", label: "55-inch 4K UHD", price: 36990, mrp: 44990, instantDiscount: 0, otherOffers: [], stock: 5, deliveryDays: 2 },
    ],
  },
  {
    id: "lumora-4k",
    category: "tv",
    brand: "Lumora",
    name: "Lumora 4K Smart TV",
    highlights: "4K UHD panel, Dolby-style surround mode, voice remote",
    colours: ["Slate"],
    warrantyMonths: 12,
    variants: [
      { id: "lumora-4k-43", label: "43-inch 4K UHD", price: 26990, mrp: 31990, instantDiscount: 0, otherOffers: [], stock: 6, deliveryDays: 2 },
    ],
  },
  {
    id: "lumora-qled",
    category: "tv",
    brand: "Lumora",
    name: "Lumora QLED TV",
    highlights: "QLED panel, 120 Hz motion, HDR10+, 40 W speakers",
    colours: ["Slate"],
    warrantyMonths: 12,
    variants: [
      { id: "lumora-qled-55", label: "55-inch QLED", price: 42990, mrp: 52990, instantDiscount: 2000, otherOffers: [], stock: 3, deliveryDays: 2 },
      { id: "lumora-qled-65", label: "65-inch QLED", price: 61990, mrp: 74990, instantDiscount: 0, otherOffers: [], stock: 2, deliveryDays: 3 },
    ],
  },
];

/**
 * The store's facts by topic. The page renders them and the assistant reads them.
 */
export const FACTS = {
  demo: "ValimAI Electronics is a fictional demo store. Products, brands, prices and stock are sample data. No payment is taken and nothing is shipped.",
  address: "ValimAI Electronics, 14 Minnal Street, Velur (a fictional town).",
  hours: "Open every day, 10 am to 9 pm.",
  contact: "Call 1800-000-0000 (a demo number).",
  offers: "Prices shown already include any instant discount. ValimAI runs no card or exchange offers.",
  delivery: "Free home delivery on every order. Most items arrive in 1 to 2 days, a few in 3. Delivery days count from the order day.",
  pickup: "Store pickup is free. Orders are ready within 2 hours during opening hours.",
  warranty: "Every product has a 12-month manufacturer warranty. ValimAI sells no extended warranty.",
  returns: "7-day replacement if the product arrives damaged or faulty. No returns for change of mind.",
  installation: "Free wall-mount or stand installation for TVs, within 3 days of delivery.",
  limits: "Up to 2 units of each variant per order.",
};
