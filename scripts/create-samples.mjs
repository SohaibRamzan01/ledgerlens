import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const samples = [
  {
    id: "cloudline",
    title: "SaaS subscription",
    meta: "USD · 2 items · sales tax",
    vendor: "Cloudline Software",
    address: "120 Harbor Lane, Portland, OR 97205",
    taxId: "US-FICTION-01842",
    number: "CL-2026-1042",
    date: "2026-11-02",
    due: "2026-12-02",
    currency: "USD",
    billTo: "Juniper Studio LLC",
    terms: "Net 30. Payment by bank transfer.",
    rate: 8,
    discount: null,
    total: 259.2,
    style: "saas",
    items: [
      ["Workspace subscription · November", 8, 24],
      ["Cloud hosting add-on", 1, 48],
    ],
  },
  {
    id: "paper-and-pine",
    title: "Office supplies",
    meta: "GBP · 6 items · VAT 20%",
    vendor: "Paper & Pine Supply",
    address: "14 Willow Mews, Bristol, BS1 4EX, UK",
    taxId: "GB-FICTION-20481",
    number: "PP-2026-0861",
    date: "2026-11-04",
    due: "2026-12-04",
    currency: "GBP",
    billTo: "Alder Works Ltd",
    terms: "Net 30. VAT at 20% on all goods.",
    rate: 20,
    discount: null,
    total: 216,
    style: "office",
    items: [
      ["A5 recycled notebooks", 4, 8.5],
      ["Black pen sets", 3, 6],
      ["A4 paper reams", 5, 7.2],
      ["Printer toner cartridges", 2, 32],
      ["Window envelopes · box", 1, 12],
      ["Document folders", 8, 2],
    ],
  },
  {
    id: "little-elm",
    title: "Restaurant receipt",
    meta: "USD · thermal receipt",
    vendor: "Little Elm Bistro",
    address: "8 Maple Walk, Portland, OR 97205",
    taxId: null,
    number: "R-1048",
    date: "2026-11-06",
    due: null,
    currency: "USD",
    billTo: null,
    terms: "Paid by card. Thank you for visiting.",
    rate: 8,
    discount: null,
    total: 45.36,
    style: "receipt",
    items: [
      ["Seasonal lunch bowl", 2, 14],
      ["Soup of the day", 1, 6.5],
      ["Filter coffee", 2, 3.75],
    ],
  },
  {
    id: "form-and-field",
    title: "Design agency",
    meta: "EUR · 10% discount",
    vendor: "Form & Field Design",
    address: "22 Rue des Ateliers, Lyon 69002, France",
    taxId: "FR-FICTION-71820",
    number: "FF-2026-0193",
    date: "2026-11-08",
    due: "2026-12-08",
    currency: "EUR",
    billTo: "Birch & Co",
    terms: "Net 30. Loyalty discount 10%. Tax exempt (0%).",
    rate: 0,
    discount: 240,
    total: 2160,
    style: "agency",
    items: [
      ["Brand identity design", 1, 1600],
      ["Website design direction", 1, 800],
    ],
  },
  {
    id: "copper-desk",
    title: "Find the error",
    meta: "USD · total mismatch",
    vendor: "Copper Desk Equipment",
    address: "41 Cedar Avenue, Austin, TX 78701",
    taxId: "US-FICTION-39012",
    number: "CD-2026-0326",
    date: "2026-11-10",
    due: "2026-12-10",
    currency: "USD",
    billTo: "Meadow Office LLC",
    terms: "Net 30. Sales tax 10%.",
    rate: 10,
    discount: null,
    total: 575,
    style: "wrong",
    items: [
      ["Adjustable monitor arm", 3, 120],
      ["Wireless keyboard", 2, 45],
    ],
  },
];
const esc = (s) =>
  String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const fmt = (n) =>
  n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const recordings = {};
