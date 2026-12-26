/**
 * The three documents that move through stages, described for people.
 * The LEGAL moves live in each module's state.ts; this file only explains them.
 * <StageTrack> renders it at the top of every document.
 */
export type Stage = { status: string; label: string; now: string; next?: string };
export type Flow = { stages: Stage[]; cancelled: string };

export const SALES_FLOW: Flow = {
  stages: [
    {
      status: "draft",
      label: "Draft",
      now: "Nothing is reserved yet.",
      next: "Sales confirms the order, which reserves stock from the batch that expires first.",
    },
    {
      status: "confirmed",
      label: "Confirmed",
      now: "Stock is reserved and still on the shelf.",
      next: "The warehouse picks the reserved batches and packs them.",
    },
    {
      status: "packed",
      label: "Packed",
      now: "Boxed and waiting for dispatch.",
      next: "The warehouse ships it. That is the moment stock leaves the books.",
    },
    {
      status: "shipped",
      label: "Shipped",
      now: "The goods have left, and the stock ledger shows it.",
      next: "The warehouse marks it delivered once the customer has the goods.",
    },
    { status: "delivered", label: "Delivered", now: "This order is complete." },
  ],
  cancelled: "This order was cancelled. Any stock it had reserved is available again.",
};

export const PURCHASE_FLOW: Flow = {
  stages: [
    {
      status: "draft",
      label: "Draft",
      now: "The supplier has not been committed to anything yet.",
      next: "Purchasing submits it. Below ₹1,00,000 it is approved automatically.",
    },
    {
      status: "pending_approval",
      label: "Approval",
      now: "The value is ₹1,00,000 or more, so a second person has to agree.",
      next: "Finance or operations approves or rejects it. The buyer cannot approve their own order.",
    },
    {
      status: "approved",
      label: "Approved",
      now: "The order stands and the goods are on their way.",
      next: "The warehouse counts the delivery and records batch and expiry.",
    },
    {
      status: "partially_received",
      label: "Part received",
      now: "Some of the goods arrived and are already in stock.",
      next: "The warehouse receives the rest when it arrives.",
    },
    { status: "received", label: "Received", now: "Everything ordered has arrived and is in stock." },
  ],
  cancelled: "This purchase order was cancelled.",
};

export const TRANSFER_FLOW: Flow = {
  stages: [
    {
      status: "draft",
      label: "Draft",
      now: "Nothing has moved yet.",
      next: "The source warehouse dispatches it. Batches are chosen then, soonest expiry first.",
    },
    {
      status: "in_transit",
      label: "In transit",
      now: "This stock has left the source and is not yet available at the destination.",
      next: "The destination receives it, and the units are added to its stock.",
    },
    { status: "received", label: "Received", now: "The goods are in stock at the destination." },
  ],
  cancelled: "This transfer was cancelled before anything moved.",
};
