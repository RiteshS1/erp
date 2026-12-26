import type { industryEnum } from "@/db/schema";

export type Industry = (typeof industryEnum.enumValues)[number];

export type IndustryProfile = {
  label: string;
  /** Who the template is for. */
  summary: string;
  /** What is different from the other templates. */
  difference: string;
  /** Vocabulary used in navigation, tables and forms. */
  terms: { products: string; batch: string; batches: string };
  /** Whether goods expire. Hides expiry columns and alerts when false. */
  tracksExpiry: boolean;
  /** Default approval limit for purchase orders, in minor units. */
  approvalLimit: number;
  brandColor: string;
  /** Examples for the setup preview. */
  sampleName: string;
  sampleProducts: [string, string, string];
};

/**
 * Industry templates. Presentation and defaults live here; the starting data of each
 * template is in src/db/packs.
 */
export const INDUSTRIES: Record<Industry, IndustryProfile> = {
  consumer_goods: {
    label: "Consumer goods",
    summary: "Snacks, drinks, personal and home care",
    difference: "Batches with expiry dates, whole-case buying, distributor and supermarket orders",
    terms: { products: "Products", batch: "Batch", batches: "batches" },
    tracksExpiry: true,
    approvalLimit: 1_00_000_00,
    brandColor: "#ffc717",
    sampleName: "Harvest Pantry",
    sampleProducts: ["Crunchy Masala Chips 50g", "Fizz Cola 750ml", "Neem Fresh Soap 100g"],
  },
  pharmacy: {
    label: "Pharmacy",
    summary: "Medicines and health products",
    difference: "Every strip traceable by batch, short-dated stock flagged, hospital and chemist orders",
    terms: { products: "Medicines", batch: "Batch", batches: "batches" },
    tracksExpiry: true,
    approvalLimit: 2_00_000_00,
    brandColor: "#0f766e",
    sampleName: "Sanjeevani Pharma",
    sampleProducts: ["Paracetamol 650mg, 15 tablets", "Oral Rehydration Salts 21g", "Digital Thermometer"],
  },
  electronics: {
    label: "Electronics",
    summary: "Phones, audio and accessories",
    difference: "Production lots instead of expiry dates, higher order values, dealer and store orders",
    terms: { products: "Devices", batch: "Lot", batches: "lots" },
    tracksExpiry: false,
    approvalLimit: 5_00_000_00,
    brandColor: "#1d4ed8",
    sampleName: "Voltline Electronics",
    sampleProducts: ["Wireless Earbuds S2", "65W Fast Charger", "Smart Watch Active"],
  },
  fashion: {
    label: "Fashion",
    summary: "Clothing and footwear by size and colour",
    difference: "One line per size, dye lots instead of expiry dates, boutique and department store orders",
    terms: { products: "Styles", batch: "Dye lot", batches: "dye lots" },
    tracksExpiry: false,
    approvalLimit: 1_50_000_00,
    brandColor: "#be185d",
    sampleName: "Indigo Lane",
    sampleProducts: ["Linen Shirt, white, M", "Handloom Kurta, indigo, L", "Canvas Sneakers, size 8"],
  },
  building_materials: {
    label: "Building materials",
    summary: "Cement, paint, pipes and fittings",
    difference: "Heavy bulk orders to contractors, cement and paint that go off, hardware that does not",
    terms: { products: "Materials", batch: "Lot", batches: "lots" },
    tracksExpiry: true,
    approvalLimit: 3_00_000_00,
    brandColor: "#c2410c",
    sampleName: "Neev Building Supplies",
    sampleProducts: ["OPC 53 Cement 50kg", "Exterior Emulsion 20L, white", "PVC Pipe 110mm, 3m"],
  },
};

export const INDUSTRY_IDS = Object.keys(INDUSTRIES) as [Industry, ...Industry[]];
