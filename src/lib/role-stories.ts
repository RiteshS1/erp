import type { Role } from "@/lib/rbac";

export type RoleTask = { label: string; detail: string; href: string };
export type RoleStory = {
  /** One line for role pickers. */
  summary: string;
  /** What the job is and why the business depends on it. */
  story: string;
  tasks: RoleTask[];
  /** What this role deliberately cannot do, and who does it. */
  limits: string;
};

/**
 * What each role is responsible for. Shown when choosing a role, on the dashboard and on
 * the help page. Tasks link only to screens the role may open; see role-stories.test.ts.
 */
export const ROLE_STORIES: Record<Role, RoleStory> = {
  admin: {
    summary: "Runs the system: branding, limits and access",
    story:
      "You keep the system matching the company. You set its name, colour and approval limit, and you can open every screen when someone needs help.",
    tasks: [
      {
        label: "Set the approval limit",
        detail: "Decide which purchases need a second person",
        href: "/settings",
      },
      { label: "Check who did what", detail: "Every change, with a name and a time", href: "/admin/audit" },
      {
        label: "Review products and prices",
        detail: "The list every order reads from",
        href: "/master/products",
      },
      { label: "Clear anything stuck", detail: "Orders waiting for the next step", href: "/sales/orders" },
    ],
    limits: "Even you cannot approve a purchase order you raised. Someone else has to.",
  },
  ops_manager: {
    summary: "Oversees buying, stock and sales every day",
    story:
      "You make sure goods arrive before they run out and leave when they are promised. You step in wherever an order, a delivery or a transfer is held up.",
    tasks: [
      {
        label: "Approve large purchases",
        detail: "Orders at or above the limit wait for you",
        href: "/purchasing/orders?status=pending_approval",
      },
      {
        label: "Watch low stock",
        detail: "Items below their reorder point",
        href: "/inventory/stock?filter=low",
      },
      {
        label: "Rebalance warehouses",
        detail: "Move goods to where they sell",
        href: "/inventory/transfers",
      },
      {
        label: "Unblock orders",
        detail: "Confirmed orders not yet packed",
        href: "/sales/orders?status=confirmed",
      },
    ],
    limits: "You cannot change the company's branding or approval limit. That is the administrator's job.",
  },
  warehouse: {
    summary: "Receives, moves, packs and ships goods",
    story:
      "You are the only team that touches the goods, so stock figures are only as good as your counts. When you receive a delivery, sales can sell it. When you ship an order, it leaves the books.",
    tasks: [
      {
        label: "Pack confirmed orders",
        detail: "The screen names the exact batch to pick",
        href: "/sales/orders?status=confirmed",
      },
      {
        label: "Ship packed orders",
        detail: "Stock goes down at this moment",
        href: "/sales/orders?status=packed",
      },
      {
        label: "Receive deliveries",
        detail: "Count what arrived, not what was ordered",
        href: "/purchasing/orders?status=approved",
      },
      {
        label: "Correct a count",
        detail: "Damage, loss or a recount, with a reason",
        href: "/inventory/adjust",
      },
    ],
    limits:
      "You cannot take orders or buy goods. Sales and purchasing do, so nobody both orders and receives.",
  },
  sales: {
    summary: "Takes orders and promises stock to customers",
    story:
      "You turn a customer's request into an order the whole company can act on. Confirming it reserves the stock, so what you promise is really there.",
    tasks: [
      {
        label: "Create an order",
        detail: "Pick the channel, customer and products",
        href: "/sales/orders/new",
      },
      {
        label: "Confirm drafts",
        detail: "This is what reserves the stock",
        href: "/sales/orders?status=draft",
      },
      {
        label: "Check what is available",
        detail: "On hand minus what is already promised",
        href: "/inventory/stock",
      },
      {
        label: "Follow an order",
        detail: "See whether it is packed or on its way",
        href: "/sales/orders?status=shipped",
      },
    ],
    limits: "You cannot pack or ship. The warehouse does, once your order is confirmed.",
  },
  purchasing: {
    summary: "Buys from suppliers before stock runs out",
    story:
      "You keep the shelves full without tying up money. The system shows what is running low and suggests how much to buy; you choose the supplier and place the order.",
    tasks: [
      {
        label: "See what is running low",
        detail: "Items below their reorder point",
        href: "/inventory/stock?filter=low",
      },
      {
        label: "Raise a purchase order",
        detail: "Fill it from low stock in one click",
        href: "/purchasing/orders/new",
      },
      {
        label: "Submit drafts",
        detail: "Small orders are approved at once",
        href: "/purchasing/orders?status=draft",
      },
      {
        label: "Track deliveries",
        detail: "Approved orders not yet received",
        href: "/purchasing/orders?status=approved",
      },
    ],
    limits: "You cannot approve large orders or receive goods. Finance and the warehouse check them for you.",
  },
  finance: {
    summary: "Approves spending and watches the money",
    story:
      "You are the second pair of eyes on spending. You see what the stock is worth and what is being sold, and large purchases stop until you agree.",
    tasks: [
      {
        label: "Approve or reject purchases",
        detail: "Orders at or above the limit",
        href: "/purchasing/orders?status=pending_approval",
      },
      {
        label: "Check sales and tax",
        detail: "Each order shows its GST",
        href: "/sales/orders?status=delivered",
      },
      {
        label: "Review credit terms",
        detail: "Limits and payment days per customer",
        href: "/master/partners",
      },
      { label: "Trace a decision", detail: "Who approved what, and when", href: "/admin/audit" },
    ],
    limits:
      "You cannot raise orders or change stock. That separation is what makes your approval mean something.",
  },
  viewer: {
    summary: "Sees everything, changes nothing",
    story:
      "You follow the business without being able to alter it. This suits an owner, an investor or a new joiner who needs the facts and not the buttons.",
    tasks: [
      { label: "Read today's position", detail: "Sales, stock value and open work", href: "/dashboard" },
      { label: "Look up any order", detail: "Its stage, items and history", href: "/sales/orders" },
      { label: "See where stock is", detail: "By product and warehouse", href: "/inventory/stock" },
      { label: "Learn the workflow", detail: "The three journeys goods take", href: "/help" },
    ],
    limits: "You cannot create, approve or edit anything, so there are no action buttons on your screens.",
  },
};