const listing = [];
await mkdir(path.join(root, "public/samples/src"), { recursive: true });
await mkdir(path.join(root, "data/samples"), { recursive: true });
await mkdir(path.join(root, "data/recorded"), { recursive: true });
for (const s of samples) {
  const receipt = s.style === "receipt",
    width = receipt ? 420 : 800,
    height = receipt ? 900 : 1050;
  const fragments = [];
  const field = (value, x, y, w, h = 25, className = "", display = value) => {
    if (value === null) return { value: null, box_2d: null, confidence: "low" };
    fragments.push(
      `<div class="field ${className}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">${esc(display)}</div>`,
    );
    return {
      value,
      box_2d: [
        (y / height) * 1000,
        (x / width) * 1000,
        ((y + h) / height) * 1000,
        ((x + w) / width) * 1000,
      ].map(Math.round),
      confidence: "high",
    };
  };
  const label = (text, x, y, w = 260) =>
    fragments.push(
      `<div class="label" style="left:${x}px;top:${y}px;width:${w}px">${esc(text)}</div>`,
    );
  const left = receipt ? 30 : 64,
    right = receipt ? 266 : 590,
    rowY = receipt ? 340 : 390,
    rowHeight = receipt ? 52 : 44;
  label(
    receipt ? "RECEIPT" : "INVOICE",
    receipt ? 30 : 570,
    receipt ? 32 : 60,
    receipt ? 360 : 166,
  );
  const out = {
    vendorName: field(s.vendor, left, receipt ? 76 : 92, receipt ? 360 : 440, 44, "vendor"),
    vendorAddress: field(s.address, left, receipt ? 130 : 149, receipt ? 360 : 500, 30, "address"),
    vendorTaxId: field(s.taxId, left, 185, receipt ? 360 : 400, 24, "address"),
    invoiceNumber: field(
      s.number,
      right - (receipt ? 40 : 50),
      receipt ? 226 : 222,
      receipt ? 162 : 196,
      25,
      "number",
    ),
    invoiceDate: field(
      s.date,
      right - (receipt ? 40 : 50),
      receipt ? 260 : 266,
      receipt ? 162 : 196,
      25,
      "number",
    ),
    dueDate: field(s.due, right - (receipt ? 40 : 50), 310, receipt ? 162 : 196, 25, "number"),
    currency: field(s.currency, receipt ? 226 : 64, receipt ? 296 : 306, 65, 25, "number"),
    billTo: field(s.billTo, left, 260, receipt ? 160 : 330, 30, "billto"),
  };
  label("Invoice / receipt #", receipt ? 30 : 540, receipt ? 228 : 204, receipt ? 190 : 196);
  label("Issued", receipt ? 30 : 540, receipt ? 258 : 248, receipt ? 100 : 196);
  if (s.due) label("Due", 540, 292, 196);
  if (s.billTo) label("BILL TO", left, 238);
  label("Currency", left, receipt ? 298 : 288, 120);
  label("DESCRIPTION", left, rowY - 32, 300);
  if (!receipt) {
    label("QTY", 462, rowY - 32, 52);
    label("UNIT PRICE", 530, rowY - 32, 100);
  }
  label("AMOUNT", receipt ? 300 : 650, rowY - 32, 100);
  out.lineItems = s.items.map(([description, qty, price], i) => {
    const y = rowY + i * rowHeight;
    return {
      description: field(description, left, y, receipt ? 230 : 380, 28, "item"),
      qty: field(
        qty,
        receipt ? 30 : 462,
        receipt ? y + 25 : y,
        52,
        23,
        "number",
        receipt ? `qty ${qty}` : qty,
      ),
      unitPrice: field(
        price,
        receipt ? 104 : 530,
        receipt ? y + 25 : y,
        receipt ? 100 : 104,
        23,
        "number",
        receipt ? `@ ${fmt(price)}` : fmt(price),
      ),
      lineTotal: field(
        qty * price,
        receipt ? 292 : 650,
        y,
        receipt ? 98 : 86,
        28,
        "number amount",
        fmt(qty * price),
      ),
      currency: { value: null, box_2d: null, confidence: "low" },
    };
  });
  const subtotal = s.items.reduce((sum, [, q, p]) => sum + q * p, 0),
    totalY = receipt ? 570 : 710;
  const tx = receipt ? 292 : 620,
    tw = receipt ? 98 : 116;
  label("Subtotal", left, totalY + 2);
  out.subtotal = field(subtotal, tx, totalY, tw, 28, "number amount", fmt(subtotal));
  label("Tax rate", left, totalY + 38);
  out.taxRate = field(s.rate, tx, totalY + 36, tw, 28, "number amount", `${s.rate}%`);
  label("Tax", left, totalY + 74);
  const tax = Math.round(subtotal * s.rate) / 100;
  out.taxAmount = field(tax, tx, totalY + 72, tw, 28, "number amount", fmt(tax));
  if (s.discount !== null) label("Discount", left, totalY + 110);
  out.discount = field(
    s.discount,
    tx,
    totalY + 108,
    tw,
    28,
    "number amount",
    s.discount === null ? "" : fmt(s.discount),
  );
  label(`TOTAL ${s.currency}`, left, totalY + 159);
  out.total = field(
    s.total,
    tx - 20,
    totalY + 150,
    tw + 20,
    40,
    "number amount grand",
    fmt(s.total),
  );
  out.paymentTerms = field(s.terms, left, receipt ? 806 : 945, receipt ? 360 : 672, 40, "terms");
  const css = `*{box-sizing:border-box}html,body{margin:0;width:${width}px;height:${height}px;overflow:hidden}body{position:relative;background:#fcfcfa;color:#202735;font:15px Arial,sans-serif;border-top:12px solid #182936}.field,.label{position:absolute;overflow:hidden}.label{font-size:11px;letter-spacing:1px;color:#68727c;font-weight:600}.vendor{font-size:32px;font-weight:700;letter-spacing:-1px}.address{font-size:13px;color:#626b73}.billto{font-weight:600}.number{font-family:monospace;font-variant-numeric:tabular-nums}.amount{text-align:right}.grand{font-size:27px;font-weight:bold;border-top:2px solid currentColor;padding-top:6px}.terms{font-size:12px;line-height:20px;color:#5d6670}footer{position:absolute;bottom:30px;left:${left}px;font-size:10px;color:#757575}.office{border-top-color:#2c6256;background:#fffef7;font-family:Georgia,serif}.office .vendor{font-family:Georgia,serif}.agency{border-top:30px solid #5c315f;background:#f5f0f5}.agency .vendor{color:#5c315f;font-size:35px}.agency .grand{color:#5c315f}.wrong{border-top-color:#a4482a;background:#fffaf4}.wrong .vendor{color:#8e3e26}.receipt{border-top:0;background:#faf9f3;font-family:monospace}.receipt .vendor{font-size:27px;text-align:center}.receipt .address{text-align:center;font-size:12px}.receipt .label{font-family:monospace}.receipt .grand{border-top:1px dashed currentColor}.receipt .terms{text-align:center}.receipt footer{width:360px;text-align:center}`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=${width}"><title>${esc(s.vendor)} · ${esc(s.number)}</title><style>${css}</style></head><body class="${s.style}">${fragments.join("\n")}<footer>Fictional sample · ${s.id}.example · Not a payment request</footer></body></html>`;
  await writeFile(path.join(root, `public/samples/src/${s.id}.html`), html);
  listing.push({
    id: s.id,
    title: s.title,
    meta: s.meta,
    image: `/samples/${s.id}.png`,
    width,
    height,
  });
  recordings[s.id] = {
    mode: "sample",
    recorded: "placeholder",
    model: "placeholder",
    totalMs: 2800,
    steps: [
      { id: "upload", label: "Upload", ms: 80 },
      { id: "read", label: "Read document", ms: 2200 },
      { id: "extract", label: "Extract fields", ms: 360 },
      { id: "check", label: "Check the maths", ms: 120 },
      { id: "ledger", label: "Add to ledger", ms: 40 },
    ],
    output: out,
  };
}
await writeFile(
  path.join(root, "data/samples/invoices.json"),
  JSON.stringify(listing, null, 2) + "\n",
);
await writeFile(
  path.join(root, "data/recorded/invoices.json"),
  JSON.stringify(recordings, null, 2) + "\n",
);
console.log(
  "Created five fictional HTML invoices and placeholder results. Render HTML at the dimensions in data/samples/invoices.json.",
);
