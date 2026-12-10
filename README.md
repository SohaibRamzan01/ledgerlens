# LedgerLens

Drop an invoice. Get a checked spreadsheet row.

[Live demo](https://ledgerlens-sohaib.vercel.app) · [Source](https://github.com/SohaibRamzan01/ledgerlens)

LedgerLens turns invoice and receipt images into editable, checked ledger rows. Built for bookkeepers, accountants, small businesses and finance operations teams. The document stays beside its extracted data, with linked field boxes so every figure can be traced to its source.

## What it does

- Extracts vendor, address, tax ID, invoice number, dates, currency, bill-to details, line items, totals and payment terms.
- Shows confidence and source boxes for every detected field. Missing facts remain null.
- Checks line arithmetic, subtotal, discount/tax/total, tax rate, payment dates, currency and session duplicates using TypeScript.
- Suggests a category with keyword rules; you can override it.
- Adds one row per extraction to a session ledger. Edits update the row and checks. CSV export includes every row, including rows needing review.
- Previews the exact JSON row for Google Sheets in a dialog labelled as a demo. It does not connect to or send data to Sheets, Xero or QuickBooks.

Inputs: PNG, JPG, WebP or PDF, up to 4 MB (4,194,304 bytes). PDF page 1 is rendered in the browser using the installed PDF.js package and a local worker; only the rendered image is sent for extraction. Encrypted or unreadable PDFs return a helpful error.

## How it works

1. Choose a fictional sample or upload a file.
2. A live upload goes to `POST /api/run` as JSON `{ mimeType, dataBase64 }`. The shared `handleRun` enforces request size, rate limits and missing-key handling. The route checks decoded size and file signatures.
3. Gemini Vision returns JSON matching a strict Zod schema. The prompt asks it to preserve printed figures, never invent facts, and return native normalized `[ymin, xmin, ymax, xmax]` boxes.
4. Deterministic checks run independently of AI. Editing fields reruns them immediately. Amounts are rounded to two decimals with a 0.01 tolerance. Tax uses subtotal × percentage; a discounted taxable base needs manual review. An absent discount counts as zero for the total calculation, without filling the absent extracted field.
5. The browser adds a ledger row. Any failed check, missing required detail, medium/low detected-field confidence or missing check input sets Needs review. The receipt intentionally needs a date review because it has no due date.

The page describes an example production workflow: n8n watches a Gmail label, vision extracts the invoice, code checks it, then a checked row goes to Google Sheets or an accounting platform while failures enter a review queue. Those external integrations are not connected in this demo.

## Sample documents and recordings

All vendors, businesses, addresses, tax IDs and domains are fictional. Five standalone designs live in `public/samples/src/`: a USD SaaS invoice, UK office supplies with six items and 20% VAT, a thermal restaurant receipt, a EUR design invoice with a discount, and an equipment invoice with a deliberately wrong total.

`data/samples/invoices.json` lists the target PNG paths and exact document dimensions. Render each HTML at its listed width and height, at device scale factor 1, with no margins or extra page chrome, into `public/samples/<id>.png`. Until PNGs exist, the viewer displays the original same-origin HTML at the same size. Once PNGs are added, refresh the page to use them. Field boxes were generated from those exact HTML positions.

`data/recorded/invoices.json` contains plausible **hand-written placeholder outputs**, each marked `"recorded": "placeholder"`. The UI labels them as placeholders. They are not measured AI quality or performance. Sample playback runs locally and never calls the API. Placeholder timings only pace the pipeline; reduced motion skips playback delays.

To regenerate the fictional HTML and placeholders (this overwrites recordings):

```sh
node scripts/create-samples.mjs
```

After rendering PNGs, start the dev server with a valid Gemini key, then replace the placeholders with real API results:

```sh
npm run record invoices
```

The recorder reads the local PNGs, posts base64 JSON to the real route, and writes the recordings only after all five requests succeed. Real recordings retain the original model and timings and omit the placeholder marker. No real API recording was performed during this implementation.

The time comparison shown in the UI is an estimate, assuming a legible single-page invoice with up to six items and no corrections. It is not a measured benchmark.

## Stack and structure

Next.js 15 App Router, React 19, TypeScript, Tailwind 4, shadcn/ui (Radix), Motion, Lucide, Zod 4, Google GenAI, PDF.js and Vitest. Inter Variable and JetBrains Mono Variable ship locally with Fontsource.

- `lib/lab/*`, `components/lab/*`: reused API, Gemini, rate limiting, timing, replay, run hook and shared interface components.
- `lib/invoices/*`: schema, prompts, categories, coordinate conversion, browser upload/PDF preparation and exports.
- `lib/checks/*`: deterministic invoice validation.
- `components/invoices/*`: linked document viewer, editable data, checks, ledger and signature hero.
- `public/pdf.worker.min.mjs`, `public/pdf-fonts/*`: local PDF.js assets copied from the installed package. Refresh these from the same package version after upgrading PDF.js. Font licenses are included with the assets.
- `tests/*`: checks and rounding, categories, duplicates, CSV safety, box conversion, schemas, shared utilities and route behavior with mocked AI.

## Run locally

Use Node.js 22.13+ (required by the installed PDF.js version) and the dependencies already installed in this folder. No package installation or network access is required for samples or builds.

1. Copy `.env.example` to `.env.local`.
2. Set `GEMINI_API_KEY` for live extraction. Optionally set `GEMINI_MODEL`; the shared default is `gemini-flash-latest`.
3. Run `npm run dev` and open http://localhost:3000.

Without a key, samples and editing/export work fully and the upload tab explains that live extraction is off. Runtime AI calls need outbound connectivity and a valid key. The API key stays on the server.

```sh
npm run build
npm run lint
npm test
npm run typecheck
```

Keep the SVG favicon at `public/favicon.svg`, referenced by metadata in `app/layout.tsx`. Do not use Next.js metadata file conventions or `next/font/google` in this apostrophe-containing project path.

## Data and deployment

Session rows live in React state only. Refreshing or closing the tab clears them, so export first. The app does not persist or log uploads. Live images are sent to Google Gemini and are subject to Google's API data terms. Use fictional documents for the public demo.

Rate limiting is process-local: eight requests per minute and sixty per day per IP. For a deployment with multiple instances, use a shared store and configure the proxy to overwrite `x-forwarded-for`. Duplicate detection covers this browser tab only. CSV fields are quoted and formula-like strings are neutralized. Different currencies are kept separate; the app does not perform currency conversion.

## Built by Sohaib Ramzan — I build this kind of automation for businesses

[Portfolio and contact](https://muhammadsohaib.vercel.app/?project=ledgerlens#contact) · [Hire on Upwork](https://www.upwork.com/freelancers/sohaibramzan) · [GitHub](https://github.com/SohaibRamzan01/ledgerlens)

MIT © 2026 Muhammad Sohaib Ramzan

