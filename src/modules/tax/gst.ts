import { applyBps } from "@/lib/money";

/**
 * GST calculation for a document line.
 *
 * Supply within a state is split into CGST and SGST; supply across states is charged as
 * IGST. Pure function, with no database access.
 */
export type LineInput = {
  qty: number;
  unitPriceMinor: number;
  discountBps?: number;
  gstRateBps: number;
};

export type LineTax = {
  lineSubtotal: number;
  cgst: number;
  sgst: number;
  igst: number;
  taxAmount: number;
  lineTotal: number;
};

export function calculateLine(line: LineInput, opts: { intraState: boolean }): LineTax {
  if (!Number.isInteger(line.qty) || line.qty <= 0) throw new Error("qty must be a positive integer");
  if (line.unitPriceMinor < 0) throw new Error("unit price cannot be negative");
  const discountBps = line.discountBps ?? 0;
  if (discountBps < 0 || discountBps > 10_000) throw new Error("discount must be between 0% and 100%");

  const gross = line.qty * line.unitPriceMinor;
  const lineSubtotal = gross - applyBps(gross, discountBps);
  const taxAmount = applyBps(lineSubtotal, line.gstRateBps);

  let cgst = 0;
  let sgst = 0;
  let igst = 0;
  if (opts.intraState) {
    /* Split so that cgst + sgst equals taxAmount exactly. */
    cgst = Math.floor(taxAmount / 2);
    sgst = taxAmount - cgst;
  } else {
    igst = taxAmount;
  }

  return { lineSubtotal, cgst, sgst, igst, taxAmount, lineTotal: lineSubtotal + taxAmount };
}

export function calculateDocument(lines: LineInput[], opts: { intraState: boolean }) {
  const computed = lines.map((l) => calculateLine(l, opts));
  const sum = (k: keyof LineTax) => computed.reduce((acc, l) => acc + l[k], 0);
  return {
    lines: computed,
    subtotal: sum("lineSubtotal"),
    cgst: sum("cgst"),
    sgst: sum("sgst"),
    igst: sum("igst"),
    taxTotal: sum("taxAmount"),
    grandTotal: sum("lineTotal"),
  };
}
