import type { Invoice } from "./schema";
export const CATEGORIES = [
  "Software",
  "Office supplies",
  "Travel",
  "Meals",
  "Utilities",
  "Professional services",
  "Equipment",
  "Other",
] as const;
export type Category = (typeof CATEGORIES)[number];
const rules: [Category, RegExp][] = [
  ["Software", /\b(saas|software|subscription|cloud|hosting|licen[cs]e)\b/i],
  ["Office supplies", /\b(stationery|paper|pens?|notebooks?|office supplies|toner)\b/i],
  ["Travel", /\b(flight|hotel|train|taxi|airfare|travel)\b/i],
  ["Meals", /\b(restaurant|cafe|café|bistro|lunch|dinner|meal|coffee)\b/i],
  ["Utilities", /\b(electricity|water|gas|broadband|utilities)\b/i],
  ["Professional services", /\b(design|agency|consulting|legal|accounting|advisory)\b/i],
  ["Equipment", /\b(laptop|monitor|printer|equipment|keyboard|computer)\b/i],
];
export function suggestCategory(invoice: Invoice): Category {
  const text = [
    invoice.vendorName.value,
    ...invoice.lineItems.map((l) => l.description.value),
  ].join(" ");
  return rules.find(([, pattern]) => pattern.test(text))?.[0] ?? "Other";
}
