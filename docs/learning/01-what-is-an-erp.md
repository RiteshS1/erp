# 1 · What an ERP is, and how this one is used

## The one-sentence version

An ERP (Enterprise Resource Planning) system is **one database that every department of a
company works in**, so that when sales takes an order, the warehouse, purchasing and finance
all see the consequences immediately, without anyone retyping anything.

Without an ERP, a 700-person FMCG company runs on emailed Excel sheets: sales promises stock
that the warehouse doesn't have, purchasing re-orders what is already in transit, and finance
finds out at month-end. An ERP replaces that with a **single source of truth**.

## Our company: Aurora Consumer Goods (fictional)

| Fact           | Value                                                                                                            |
| -------------- | ---------------------------------------------------------------------------------------------------------------- |
| Industry       | FMCG: snacks, biscuits, beverages, personal care, home care, staples                                             |
| Size           | ~700 employees, 5 locations, 16 demo SKUs (real companies have 2,000 to 50,000)                                  |
| Warehouses     | 1 central DC (Bhiwandi), 2 regional DCs (Delhi, Bengaluru), 1 dark store (Mumbai), 1 own store (Pune)            |
| Sales channels | General Trade (distributors), Modern Trade (supermarkets), own website (D2C), Amazon, Flipkart, own stores (POS) |
| Tax            | Indian GST: CGST+SGST within a state, IGST across states                                                         |

## A day in the system: the two core flows

### Order-to-Cash (selling)

```
Distributor phones in ─▶ Sales creates SO (draft)
                         │
                         ▼ confirm
            Stock RESERVED (FEFO: soonest-expiring batch first)
                         │
                         ▼ pack ─▶ ship
            Stock ISSUED (ledger: −96 units, batch B2600A)
                         │
                         ▼ deliver ─▶ (next phase: invoice ─▶ payment ─▶ ledger)
```

A marketplace order follows the same path, except that it arrives through a **webhook**
(`POST /api/channels/AMZ/orders`) and is confirmed automatically.

### Procure-to-Pay (buying), schema done, screens in the next phase

```
Stock below reorder point ─▶ Purchasing raises PO ─▶ (≥ ₹1 lakh) Finance approves
   ─▶ Supplier delivers ─▶ Warehouse records GRN (batch + expiry) ─▶ stock +
   ─▶ Supplier bill matched to PO and GRN ("3-way match") ─▶ payment
```

### Inventory in between

- **Transfers**: the central DC sends stock to the regional DCs (`draft → in_transit → received`).
  While in transit the stock belongs to neither warehouse, a classic ERP subtlety.
- **Adjustments**: cycle counts, damage and expiry write-offs, always with a reason and an audit entry.
- **Ledger**: every unit that ever moved, and why.

## Which modules we built, and which we deliberately left out

You researched three industry patterns. An ERP is only good if it fits its business, so here is the judgement:

| Capability                                                       | FMCG / E-com?                                     | Decision                                                                  |
| ---------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------- |
| Multi-warehouse stock + transfers                                | Core                                              | ✅ Built                                                                  |
| Batch / expiry tracking, FEFO                                    | Core for food & personal care                     | ✅ Built                                                                  |
| Purchasing, approvals, goods receipt                             | Core                                              | ✅ Schema + service next                                                  |
| Order fulfilment (reserve → pack → ship)                         | Core                                              | ✅ Built                                                                  |
| Multi-channel order intake (marketplaces, D2C)                   | Core for e-com                                    | ✅ Built (idempotent webhook)                                             |
| High-volume SKU tracking (barcodes, pagination, SQL aggregation) | Core                                              | ✅ Designed in (barcode column, paged lists, GROUP BY reports)            |
| Multi-store POS + billing + inventory sync                       | Useful (we own a few stores)                      | 🟡 Modelled as a channel + store warehouse; a POS screen is a later phase |
| Route / vendor coordination                                      | Useful for distribution                           | 🟡 Later: delivery routes per distributor                                 |
| Finance: GST invoices, AR/AP, general ledger                     | Core                                              | 🟡 Next phase                                                             |
| Resource utilisation, timesheets                                 | ❌ Services businesses (consulting, IT, agencies) | ✗ Left out                                                                |
| Subscription / contract billing                                  | ❌ Services / SaaS businesses                     | ✗ Left out                                                                |
| Client reporting per project                                     | ❌ Agencies                                       | ✗ Left out                                                                |

**Why leave things out?** Every module adds tables, permissions, tests and screens that someone
must maintain. Timesheets mean nothing to a biscuit warehouse. Real ERP vendors (SAP, Oracle,
Odoo, ERPNext) sell modules separately for exactly this reason. Being able to say no to scope
is part of building big software.

## Why an ERP is NOT "just another web app"

| A typical CRUD web app              | An ERP                                                                        |
| ----------------------------------- | ----------------------------------------------------------------------------- |
| Editing a row is fine               | **Posted records are never edited**: you reverse them (ledgers, audit)        |
| Floats for prices are "fine"        | **Money is integer paise**; rounding errors are legal problems                |
| Two users rarely touch the same row | **Concurrency is constant**: 40 pickers, 3 marketplaces, 1 last unit of stock |
| Retries are rare                    | **Webhooks retry**: every external entry point must be idempotent             |
| Roles: user / admin                 | **Separation of duties**: who raises a PO must not be who approves it         |
| Status is a free-text field         | **State machines**: you can't ship what wasn't packed                         |
| Deleting is OK                      | **Audit trail**: "who changed this and when" is a compliance requirement      |
| Numbers are just ids                | **Gap-free document numbers** (GST law), tax rules per state, MRP law         |
| Data volume is modest               | Millions of ledger rows → indexes, SQL aggregation, pagination                |

Each of these is implemented in this codebase. See [05-data-integrity-patterns.md](05-data-integrity-patterns.md).

## Many channels, one stock pool

The core idea that makes multi-channel work on a single app:

1. **Every channel creates the same kind of document**: a `sales_order` with a `channel_id`.
   Amazon, a distributor and the website differ only in how the order _arrives_ (API, form, POS).
2. **Every order reserves stock from the same `stock_levels` table**, protected by row locks and
   CHECK constraints, so two channels can never sell the same unit.
3. **Channel-specific rules are data, not code**: default warehouse per channel, minimum shelf
   life per channel type, API key per channel.
4. **Reporting groups by channel** (see the dashboard's "Sales by channel").
