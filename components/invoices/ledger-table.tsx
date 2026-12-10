"use client";
import { useState } from "react";
import { Download, FileSpreadsheet, Trash2, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { exportCsv, sheetRow, type LedgerRow } from "@/lib/invoices/ledger";
import { Status } from "./checks-card";
export function LedgerTable({
  rows,
  onRemove,
  disabled,
}: {
  rows: LedgerRow[];
  onRemove: (id: string) => void;
  disabled: boolean;
}) {
  const [selectedId, setSelectedId] = useState("");
  const selected = rows.find((r) => r.id === selectedId) ?? rows.at(-1);
  const json = selected ? JSON.stringify(sheetRow(selected), null, 2) : "{}";
  function download() {
    const url = URL.createObjectURL(
      new Blob(["\uFEFF", exportCsv(rows)], { type: "text/csv;charset=utf-8;" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "ledgerlens-ledger.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 120);
  }
  const amount = (n: number | null) =>
    n === null
      ? "—"
      : n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (
    <section className="mt-8 min-w-0 rounded-xl border bg-card" aria-label="Session ledger">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b p-5">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <FileSpreadsheet className="size-5 text-brand" aria-hidden="true" />
            Session ledger
            <span className="ml-1 font-mono text-xs text-muted-foreground">
              {rows.length} {rows.length === 1 ? "row" : "rows"}
            </span>
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Rows stay in this tab. Export before you leave.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={!rows.length} onClick={download}>
            <Download aria-hidden="true" />
            Export CSV
          </Button>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" disabled={!rows.length}>
                <FileSpreadsheet aria-hidden="true" />
                Send to Google Sheets (demo)
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
              <DialogHeader>
                <DialogTitle>Send to Google Sheets</DialogTitle>
                <DialogDescription>
                  Demo: shows the row that would be sent. Nothing is sent or connected.
                </DialogDescription>
              </DialogHeader>
              <label htmlFor="sheet-row" className="text-sm font-medium">
                Row to preview
              </label>
              <select
                id="sheet-row"
                className="h-11 min-w-0 rounded-md border bg-background px-3 text-sm"
                value={selected?.id ?? ""}
                onChange={(e) => setSelectedId(e.target.value)}
              >
                {rows.map((row, i) => (
                  <option key={row.id} value={row.id}>
                    {i + 1}. {row.vendor ?? "Unknown vendor"} · {row.invoiceNumber ?? "No number"}
                  </option>
                ))}
              </select>
              <pre
                tabIndex={0}
                aria-label="Exact JSON row to append"
                className="max-h-96 overflow-auto rounded-lg border bg-background p-4 font-mono text-xs leading-6"
              >
                {json}
              </pre>
              <Button
                variant="outline"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(json);
                    toast.success("Row JSON copied");
                  } catch {
                    toast.error("Select the JSON and copy it manually.");
                  }
                }}
              >
                <Copy aria-hidden="true" />
                Copy row JSON
              </Button>
            </DialogContent>
          </Dialog>
        </div>
      </div>
      {!rows.length ? (
        <div className="px-6 py-12 text-center">
          <FileSpreadsheet
            className="mx-auto mb-4 size-7 text-muted-foreground"
            aria-hidden="true"
          />
          <p className="text-sm font-medium">Your first row starts with one invoice.</p>
          <p className="mt-2 text-xs text-muted-foreground">
            Run a sample or upload a document. Each run adds a row here.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-xs">
              <caption className="sr-only">Extracted invoices in this browser session</caption>
              <thead className="border-b text-muted-foreground">
                <tr>
                  {[
                    "Date",
                    "Vendor",
                    "Invoice #",
                    "Category",
                    "Net",
                    "Tax",
                    "Total",
                    "Currency",
                    "Status",
                    "",
                  ].map((h, i) => (
                    <th scope="col" className="px-3 py-3 font-normal whitespace-nowrap" key={i}>
                      {h || <span className="sr-only">Remove</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-muted/40">
                    <td className="px-3 py-4 font-mono whitespace-nowrap">{row.date ?? "—"}</td>
                    <td className="max-w-40 px-3 py-4">{row.vendor ?? "Unknown"}</td>
                    <td className="px-3 py-4 font-mono">{row.invoiceNumber ?? "—"}</td>
                    <td className="px-3 py-4">{row.category}</td>
                    {[row.net, row.tax, row.total].map((value, i) => (
                      <td key={i} className="px-3 py-4 text-right font-mono whitespace-nowrap">
                        {amount(value)}
                      </td>
                    ))}
                    <td className="px-3 py-4 font-mono">{row.currency ?? "—"}</td>
                    <td className="px-3 py-4">
                      <Status status={row.status} />
                    </td>
                    <td className="px-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${row.invoiceNumber ?? row.vendor}`}
                        disabled={disabled}
                        onClick={() => onRemove(row.id)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="divide-y md:hidden">
            {rows.map((row) => (
              <article key={row.id} className="p-4">
                <div className="flex justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold">{row.vendor ?? "Unknown vendor"}</h4>
                    <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                      {row.date ?? "No date"} · {row.invoiceNumber ?? "No number"}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${row.invoiceNumber ?? row.vendor}`}
                    disabled={disabled}
                    onClick={() => onRemove(row.id)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
                <dl className="mt-4 grid grid-cols-3 gap-3 text-xs">
                  {[
                    ["Net", amount(row.net)],
                    ["Tax", amount(row.tax)],
                    [row.currency ?? "Total", amount(row.total)],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd className="mt-1 font-mono">{value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground">{row.category}</span>
                  <Status status={row.status} />
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
