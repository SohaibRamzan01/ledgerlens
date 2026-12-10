import { handleRun } from "@/lib/lab/api";
import { AiError, generateJson } from "@/lib/lab/gemini";
import { imageInputSchema, invoiceSchema, MAX_FILE_BYTES } from "@/lib/invoices/schema";
import { SYSTEM_PROMPT, EXTRACTION_PROMPT } from "@/lib/invoices/prompts";
import { checkInvoice } from "@/lib/checks";
export const runtime = "nodejs";

export async function POST(req: Request) {
  return handleRun({
    req,
    input: imageInputSchema,
    maxBytes: Math.ceil(MAX_FILE_BYTES / 3) * 4 + 1024,
    run: async (data, timer) => {
      await timer.step("upload", "Upload", async () => {
        const bytes = Buffer.from(data.dataBase64, "base64");
        if (bytes.length > MAX_FILE_BYTES)
          throw new AiError("TOO_LARGE", "Choose a document under 4 MB.");
        const valid =
          data.mimeType === "image/png"
            ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
            : data.mimeType === "image/jpeg"
              ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
              : bytes.subarray(0, 4).toString() === "RIFF" &&
                bytes.subarray(8, 12).toString() === "WEBP";
        if (!valid) throw new AiError("BAD_INPUT", "Choose a valid PNG, JPG or WebP image.");
      });
      const response = await timer.step("read", "Read document", () =>
        generateJson({
          schema: invoiceSchema,
          system: SYSTEM_PROMPT,
          prompt: EXTRACTION_PROMPT,
          parts: [data],
        }),
      );
      const invoice = await timer.step("extract", "Extract fields", async () =>
        invoiceSchema.parse(response.data),
      );
      await timer.step("check", "Check the maths", async () => checkInvoice(invoice));
      await timer.step("ledger", "Add to ledger", async () => undefined);
      return invoice;
    },
  });
}
