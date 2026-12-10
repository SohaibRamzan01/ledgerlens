"use client";
import { useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  FileUp,
  ScanLine,
  ShieldCheck,
  FileSpreadsheet,
  LockKeyhole,
  CircleAlert,
  ArrowDown,
} from "lucide-react";
import {
  SiteHeader,
  Hero,
  Section,
  PipelineStrip,
  InputTabs,
  SamplePicker,
  RunButton,
  ModeBadge,
  JsonDrawer,
  ErrorState,
  UnderTheHood,
  CtaFooter,
} from "@/components/lab";
import { Logo } from "@/components/brand/Logo";
import { useRun } from "@/lib/lab/use-run";
import type { RunResult } from "@/lib/lab/types";
import {
  PIPELINE,
  invoiceRunSchema,
  type Invoice,
  type Field,
  type ImageInput,
} from "@/lib/invoices/schema";
import { suggestCategory, type Category } from "@/lib/invoices/category";
import { checkInvoice } from "@/lib/checks";
import { toLedgerRow } from "@/lib/invoices/ledger";
import { prepareUpload, type Upload } from "@/lib/invoices/upload";
import samples from "@/data/samples/invoices.json";
import recorded from "@/data/recorded/invoices.json";
import { HeroVisual } from "./hero-visual";
import { DocumentViewer } from "./document-viewer";
import { ExtractedForm } from "./extracted-form";
import { ChecksCard } from "./checks-card";
import { LedgerTable } from "./ledger-table";

