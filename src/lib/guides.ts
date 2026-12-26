/** Contextual help, one entry per screen, shown in a collapsed panel under the page title. */
export const GUIDES = {
  salesOrders: [
    "Orders from every channel land in this one list, because they all sell from the same stock.",
    "Sales confirms an order; the warehouse packs and ships it. The buttons you see depend on your role.",
    "Marketplace orders arrive through an API already confirmed. You only step in if stock runs short.",
  ],
  newSalesOrder: [
    "Saving creates a draft. Stock is reserved later, when the order is confirmed.",
    "The total here is an estimate. The server works out prices and GST again when you save.",
    "Distributor and supermarket orders need a customer, since they are invoiced on credit.",
  ],
  stock: [
    "On hand is what is in the building. Available is what you can still sell. The difference is reserved for orders.",
    "These figures cannot be typed over. They change only through receipts, shipments, transfers and adjustments.",
    "A red figure is below the reorder point: buy more or transfer it in.",
  ],
  adjust: [
    "Use this after a physical count, or when goods are damaged or expired.",
    "Pick the exact batch, so expiry dates stay correct.",
    "You cannot remove units reserved for an order. Cancel or ship that order first.",
  ],
  transfers: [
    "Large deliveries go to the central warehouse; transfers then feed the regional ones and the shops.",
    "Between dispatch and receipt the goods count in neither place, so nobody can sell stock that is on a truck.",
  ],
  newTransfer: [
    "Saving creates a draft and moves nothing.",
    "Batches are picked for you at dispatch, soonest expiry first.",
  ],
  movements: [
    "Adding up every line for a product and warehouse gives exactly its stock on hand.",
    "Lines are never edited or deleted. A mistake is corrected with a new, opposite line.",
  ],
  purchaseOrders: [
    "Purchasing raises the order, finance or operations approves large ones, and the warehouse receives the goods.",
    "Splitting these jobs means no one person can order goods, approve them and confirm they arrived.",
  ],
  newPurchaseOrder: [
    "“Fill from low stock” lists what is below its reorder point here and suggests enough to reach twice that level.",
    "Suggestions are rounded up to full cases, because suppliers ship cartons.",
  ],
  products: [
    "This is master data: sales, stock and purchasing all read products from here, so a fix here applies everywhere.",
    "Orders keep the price they were placed at. Changing a price never alters past orders.",
  ],
  warehouses: [
    "The state decides the tax. A sale inside the state charges CGST + SGST; across a border it charges IGST.",
    "Low-stock alerts cover the distribution centres only, since shops are topped up by transfer.",
  ],
  partners: ["The state decides which GST applies. Payment terms say how long an invoice may stay unpaid."],
  channels: [
    "Each channel has a default warehouse that its orders are shipped from.",
    "Marketplaces send orders to the address shown, using a secret key. Sending the same order twice is harmless.",
  ],
  settings: [
    "The colour marks the current page, stage and day on every screen. Everyone sees the change on their next page.",
    "The approval limit decides which purchase orders stop for a second person. Orders already submitted keep their status.",
    "Every change here is written to the audit log with the old and new values.",
  ],
  audit: [
    "Every change of state is recorded with who did it and when. Nobody can edit this list from the app.",
    "The history on each order is this same log, filtered to that order.",
  ],
} as const satisfies Record<string, readonly string[]>;

export type GuideId = keyof typeof GUIDES;
