// ThiramAI Electronics's own data: who the store is, what it sells, at what price.
// Sample data for a fictional demo store. Every brand, product, price and address is
// fictional. The rules that work on this data are in catalog.js, the same in every store.
//
// Variant ids are the same in every Kadaikkan demo store, so a comparison assistant can
// match one product across stores.

/**
 * The store's identity and its texts that the page and the order use.
 */
export const STORE = {
  "id": "thiramai",
  "name": "ThiramAI Electronics",
  "network": "thiramai_electronics",
  "orderPrefix": "THI",
  "deliveryFeeINR": 0,
  "pickup": "Store pickup at ThiramAI Electronics, ready the next day",
  "cartNote": "or store pickup the next day",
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
    warrantyMonths: 12,
    variants: [
      { id: "orbix-nova-5g-8-128", label: "8 GB RAM, 128 GB", price: 18499, mrp: 21999, instantDiscount: 500, otherOffers: ["Thiram Card: extra 5% off, up to ₹1,000.", "Exchange bonus up to ₹2,000 for an old phone, checked at delivery."], stock: 10, deliveryDays: 2 },
      { id: "orbix-nova-5g-8-256", label: "8 GB RAM, 256 GB", price: 20499, mrp: 23999, instantDiscount: 500, otherOffers: ["Thiram Card: extra 5% off, up to ₹1,000.", "Exchange bonus up to ₹2,000 for an old phone, checked at delivery."], stock: 4, deliveryDays: 2 },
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
      { id: "orbix-nova-pro-12-256", label: "12 GB RAM, 256 GB", price: 31999, mrp: 37999, instantDiscount: 1500, otherOffers: ["Thiram Card: extra 5% off, up to ₹1,500.", "Exchange bonus up to ₹3,000 for an old phone, checked at delivery."], stock: 5, deliveryDays: 3 },
      { id: "orbix-nova-pro-12-512", label: "12 GB RAM, 512 GB", price: 35999, mrp: 41999, instantDiscount: 1500, otherOffers: ["Thiram Card: extra 5% off, up to ₹1,500.", "Exchange bonus up to ₹3,000 for an old phone, checked at delivery."], stock: 0, deliveryDays: 3 },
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
      { id: "vela-s3-6-128", label: "6 GB RAM, 128 GB", price: 11999, mrp: 14999, instantDiscount: 0, otherOffers: ["Thiram Card: extra 5% off, up to ₹1,000."], stock: 15, deliveryDays: 2 },
      { id: "vela-s3-8-128", label: "8 GB RAM, 128 GB", price: 13499, mrp: 15999, instantDiscount: 0, otherOffers: ["Thiram Card: extra 5% off, up to ₹1,000."], stock: 6, deliveryDays: 2 },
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
      { id: "aruvi-smart-32", label: "32-inch HD Ready", price: 10990, mrp: 13990, instantDiscount: 500, otherOffers: ["Thiram Card: extra 5% off, up to ₹1,000."], stock: 8, deliveryDays: 3 },
      { id: "aruvi-smart-43", label: "43-inch Full HD", price: 18490, mrp: 22990, instantDiscount: 1000, otherOffers: ["Thiram Card: extra 5% off, up to ₹1,000."], stock: 5, deliveryDays: 3 },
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
      { id: "aruvi-4k-55", label: "55-inch 4K UHD", price: 35990, mrp: 44990, instantDiscount: 0, otherOffers: ["Thiram Card: extra 5% off, up to ₹1,500."], stock: 3, deliveryDays: 4 },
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
      { id: "lumora-4k-43", label: "43-inch 4K UHD", price: 25990, mrp: 31990, instantDiscount: 1000, otherOffers: ["Thiram Card: extra 5% off, up to ₹1,500."], stock: 4, deliveryDays: 4 },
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
      { id: "lumora-qled-55", label: "55-inch QLED", price: 41990, mrp: 52990, instantDiscount: 3000, otherOffers: ["Thiram Card: extra 5% off, up to ₹1,500."], stock: 3, deliveryDays: 4 },
    ],
  },
];

/**
 * The store's facts by topic. The page renders them and the assistant reads them.
 */
export const FACTS = {
  demo: "ThiramAI Electronics is a fictional demo store. Products, brands, prices and stock are sample data. No payment is taken and nothing is shipped.",
  address: "ThiramAI Electronics, 3 Kalai Road, Velur (a fictional town).",
  hours: "Open every day, 11 am to 10 pm.",
  contact: "Call 1800-000-0001 (a demo number).",
  offers: "Instant discounts are already taken off the price you pay. Thiram Card and exchange offers have conditions: they are described for information and are not applied in this demo.",
  delivery: "Free home delivery on every order. Phones arrive in 2 to 3 days, TVs in 3 to 4. Delivery days count from the order day.",
  pickup: "Store pickup is free. Orders are ready the next day during opening hours.",
  warranty: "Every product has a 12-month manufacturer warranty.",
  returns: "10-day replacement if the product arrives damaged or faulty. No returns for change of mind.",
  installation: "TV installation costs ₹499, booked after delivery.",
  limits: "Up to 2 units of each variant per order.",
};
