import type { CustomerSeed, ProductSeed, SupplierSeed } from "./types";

const paise = (rupees: number) => Math.round(rupees * 100);

/** Product row from a compact definition; prices are given in rupees. */
export function product(
  sku: string,
  name: string,
  brand: string,
  category: string,
  o: {
    hsn: string;
    gst: 0 | 5 | 18;
    perCase: number;
    mrp: number;
    sell: number;
    cost: number;
    shelfLife?: number;
    reorder: number;
  },
): ProductSeed {
  return {
    sku,
    name,
    brand,
    category,
    hsnCode: o.hsn,
    gstRateBps: o.gst * 100,
    unitsPerCase: o.perCase,
    mrp: paise(o.mrp),
    sellingPrice: paise(o.sell),
    costPrice: paise(o.cost),
    shelfLifeDays: o.shelfLife ?? null,
    reorderPoint: o.reorder,
  };
}

export function supplier(code: string, name: string, stateCode: string, terms: number): SupplierSeed {
  const letters = code.replace(/[^A-Z]/g, "").slice(-3);
  return {
    code,
    name,
    stateCode,
    gstin: `${stateCode}AAA${letters}1234F1Z5`,
    paymentTermsDays: terms,
    email: `orders@${name.toLowerCase().replace(/[^a-z]+/g, "")}.test`,
  };
}

/** The two trade customers and two chains every template needs, plus the walk-in customer. */
export function customers(
  trade: [name: string, stateCode: string][],
  chains: [name: string, stateCode: string][],
): CustomerSeed[] {
  const row = (
    code: string,
    name: string,
    type: "distributor" | "modern_trade",
    stateCode: string,
    creditLimit: number,
    paymentTermsDays: number,
  ): CustomerSeed => ({
    code,
    name,
    type,
    stateCode,
    gstin: `${stateCode}ABC${code.replace(/[^A-Z]/g, "").slice(0, 2)}5678B1Z2`,
    creditLimit,
    paymentTermsDays,
  });
  return [
    ...trade.map(([name, state], i) => row(`TRD-0${i + 1}`, name, "distributor", state, 20_00_000_00, 21)),
    ...chains.map(([name, state], i) => row(`CHN-0${i + 1}`, name, "modern_trade", state, 45_00_000_00, 45)),
    {
      code: "CUS-WALKIN",
      name: "Walk-in / Online Consumer",
      type: "consumer",
      stateCode: "27",
      gstin: null,
      creditLimit: 0,
      paymentTermsDays: 0,
    },
  ];
}
