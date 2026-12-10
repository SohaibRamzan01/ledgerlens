import type { Box, Field, Invoice } from "./schema";
export function boxToPixels(box: Box, width: number, height: number) {
  return {
    x: (box[1] / 1000) * width,
    y: (box[0] / 1000) * height,
    width: ((box[3] - box[1]) / 1000) * width,
    height: ((box[2] - box[0]) / 1000) * height,
  };
}
export function invoiceFields(invoice: Invoice): { key: string; label: string; field: Field }[] {
  return Object.entries(invoice).flatMap(([key, value]) =>
    key === "lineItems"
      ? invoice.lineItems.flatMap((line, i) =>
          Object.entries(line).map(([k, field]) => ({
            key: `lineItems.${i}.${k}`,
            label: `Line ${i + 1} ${k.replace(/([A-Z])/g, " $1").toLowerCase()}`,
            field,
          })),
        )
      : [{ key, label: key.replace(/([A-Z])/g, " $1"), field: value as Field }],
  );
}
