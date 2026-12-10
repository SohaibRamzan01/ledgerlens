"use client";
import { Input } from "@/components/ui/input";
import { CATEGORIES, type Category } from "@/lib/invoices/category";
import type { Field, Invoice } from "@/lib/invoices/schema";
import { cn } from "@/lib/utils";
type Props = {
  invoice: Invoice;
  category: Category;
  onCategory: (value: Category) => void;
  onChange: (key: string, value: string | number | null) => void;
  active: string | null;
  onActive: (key: string | null) => void;
  disabled: boolean;
};
const groups = [
  {
    title: "Vendor",
    fields: [
      ["vendorName", "Vendor name"],
      ["vendorAddress", "Address"],
      ["vendorTaxId", "Tax / VAT ID"],
    ],
  },
  {
    title: "Invoice & bill to",
    fields: [
      ["invoiceNumber", "Invoice number"],
      ["invoiceDate", "Invoice date"],
      ["dueDate", "Due date"],
      ["currency", "Currency"],
      ["billTo", "Bill to"],
      ["paymentTerms", "Payment terms"],
    ],
  },
  {
    title: "Totals",
    fields: [
      ["subtotal", "Subtotal"],
      ["taxRate", "Tax rate (%)"],
      ["taxAmount", "Tax amount"],
      ["discount", "Discount"],
      ["total", "Total"],
    ],
  },
];
export function ExtractedForm(props: Props) {
  const { invoice, category, onCategory, onChange, active, onActive, disabled } = props;
  function input(
    key: string,
    label: string,
    field: Field,
    type: "text" | "number" | "date" = "text",
    compact = false,
  ) {
    return (
      <div
        key={key}
        className={cn("min-w-0 rounded-md p-1 transition-colors", active === key && "bg-brand/10")}
        onMouseEnter={() => onActive(key)}
        onMouseLeave={() => onActive(null)}
      >
        <label
          htmlFor={`field-${key}`}
          className={cn("mb-1.5 block text-xs text-muted-foreground", compact && "xl:sr-only")}
        >
          {label}
        </label>
        <Input
          id={`field-${key}`}
          disabled={disabled}
          value={field.value ?? ""}
          type={type}
          min={type === "number" ? 0 : undefined}
          max={key === "taxRate" ? 100 : undefined}
          step={type === "number" ? "any" : undefined}
          placeholder="Not found"
          aria-describedby={`confidence-${key}`}
          onFocus={() => onActive(key)}
          onBlur={() => onActive(null)}
          className={cn(
            "h-11 min-w-0 bg-background/40 text-sm",
            (type !== "text" || key === "invoiceNumber" || key === "currency") &&
              "font-mono text-xs",
          )}
          onChange={(e) => {
            const raw = e.target.value;
            onChange(
              key,
              raw === ""
                ? null
                : type === "number"
                  ? Math.max(
                      0,
                      Math.min(key === "taxRate" ? 100 : Number.MAX_SAFE_INTEGER, Number(raw)),
                    )
                  : key.endsWith("currency") || key === "currency"
                    ? raw.toUpperCase().slice(0, 3)
                    : raw,
            );
          }}
        />
        <span
          id={`confidence-${key}`}
          className="mt-1 flex items-center gap-1.5 text-[10px] text-muted-foreground"
        >
          <span
            aria-hidden="true"
            className={cn(
              "size-1.5 rounded-full",
              field.value === null
                ? "bg-muted-foreground"
                : field.confidence === "high"
                  ? "bg-ok"
                  : field.confidence === "medium"
                    ? "bg-warn"
                    : "bg-bad",
            )}
          />
          {field.value === null
            ? "Absent · enter if known"
            : `${field.confidence[0].toUpperCase()}${field.confidence.slice(1)} confidence`}
        </span>
      </div>
    );
  }
  function group(index: number) {
    const group = groups[index];
    return (
      <fieldset className="min-w-0 border-b pb-5" key={group.title}>
        <legend className="mb-3 text-sm font-semibold">{group.title}</legend>
        <div className="grid min-w-0 gap-x-3 gap-y-2 sm:grid-cols-2">
          {group.fields.map(([key, label]) =>
            input(
              key,
              label,
              invoice[key as keyof Omit<Invoice, "lineItems">],
              ["invoiceDate", "dueDate"].includes(key) ? "date" : index === 2 ? "number" : "text",
            ),
          )}
        </div>
      </fieldset>
    );
  }
  return (
    <div className="space-y-6">
      {group(0)}
      {group(1)}
      <fieldset className="min-w-0 border-b pb-5">
        <legend className="mb-3 flex items-center gap-2 text-sm font-semibold">
          Line items
          <span className="font-mono text-xs font-normal text-muted-foreground">
            {invoice.lineItems.length}
          </span>
        </legend>
        {invoice.lineItems.length === 0 && (
          <p className="text-sm text-warn">No line items found. Review the document.</p>
        )}
        <table className="block w-full table-fixed xl:table">
          <caption className="sr-only">Editable invoice line items</caption>
          <thead className="hidden text-left text-[10px] text-muted-foreground xl:table-header-group">
            <tr>
              <th className="w-[40%] px-1 pb-2 font-normal">Description</th>
              <th className="w-[17%] px-1 pb-2 font-normal">Qty</th>
              <th className="px-1 pb-2 font-normal">Unit price</th>
              <th className="px-1 pb-2 font-normal">Line total</th>
            </tr>
          </thead>
          <tbody className="block xl:table-row-group">
            {invoice.lineItems.map((line, i) => (
              <tr
                key={i}
                className="mb-4 grid min-w-0 grid-cols-3 border-b pb-3 last:mb-0 last:border-b-0 xl:table-row"
              >
                <td className="col-span-3 block min-w-0 align-top xl:table-cell">
                  {input(
                    `lineItems.${i}.description`,
                    `Line ${i + 1} description`,
                    line.description,
                    "text",
                    true,
                  )}
                  {line.currency.value &&
                    input(`lineItems.${i}.currency`, "Line currency", line.currency)}
                </td>
                <td className="block min-w-0 align-top xl:table-cell">
                  {input(`lineItems.${i}.qty`, `Line ${i + 1} quantity`, line.qty, "number", true)}
                </td>
                <td className="block min-w-0 align-top xl:table-cell">
                  {input(
                    `lineItems.${i}.unitPrice`,
                    `Line ${i + 1} unit price`,
                    line.unitPrice,
                    "number",
                    true,
                  )}
                </td>
                <td className="block min-w-0 align-top xl:table-cell">
                  {input(
                    `lineItems.${i}.lineTotal`,
                    `Line ${i + 1} total`,
                    line.lineTotal,
                    "number",
                    true,
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </fieldset>
      {group(2)}
      <div>
        <label htmlFor="category" className="mb-2 block text-sm font-semibold">
          Category
        </label>
        <select
          id="category"
          disabled={disabled}
          value={category}
          onChange={(e) => onCategory(e.target.value as Category)}
          className="h-11 w-full rounded-md border bg-background px-3 text-sm"
        >
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <p className="mt-2 text-xs text-muted-foreground">
          Suggested from the vendor and items. Change it anytime.
        </p>
      </div>
    </div>
  );
}
