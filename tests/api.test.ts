import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { handleRun } from "@/lib/lab/api";
import { AiError, generateJson, hasKey } from "@/lib/lab/gemini";
import { rateLimit } from "@/lib/lab/rate-limit";
import { POST } from "@/app/api/run/route";
import recorded from "@/data/recorded/invoices.json";
import { invoiceSchema, MAX_FILE_BYTES } from "@/lib/invoices/schema";

vi.mock("@/lib/lab/gemini", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/lab/gemini")>()),
  hasKey: vi.fn(),
  generateJson: vi.fn(),
}));

vi.mock("@/lib/lab/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/lab/rate-limit")>()),
  rateLimit: vi.fn(),
}));

const input = z.object({
  text: z.string().min(1),
});

const run = vi.fn(async () => ({
  summary: "ok",
}));

function request(body: string, headers?: Record<string, string>) {
  return new Request("http://localhost/api/run", {
    method: "POST",
    body,
    headers,
  });
}

beforeEach(() => {
  vi.mocked(hasKey).mockReturnValue(true);

  vi.mocked(rateLimit).mockReturnValue({
    ok: true,
  });
});

describe("API error mapping", () => {
  it("returns NO_KEY 503 without invoking AI", async () => {
    vi.mocked(hasKey).mockReturnValue(false);

    const response = await handleRun({
      req: request('{"text":"hello"}'),
      input,
      run,
    });

    expect(response.status).toBe(503);

    expect((await response.json()).error).toEqual({
      code: "NO_KEY",
      message: "Live AI is off for this demo. Try one of the samples.",
    });

    expect(run).not.toHaveBeenCalled();
    expect(generateJson).not.toHaveBeenCalled();
  });

  it.each<Record<string, string>>([
    {},
    {
      "content-length": "1000",
    },
  ])("returns TOO_LARGE 413 for actual or declared size", async (headers) => {
    const response = await handleRun({
      req: request("x".repeat(100), headers),
      input,
      maxBytes: 30,
      run,
    });

    expect(response.status).toBe(413);
    expect((await response.json()).error.code).toBe("TOO_LARGE");
    expect(run).not.toHaveBeenCalled();
  });

  it("counts UTF-8 bytes rather than JavaScript characters", async () => {
    const response = await handleRun({
      req: request(
        JSON.stringify({
          text: "é".repeat(10),
        }),
      ),

      input,
      maxBytes: 25,
      run,
    });

    expect(response.status).toBe(413);
  });

  it.each(['{"text":3}', "not json", '{"text":""}'])(
    "returns BAD_INPUT 400 for %s",
    async (body) => {
      const response = await handleRun({
        req: request(body),
        input,
        run,
      });

      expect(response.status).toBe(400);
      expect((await response.json()).error.code).toBe("BAD_INPUT");
    },
  );

  it("returns a rate limit and HTTP Retry-After", async () => {
    vi.mocked(rateLimit).mockReturnValue({
      ok: false,
      retryAfter: 42,
    });

    const response = await handleRun({
      req: request("{}"),
      input,
      run,
    });

    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("42");
    expect((await response.json()).error.retryAfter).toBe(42);
  });

  it("does not expose unexpected exception details", async () => {
    const response = await handleRun({
      req: request('{"text":"hello"}'),
      input,

      run: async () => {
        throw new Error("private input");
      },
    });

    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain("private input");
  });

  it("maps typed AI failures", async () => {
    const response = await handleRun({
      req: request('{"text":"hello"}'),
      input,

      run: async () => {
        throw new AiError("AI_FAILED", "Please retry.");
      },
    });

    expect(response.status).toBe(502);
    expect((await response.json()).error.code).toBe("AI_FAILED");
  });

  it("runs the invoice route with mocked vision and five timed steps", async () => {
    vi.mocked(generateJson).mockResolvedValue({
      data: invoiceSchema.parse(recorded.cloudline.output),

      model: "mock",
      ms: 25,
    });

    const dataBase64 = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).toString("base64");
    const response = await POST(request(JSON.stringify({ mimeType: "image/png", dataBase64 })));
    const result = await response.json();
    expect(response.status).toBe(200);
    expect(result.mode).toBe("live");

    expect(result.output).toEqual(recorded.cloudline.output);
    expect(generateJson).toHaveBeenCalledWith(
      expect.objectContaining({
        parts: [{ mimeType: "image/png", dataBase64 }],
        schema: invoiceSchema,
      }),
    );

    expect(result.steps.map((step: { label: string }) => step.label)).toEqual([
      "Upload",
      "Read document",
      "Extract fields",
      "Check the maths",
      "Add to ledger",
    ]);

    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });

  it.each([
    { mimeType: "application/pdf", dataBase64: "AAAA" },
    { mimeType: "image/png", dataBase64: "not base64" },
    { mimeType: "image/png", dataBase64: "AAAA" },
    { mimeType: "image/jpeg", dataBase64: "AAAA" },
    { mimeType: "image/webp", dataBase64: "AAAA" },
  ])("rejects invalid image input before AI: %o", async (body) => {
    const response = await POST(request(JSON.stringify(body)));
    expect(response.status).toBe(400);
    expect(generateJson).not.toHaveBeenCalled();
  });
  it("enforces the decoded 4 MB limit", async () => {
    const dataBase64 = Buffer.alloc(MAX_FILE_BYTES + 1).toString("base64");
    const response = await POST(request(JSON.stringify({ mimeType: "image/png", dataBase64 })));
    expect(response.status).toBe(413);
    expect(generateJson).not.toHaveBeenCalled();
  });
  it("rejects invalid structured output from mocked AI", async () => {
    vi.mocked(generateJson).mockResolvedValue({
      data: { vendorName: "invented" },
      ms: 1,
      model: "mock",
    });
    const response = await POST(
      request(
        JSON.stringify({
          mimeType: "image/png",
          dataBase64: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).toString("base64"),
        }),
      ),
    );
    expect(response.status).toBe(502);
  });
});