const recordings: Record<string, RunResult<Invoice>> = Object.fromEntries(
  Object.entries(recorded).map(([id, result]) => [id, invoiceRunSchema.parse(result)]),
);
type Entry = { id: string; invoice: Invoice; category: Category };
export function LedgerLens({
  liveEnabled,
  availableImages,
}: {
  liveEnabled: boolean;
  availableImages: string[];
}) {
  const [tab, setTab] = useState("samples");
  const [selected, setSelected] = useState(samples[0].id);
  const [invoice, setInvoice] = useState<Invoice | null>(recordings[samples[0].id].output);
  const [category, setCategory] = useState<Category>("Software");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [upload, setUpload] = useState<Upload | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [displayRun, setDisplayRun] = useState<RunResult<Invoice> | null>(
    recordings[samples[0].id],
  );
  const [pulse, setPulse] = useState(0);
  const [announcement, setAnnouncement] = useState(
    "Sample preview ready. Run it to add a ledger row.",
  );
  const fileRef = useRef<HTMLInputElement>(null);
  const runLock = useRef(false);
  const runner = useRun<ImageInput, Invoice>(PIPELINE);
  const reduced = useReducedMotion();
  const busy = runner.status === "running" || uploading;
  const sample = samples.find((s) => s.id === selected)!;
  const rows = entries.map((entry) =>
    toLedgerRow(
      entry.invoice,
      entry.category,
      entries
        .filter((e) => e.id !== entry.id)
        .map((e) => ({ invoiceNumber: e.invoice.invoiceNumber.value })),
      entry.id,
    ),
  );
  const others = rows.filter((r) => r.id !== activeId);
  const checks = invoice ? checkInvoice(invoice, others) : [];
  const source =
    tab === "samples"
      ? {
          name: sample.title,
          width: sample.width,
          height: sample.height,
          ...(availableImages.includes(sample.id)
            ? { src: sample.image }
            : { html: `/samples/src/${sample.id}.html` }),
        }
      : upload
        ? { name: upload.name, width: upload.width, height: upload.height, src: upload.src }
        : { name: "Your document", width: 800, height: 1050 };

  function preview(id: string) {
    setSelected(id);
    setInvoice(structuredClone(recordings[id].output));
    setCategory(suggestCategory(recordings[id].output));
    setActiveId(null);
    setActive(null);
    setDisplayRun(recordings[id]);
    setAnnouncement("Sample preview ready. Run it to add a ledger row.");
  }
  function highlight(key: string | null) {
    const focused = document.activeElement?.id ?? "";
    setActive(
      key ??
        (focused.startsWith("field-")
          ? focused.slice(6)
          : focused.startsWith("box-")
            ? focused.slice(4)
            : null),
    );
  }
  function changeTab(value: string) {
    if (busy) return;
    setTab(value);
    setActiveId(null);
    setActive(null);
    if (value === "samples") preview(selected);
    else {
      setInvoice(null);
      setDisplayRun(null);
      setAnnouncement("Upload a document to begin.");
    }
  }
  async function selectFile(file?: File) {
    if (!file || busy) return;
    setUploading(true);
    setUploadError(null);
    setInvoice(null);
    setDisplayRun(null);
    setActiveId(null);
    setUpload(null);
    try {
      const next = await prepareUpload(file);
      setUpload(next);
      setAnnouncement(`${file.name} ready. Extract to add a ledger row.`);
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "Could not read this document. Try another file.",
      );
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }
  async function run() {
    if (runLock.current || busy || (tab === "own" && !upload)) return;
    runLock.current = true;
    setAnnouncement("Reading document. The ledger row will appear when checks finish.");
    try {
      const result =
        tab === "samples"
          ? await runner.runSample(recordings[selected])
          : await runner.runLive(upload!.input);
      if (result) {
        const next = structuredClone(result.output),
          nextCategory = suggestCategory(next),
          id = crypto.randomUUID();
        setInvoice(next);
        setCategory(nextCategory);
        setActiveId(id);
        setDisplayRun(result);
        setActive(null);
        setPulse((p) => p + 1);
        setEntries((previous) => [...previous, { id, invoice: next, category: nextCategory }]);
        setAnnouncement(
          `Added ${next.vendorName.value ?? "invoice"} to the session ledger. Review the fields and checks below.`,
        );
      } else setAnnouncement("Extraction did not complete. Try again or use a sample.");
    } finally {
      runLock.current = false;
    }
  }
  function update(next: Invoice, nextCategory = category) {
    setInvoice(next);
    setCategory(nextCategory);
    if (activeId)
      setEntries((previous) =>
        previous.map((e) =>
          e.id === activeId ? { ...e, invoice: next, category: nextCategory } : e,
        ),
      );
  }
  function changeField(key: string, value: string | number | null) {
    if (!invoice) return;
    const next = structuredClone(invoice);
    const parts = key.split(".");
    const field =
      parts[0] === "lineItems"
        ? next.lineItems[Number(parts[1])][parts[2] as keyof Invoice["lineItems"][number]]
        : next[key as keyof Omit<Invoice, "lineItems">];
    (field as Field).value = value;
    field.confidence = "high";
    update(next);
  }
  const ownInput = (
    <div className="space-y-3">
      <div
        className={`relative flex min-h-44 flex-col items-center justify-center rounded-xl border border-dashed p-6 text-center has-focus-visible:ring-2 has-focus-visible:ring-ring ${dragging ? "border-brand bg-brand/10" : "bg-background/40"}`}
        onDragOver={(e) => {
          e.preventDefault();
          if (!busy) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void selectFile(e.dataTransfer.files[0]);
        }}
      >
        <FileUp className="mb-3 size-6 text-brand" aria-hidden="true" />
        <label
          htmlFor="invoice-upload"
          className="flex min-h-11 cursor-pointer items-center text-sm font-medium underline decoration-brand/50 underline-offset-4"
        >
          {uploading
            ? "Preparing document…"
            : upload
              ? "Choose a different document"
              : "Choose an invoice or drop it here"}
        </label>
        <input
          ref={fileRef}
          type="file"
          id="invoice-upload"
          accept="image/png,image/jpeg,image/webp,application/pdf"
          disabled={busy}
          className="sr-only"
          onChange={(e) => void selectFile(e.target.files?.[0])}
        />
        <p className="mt-1 text-xs text-muted-foreground">
          PNG, JPG, WebP or PDF · max 4 MB · PDF page 1 only
        </p>
        {upload && (
          <p className="mt-3 max-w-full break-all font-mono text-xs text-brand">
            {upload.name}
            {upload.pdf ? " · page 1 rendered locally" : ""}
          </p>
        )}
      </div>
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <LockKeyhole className="size-3.5 shrink-0" aria-hidden="true" />
        Live extraction sends the image to Gemini. This app does not save it.
      </p>
      {uploadError && (
        <p role="alert" className="flex gap-2 text-sm text-bad">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {uploadError}
        </p>
      )}
    </div>
  );

  return (
    <>
      <SiteHeader>
        <Logo />
      </SiteHeader>
      <main id="main">
        <Hero
          title="Drop an invoice. Get a checked spreadsheet row."
          subtitle="For bookkeepers, accountants and finance teams. Read the document, check the maths, and keep every figure linked to its source."
          primaryCta="Try an invoice"
          visual={<HeroVisual />}
        />
        <Section id="try" className="pt-10 md:pt-12">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
            <div>
              <h2 className="text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
                Less typing. More certainty.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
                Try a fictional invoice. See what was read, fix anything that needs it, and export a
                clean row.
              </p>
            </div>
            <a
              href="#session-ledger"
              className="flex min-h-11 items-center gap-2 text-sm text-brand"
            >
              View ledger
              <ArrowDown className="size-4" aria-hidden="true" />
            </a>
          </div>
          <div className="min-w-0 overflow-hidden rounded-xl border bg-card workspace-shadow">
            <div className="border-b p-4 sm:p-6">
              <InputTabs
                liveEnabled={liveEnabled}
                value={tab}
                onValueChange={changeTab}
                disabled={busy}
                samples={
                  <SamplePicker
                    samples={samples}
                    selected={selected}
                    onSelect={preview}
                    disabled={busy}
                  />
                }
                own={ownInput}
              />
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                <RunButton
                  onRun={() => void run()}
                  loading={runner.status === "running"}
                  disabled={uploading || (tab === "own" && (!upload || !liveEnabled))}
                  label={tab === "samples" ? "Extract sample invoice" : "Extract invoice"}
                />
                <p className="max-w-64 text-xs leading-5 text-muted-foreground">
                  {tab === "samples"
                    ? "Fictional documents. Samples run locally and never call the API."
                    : "Only page 1 is extracted. Check the result before using it."}
                </p>
              </div>
            </div>
            <div className="border-b px-5 py-6 sm:px-6">
              <PipelineStrip steps={runner.steps} />
            </div>
            <p className="sr-only" aria-live="polite">
              {announcement}
            </p>
            {runner.error && (
              <div className="p-5">
                <ErrorState
                  message={runner.error}
                  onRetry={() => void run()}
                  onSample={() => changeTab("samples")}
                />
              </div>
            )}
            <div className="grid min-w-0 lg:grid-cols-2">
              <DocumentViewer
                key={`${tab}-${selected}-${upload?.name ?? "none"}`}
                source={source}
                invoice={invoice}
                active={active}
                onActive={highlight}
                pulse={pulse}
              />
              <div
                role="region"
                aria-label="Editable extraction and checks"
                tabIndex={0}
                className="min-w-0 p-4 sm:p-6 lg:max-h-[976px] lg:overflow-y-auto"
              >
                <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold">Extracted data</h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {activeId
                        ? "Edits update the ledger row and checks."
                        : invoice
                          ? "Sample preview · run to add to ledger"
                          : "Fields appear after extraction."}
                    </p>
                  </div>
                  {displayRun && <JsonDrawer result={{ ...displayRun, output: invoice }} />}
                </div>
                {displayRun && (
                  <div className="mb-5">
                    <ModeBadge {...displayRun} />
                  </div>
                )}
                {invoice ? (
                  <motion.div
                    key={pulse}
                    initial={reduced ? false : { opacity: 0.7, scale: 0.98, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ duration: reduced ? 0 : 0.4, ease: [0.2, 0, 0, 1] }}
                  >
                    <ExtractedForm
                      invoice={invoice}
                      category={category}
                      onCategory={(value) => update(invoice, value)}
                      onChange={changeField}
                      active={active}
                      onActive={highlight}
                      disabled={busy}
                    />
                    <ChecksCard checks={checks} />
                  </motion.div>
                ) : (
                  <div className="flex min-h-64 flex-col items-center justify-center gap-4 text-center">
                    <ScanLine className="size-8 text-muted-foreground" aria-hidden="true" />
                    <p className="max-w-64 text-sm leading-6 text-muted-foreground">
                      {busy
                        ? "Reading the document and checking the figures…"
                        : "Your document on the left. Its data, right here."}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
          <div id="session-ledger" className="scroll-mt-24">
            <LedgerTable
              rows={rows}
              disabled={busy}
              onRemove={(id) => {
                setEntries((previous) => previous.filter((e) => e.id !== id));
                if (id === activeId) setActiveId(null);
              }}
            />
          </div>
          <p className="mt-6 text-xs leading-6 text-muted-foreground">
            About 4 min of typing and checking per invoice → under 30 s (estimate). Assumes a
            legible, single-page invoice with up to 6 items and no corrections. Actual review and AI
            times vary.
          </p>
        </Section>
        <Section className="border-y py-14 md:py-20">
          <h2 className="text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">What it handles</h2>
          <div className="mt-9 grid gap-8 md:grid-cols-3">
            {[
              {
                icon: ScanLine,
                title: "Any layout. No templates.",
                text: "Invoices and receipts from different vendors, with field locations you can inspect.",
              },
              {
                icon: ShieldCheck,
                title: "The maths gets a second look.",
                text: "Line items, tax, dates and duplicates are checked in code. Problems come with a reason.",
              },
              {
                icon: FileSpreadsheet,
                title: "Ready for your spreadsheet.",
                text: "Export this session to CSV. Preview the exact row for a Google Sheets integration.",
              },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title}>
                <Icon className="mb-4 size-6 text-brand" aria-hidden="true" />
                <h3 className="text-base font-semibold tracking-tight">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </Section>
        <UnderTheHood
          steps={[
            {
              title: "An invoice arrives",
              description:
                "In a production workflow, n8n watches a Gmail label or an upload folder. This demo starts with a sample or your file.",
            },
            {
              title: "Vision reads the page",
              description:
                "Gemini returns a strict Zod-validated structure, confidence labels and field boxes. Missing facts stay blank.",
            },
            {
              title: "Code checks the figures",
              description:
                "TypeScript checks the maths, currency, dates and session duplicates. Anything uncertain goes to review.",
            },
            {
              title: "A checked row moves on",
              description:
                "This demo exports CSV and previews a Sheets row. A custom build can append to Google Sheets, Xero or QuickBooks and route failures to a review queue.",
            },
          ]}
          stack={[
            "Next.js",
            "Gemini Vision",
            "Zod",
            "n8n",
            "Google Sheets API",
            "Xero / QuickBooks",
          ]}
        />
      </main>
      <CtaFooter />
    </>
  );
}
