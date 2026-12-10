"use client";
import { Check, ScanLine, ArrowRight, FileSpreadsheet } from "lucide-react";
export function HeroVisual() {
  return (
    <div
      className="hero-machine"
      role="img"
      aria-label="Illustrative invoice extraction: a scan highlights Cloudline Software, the invoice number, and 259.20 USD, then adds a checked spreadsheet row."
    >
      <div className="machine-top">
        <span className="flex items-center gap-2">
          <ScanLine className="size-4 text-brand" />
          Document → data
        </span>
        <span className="text-muted-foreground">Illustrative preview</span>
      </div>
      <div className="machine-document">
        <div className="flex items-center justify-between border-b pb-5">
          <span className="text-base font-semibold tracking-tight">
            cloudline<span className="text-brand">.</span>
          </span>
          <span className="font-mono text-[10px] text-muted-foreground">INVOICE</span>
        </div>
        <div className="hero-field hero-field-a mt-5">
          <span className="text-xs font-medium">Cloudline Software</span>
          <span className="hero-field-tag">Vendor</span>
        </div>
        <div className="mt-4 flex justify-between text-[10px] text-muted-foreground">
          <span>Invoice number</span>
          <span className="hero-field hero-field-b font-mono text-foreground">CL-2026-1042</span>
        </div>
        <div className="mt-6 space-y-3 text-[10px] text-muted-foreground">
          <div className="flex justify-between">
            <span>Workspace subscription</span>
            <span className="font-mono">192.00</span>
          </div>
          <div className="flex justify-between">
            <span>Cloud hosting</span>
            <span className="font-mono">48.00</span>
          </div>
          <div className="flex justify-between border-t pt-3">
            <span>Tax · 8%</span>
            <span className="font-mono">19.20</span>
          </div>
        </div>
        <div className="mt-5 flex items-center justify-between border-t pt-4 text-xs font-semibold">
          <span>Total USD</span>
          <span className="hero-field hero-field-c font-mono text-base">259.20</span>
        </div>
        <div className="hero-scan" />
      </div>
      <div className="hero-link">
        <ArrowRight className="size-5" />
        <span className="hero-particle" />
      </div>
      <div className="machine-ledger">
        <div className="flex items-center gap-2 border-b px-4 py-3 text-xs">
          <FileSpreadsheet className="size-4 text-brand" />
          Session ledger
        </div>
        <div className="grid grid-cols-[1fr_auto] gap-3 px-4 py-3 text-[10px] text-muted-foreground">
          <span>VENDOR / INVOICE</span>
          <span>TOTAL</span>
        </div>
        <div className="hero-result px-4 pb-4">
          <div className="flex justify-between gap-3 text-xs">
            <span className="font-medium">Cloudline Software</span>
            <span className="font-mono">259.20</span>
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-muted-foreground">
            <span className="font-mono">CL-2026-1042</span>
            <span>USD</span>
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-ok/10 px-2 py-1 text-[10px] font-medium text-ok">
            <Check className="size-3" />
            Checked
          </span>
        </div>
      </div>
      <div className="machine-bottom">
        <Check className="size-3.5 text-ok" />
        <span>The figures match. The source stays in sight.</span>
      </div>
    </div>
  );
}
