/**
 * Every piece of ERP or tax jargon the interface uses, explained once.
 * <Term id="fefo"> shows the entry as a tooltip; /help lists them all.
 * Writing: say what it is, then why it matters here. Two sentences at most.
 */
export const GLOSSARY = {
  sku: {
    term: "SKU",
    text: "Stock keeping unit: the unique code for one sellable item. A 50g and a 150g pack of the same chips are two SKUs.",
  },
  onHand: {
    term: "On hand",
    text: "Units physically in the building, including those already promised to orders.",
  },
  reserved: {
    term: "Reserved",
    text: "Units promised to confirmed orders that have not shipped yet. They are still on the shelf.",
  },
  available: {
    term: "Available",
    text: "On hand minus reserved. This is what can still be sold.",
  },
  reorderPoint: {
    term: "Reorder point",
    text: "When available stock drops below this number, it is time to buy or transfer more.",
  },
  batch: {
    term: "Batch",
    text: "Units made together, sharing one batch number and expiry date. Tracking it lets you recall exactly the affected cartons.",
  },
  fefo: {
    term: "FEFO",
    text: "First expired, first out: the batch that expires soonest is picked first, so less stock goes to waste.",
  },
  adjustment: {
    term: "Adjustment",
    text: "A correction after counting, damage or expiry. It is saved as a new ledger entry with a reason, so the old figure stays visible.",
  },
  transfer: {
    term: "Stock transfer",
    text: "Moving goods between your own warehouses. Stock leaves the source on dispatch and is added at the destination on receipt.",
  },
  inTransit: {
    term: "In transit",
    text: "Dispatched but not received. The goods belong to neither warehouse's stock until they are received.",
  },
  ledger: {
    term: "Stock ledger",
    text: "A bank statement for stock: one line for every unit in or out. Lines are only ever added, never edited.",
  },
  po: {
    term: "Purchase order",
    text: "A formal request to a supplier listing items, quantities and agreed prices.",
  },
  grn: {
    term: "GRN",
    text: "Goods receipt note: the record of what actually arrived, with batch and expiry. Stock goes up when it is posted.",
  },
  approval: {
    term: "Approval limit",
    text: "Purchase orders of ₹1,00,000 or more need a second person to approve them. The buyer can never approve their own.",
  },
  gst: {
    term: "GST",
    text: "Goods and Services Tax, India's sales tax. The rate depends on the product.",
  },
  cgstSgst: {
    term: "CGST + SGST",
    text: "When seller and buyer are in the same state, GST is split equally between the central and state governments.",
  },
  igst: {
    term: "IGST",
    text: "When goods cross a state border, the whole GST amount goes to the centre as one integrated tax.",
  },
  placeOfSupply: {
    term: "Place of supply",
    text: "The state the goods are delivered to. Compared with the warehouse's state, it decides between CGST + SGST and IGST.",
  },
  gstin: {
    term: "GSTIN",
    text: "A business's 15-character GST registration number. The first two digits are its state code.",
  },
  hsn: {
    term: "HSN",
    text: "Harmonised System code: the international product category that decides the GST rate.",
  },
  mrp: {
    term: "MRP",
    text: "Maximum retail price printed on the pack. Selling above it is illegal in India, so orders that try are blocked.",
  },
  case: {
    term: "Case",
    text: "Units packed in one carton. Distributors buy whole cases, so purchase suggestions round up to them.",
  },
  channel: {
    term: "Sales channel",
    text: "Where an order comes from: distributors, supermarkets, your website, a marketplace or your own shops.",
  },
  externalRef: {
    term: "Channel reference",
    text: "The order number on the marketplace. If the same order is sent twice, this is how the duplicate is spotted.",
  },
  creditLimit: {
    term: "Credit limit",
    text: "The most a customer may owe you at one time.",
  },
  terms: {
    term: "Payment terms",
    text: "Days allowed between invoice and payment.",
  },
  atCost: {
    term: "At cost",
    text: "Valued at what you paid for the goods, not what you will sell them for.",
  },
} as const;

export type GlossaryId = keyof typeof GLOSSARY;
