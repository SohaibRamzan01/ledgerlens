import { z } from "zod";

export const MAX_FILE_BYTES = 4 * 1024 * 1024;
export const boxSchema = z
  .tuple([
    z.number().min(0).max(1000),
    z.number().min(0).max(1000),
    z.number().min(0).max(1000),
    z.number().min(0).max(1000),
  ])
  .refine((b) => b[2] > b[0] && b[3] > b[1], "Box must have positive area");
export type Box = z.infer<typeof boxSchema>;
const field = <T extends z.ZodType>(value: T) =>
  z.object({
    value: value.nullable(),
    box_2d: boxSchema.nullable(),
    confidence: z.enum(["high", "medium", "low"]),
  });
const text = field(z.string().max(2000));
const number = field(z.number().finite().nonnegative());
const date = field(z.iso.date());
export const invoiceSchema = z.object({
  vendorName: text,
  vendorAddress: text,
  vendorTaxId: text,
  invoiceNumber: text,
  invoiceDate: date,
  dueDate: date,
  currency: field(z.string().regex(/^[A-Z]{3}$/)),
  billTo: text,
  lineItems: z
    .array(
      z.object({
        description: text,
        qty: number,
        unitPrice: number,
        lineTotal: number,
        currency: field(z.string().regex(/^[A-Z]{3}$/)),
      }),
    )
    .max(100),
  subtotal: number,
  taxRate: field(z.number().finite().min(0).max(100)),
  taxAmount: number,
  discount: number,
  total: number,
  paymentTerms: text,
});
export type Invoice = z.infer<typeof invoiceSchema>;
export const invoiceRunSchema = z.object({
  mode: z.enum(["sample", "live"]),
  recorded: z.literal("placeholder").optional(),
  model: z.string(),
  totalMs: z.number().nonnegative(),
  steps: z.array(z.object({ id: z.string(), label: z.string(), ms: z.number().nonnegative() })),
  output: invoiceSchema,
});
export type Field<T = string | number> = {
  value: T | null;
  box_2d: Box | null;
  confidence: "high" | "medium" | "low";
};
export const imageInputSchema = z.object({
  mimeType: z.enum(["image/png", "image/jpeg", "image/webp"]),
  dataBase64: z
    .string()
    .min(4)
    .max(Math.ceil(MAX_FILE_BYTES / 3) * 4)
    .refine((s) => s.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(s), "Invalid base64"),
});
export type ImageInput = z.infer<typeof imageInputSchema>;
export const PIPELINE = [
  { id: "upload", label: "Upload" },
  { id: "read", label: "Read document", detail: "AI vision" },
  { id: "extract", label: "Extract fields" },
  { id: "check", label: "Check the maths" },
  { id: "ledger", label: "Add to ledger" },
];
