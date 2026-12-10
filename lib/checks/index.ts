import type { Invoice } from "@/lib/invoices/schema";
import { invoiceFields } from "@/lib/invoices/boxes";

export type Check = { id: string; label: string; status: "pass" | "warn" | "fail"; reason: string };
export type InvoiceIdentity = { invoiceNumber: string | null };
export const roundMoney = (value: number) => {
  const magnitude = Math.abs(value);
  return (
    (Math.sign(value) * Math.round((magnitude + Number.EPSILON * Math.max(1, magnitude)) * 100)) /
    100
  );
};
const money = (n: number) =>
  n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const close = (a: number, b: number) => Math.abs(roundMoney(a) - roundMoney(b)) <= 0.010000001;

export function isDuplicate(number: string | null, rows: InvoiceIdentity[]) {
  const key = number?.trim().toLowerCase();
  return !!key && rows.some((row) => row.invoiceNumber?.trim().toLowerCase() === key);
}

export function checkInvoice(invoice: Invoice, rows: InvoiceIdentity[] = []): Check[] {
  const results: Check[] = [];
  const compare = (
    id: string,
    label: string,
    expected: number | null,
    actual: number | null,
    suffix = "",
  ) => {
    results.push({
      id,
      label,
      status:
        expected === null || actual === null ? "warn" : close(expected, actual) ? "pass" : "fail",
      reason:
        expected === null || actual === null
          ? "Missing values. Check the document."
          : `${money(expected)} ${close(expected, actual) ? "=" : "≠"} ${money(actual)}${suffix}`,
    });
  };
  invoice.lineItems.forEach((line, i) =>
    compare(
      `line-${i}`,
      `Line ${i + 1}: quantity × price`,
      line.qty.value === null || line.unitPrice.value === null
        ? null
        : roundMoney(line.qty.value * line.unitPrice.value),
      line.lineTotal.value,
    ),
  );
  compare(
    "subtotal",
    "Lines add up",
    invoice.lineItems.length && invoice.lineItems.every((l) => l.lineTotal.value !== null)
      ? roundMoney(invoice.lineItems.reduce((sum, l) => sum + l.lineTotal.value!, 0))
      : null,
    invoice.subtotal.value,
  );
  const { subtotal, discount, taxAmount, total, taxRate } = invoice;
  compare(
    "total",
    "Invoice total",
    subtotal.value === null || taxAmount.value === null
      ? null
      : roundMoney(subtotal.value - (discount.value ?? 0) + taxAmount.value),
    total.value,
    " · net − discount + tax",
  );
  compare(
    "tax",
    "Tax calculation",
    subtotal.value === null || taxRate.value === null
      ? null
      : roundMoney((subtotal.value * taxRate.value) / 100),
    taxAmount.value,
    ` · ${taxRate.value ?? "?"}% of subtotal`,
  );
  const datesKnown = !!invoice.invoiceDate.value && !!invoice.dueDate.value;
  const datesValid = datesKnown && invoice.dueDate.value! > invoice.invoiceDate.value!;
  results.push({
    id: "dates",
    label: "Payment dates",
    status: !datesKnown ? "warn" : datesValid ? "pass" : "fail",
    reason: !datesKnown
      ? "Invoice or due date absent. Review payment timing."
      : `${invoice.invoiceDate.value} → ${invoice.dueDate.value}${datesValid ? " · due after issue" : " · due date must be after issue"}`,
  });
  const currencies = [
    invoice.currency.value,
    ...invoice.lineItems.map((l) => l.currency.value),
  ].filter((s): s is string => s !== null);
  const mismatch = new Set(currencies).size > 1;
  const invalidCurrency = currencies.some((code) => !/^[A-Z]{3}$/.test(code));
  results.push({
    id: "currency",
    label: "Consistent currency",
    status: !invoice.currency.value ? "warn" : mismatch || invalidCurrency ? "fail" : "pass",
    reason: !invoice.currency.value
      ? "Currency is absent. Select it after checking the document."
      : invalidCurrency
        ? "Use a three-letter currency code, such as USD."
        : mismatch
          ? `Conflicting codes: ${[...new Set(currencies)].join(", ")}`
          : `${invoice.currency.value} · no conflicting currency found`,
  });
  results.push({
    id: "duplicate",
    label: "Duplicate invoice",
    status: !invoice.invoiceNumber.value
      ? "warn"
      : isDuplicate(invoice.invoiceNumber.value, rows)
        ? "fail"
        : "pass",
    reason: !invoice.invoiceNumber.value
      ? "No invoice number. Check manually."
      : isDuplicate(invoice.invoiceNumber.value, rows)
        ? `${invoice.invoiceNumber.value} already exists in this session.`
        : `${invoice.invoiceNumber.value} is new to this session.`,
  });
  const fields = invoiceFields(invoice).map((f) => f.field);
  const uncertain = fields.some((f) => f.value !== null && f.confidence !== "high");
  const missing =
    !invoice.vendorName.value?.trim() || !invoice.invoiceDate.value || invoice.total.value === null;
  results.push({
    id: "confidence",
    label: "Field review",
    status: missing || uncertain ? "warn" : "pass",
    reason: missing
      ? "Required ledger details are missing."
      : uncertain
        ? "Some fields have medium or low confidence. Verify them against the document."
        : "Required details present; all detected fields have high confidence.",
  });
  return results;
}
export function overallStatus(checks: Check[]): "Checked" | "Needs review" {
  return checks.every((c) => c.status === "pass") ? "Checked" : "Needs review";
}
