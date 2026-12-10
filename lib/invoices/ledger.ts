import type { Invoice } from "./schema";
import type { Category } from "./category";
import { checkInvoice, overallStatus, roundMoney, type InvoiceIdentity } from "@/lib/checks";
export type LedgerRow = {
  id: string;
  date: string | null;
  vendor: string | null;
  invoiceNumber: string | null;
  category: Category;
  net: number | null;
  tax: number | null;
  total: number | null;
  currency: string | null;
  status: "Checked" | "Needs review";
};
export function toLedgerRow(
  invoice: Invoice,
  category: Category,
  rows: InvoiceIdentity[],
  id: string,
): LedgerRow {
  return {
    id,
    date: invoice.invoiceDate.value,
    vendor: invoice.vendorName.value,
    invoiceNumber: invoice.invoiceNumber.value,
    category,
    net:
      invoice.subtotal.value === null
        ? null
        : roundMoney(invoice.subtotal.value - (invoice.discount.value ?? 0)),
    tax: invoice.taxAmount.value,
    total: invoice.total.value,
    currency: invoice.currency.value,
    status: overallStatus(checkInvoice(invoice, rows)),
  };
}
export function sheetRow(row: LedgerRow) {
  const { id: _id, ...data } = row;
  void _id;
  return data;
}
const headers = [
  "date",
  "vendor",
  "invoiceNumber",
  "category",
  "net",
  "tax",
  "total",
  "currency",
  "status",
] as const;
export function exportCsv(rows: LedgerRow[]): string {
  const escape = (v: unknown) => {
    let text = v === null || v === undefined ? "" : String(v);
    // Neutralize spreadsheet formulas, including control-character prefixes.
    if (typeof v === "string" && /^[\s\u0000-\u001f]*[=+@-]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  return [
    headers.map(escape).join(","),
    ...rows.map((row) => headers.map((key) => escape(row[key])).join(",")),
  ].join("\r\n");
}
