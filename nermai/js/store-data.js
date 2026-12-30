// NermAI Electronics's own data: who the store is, what it sells, at what price.
// Sample data for a fictional demo store. Every brand, product, price and address is
// fictional. The rules that work on this data are in catalog.js, the same in every store.
//
// Variant ids are the same in every Kadaikkan demo store, so a comparison assistant can
// match one product across stores.

/**
 * The store's identity and its texts that the page and the order use.
 */
export const STORE = {
  "id": "nermai",
  "name": "NermAI Electronics",
  "network": "nermai_electronics",
  "orderPrefix": "NER",
  "deliveryFeeINR": 0,
  "pickup": "Store pickup at NermAI Electronics, ready within 4 hours",
  "cartNote": "or store pickup within 4 hours",
  "maxPerVariant": 2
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
    warrantyMonths: 24,
    variants: [
      { id: "orbix-nova-5g-8-128", label: "8 GB RAM, 128 GB", price: 18299, mrp: 18299, instantDiscount: 0, otherOffers: [], stock: 6, deliveryDays: 3 },
      { id: "orbix-nova-5g-8-256", label: "8 GB RAM, 256 GB", price: 20299, mrp: 20299, instantDiscount: 0, otherOffers: [], stock: 0, deliveryDays: 4 },
    ],
  },
  {
    id: "vela-s3",
    category: "phone",
    brand: "Vela",
    name: "Vela S3",
    highlights: "6.5-inch LCD display, 50 MP camera, 6,000 mAh battery",
    colours: ["Midnight", "Mint"],
    warrantyMonths: 24,
    variants: [
      { id: "vela-s3-6-128", label: "6 GB RAM, 128 GB", price: 12299, mrp: 12299, instantDiscount: 0, otherOffers: [], stock: 8, deliveryDays: 3 },
      { id: "vela-s3-8-128", label: "8 GB RAM, 128 GB", price: 13799, mrp: 13799, instantDiscount: 0, otherOffers: [], stock: 3, deliveryDays: 3 },
    ],
  },
  {
    id: "aruvi-smart",
    category: "tv",
    brand: "Aruvi",
    name: "Aruvi Smart TV",
    highlights: "LED panel, built-in apps, two HDMI ports, 20 W speakers",
    colours: ["Black"],
    warrantyMonths: 24,
    variants: [
      { id: "aruvi-smart-32", label: "32-inch HD Ready", price: 11290, mrp: 11290, instantDiscount: 0, otherOffers: [], stock: 5, deliveryDays: 4 },
      { id: "aruvi-smart-43", label: "43-inch Full HD", price: 18690, mrp: 18690, instantDiscount: 0, otherOffers: [], stock: 4, deliveryDays: 4 },
    ],
  },
  {
    id: "aruvi-4k",
    category: "tv",
    brand: "Aruvi",
    name: "Aruvi 4K UHD TV",
    highlights: "4K UHD panel, HDR10, three HDMI ports, 30 W speakers",
    colours: ["Black"],
    warrantyMonths: 24,
    variants: [
      { id: "aruvi-4k-55", label: "55-inch 4K UHD", price: 36490, mrp: 36490, instantDiscount: 0, otherOffers: [], stock: 2, deliveryDays: 5 },
    ],
  },
  {
    id: "lumora-qled",
    category: "tv",
    brand: "Lumora",
    name: "Lumora QLED TV",
    highlights: "QLED panel, 120 Hz motion, HDR10+, 40 W speakers",
    colours: ["Slate"],
    warrantyMonths: 24,
    variants: [
      { id: "lumora-qled-55", label: "55-inch QLED", price: 40490, mrp: 40490, instantDiscount: 0, otherOffers: [], stock: 2, deliveryDays: 5 },
    ],
  },
];

/**
 * The store's facts by topic. The page renders them and the assistant reads them.
 */
export const FACTS = {
  demo: "NermAI Electronics is a fictional demo store. Products, brands, prices and stock are sample data. No payment is taken and nothing is shipped.",
  address: "NermAI Electronics, 27 Unmai Street, Velur (a fictional town).",
  hours: "Open Monday to Saturday, 10 am to 8 pm. Closed on Sundays.",
  contact: "Call 1800-000-0002 (a demo number).",
  offers: "One fair price: the MRP is what you pay. No inflated MRPs, no instant discounts, and no card or exchange offers.",
  delivery: "Free home delivery on every order, in 3 to 5 days. Delivery days count from the order day.",
  pickup: "Store pickup is free. Orders are ready within 4 hours during opening hours.",
  warranty: "Every product has a 24-month warranty: 12 months from the maker and 12 more from NermAI, at no extra cost.",
  returns: "15-day replacement if the product arrives damaged or faulty, and 7-day returns for unopened boxes.",
  installation: "Free wall-mount or stand installation for TVs, within 2 days of delivery.",
  limits: "Up to 2 units of each variant per order.",
};
