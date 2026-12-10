import { describe, expect, it } from "vitest";
import { z } from "zod";
import recorded from "@/data/recorded/invoices.json";
import samples from "@/data/samples/invoices.json";
import { checkInvoice, isDuplicate, overallStatus, roundMoney } from "@/lib/checks";
import { invoiceSchema, invoiceRunSchema, boxSchema } from "@/lib/invoices/schema";
import { boxToPixels, invoiceFields } from "@/lib/invoices/boxes";
import { suggestCategory, type Category } from "@/lib/invoices/category";
import { exportCsv, toLedgerRow, sheetRow } from "@/lib/invoices/ledger";
const fresh = () => invoiceSchema.parse(structuredClone(recorded.cloudline.output));
const check = (invoice: ReturnType<typeof fresh>, id: string) =>
  checkInvoice(invoice).find((c) => c.id === id)!;

describe("invoice checks", () => {
  it("checks a correct invoice", () =>
    expect(overallStatus(checkInvoice(fresh()))).toBe("Checked"));
  it("finds the deliberately wrong total", () => {
    const checks = checkInvoice(invoiceSchema.parse(recorded["copper-desk"].output));
    expect(checks.find((c) => c.id === "total")).toMatchObject({
      status: "fail",
      reason: expect.stringContaining("495.00 ≠ 575.00"),
    });
    expect(overallStatus(checks)).toBe("Needs review");
  });
  it("checks line arithmetic and subtotal independently", () => {
    const invoice = fresh();
    invoice.lineItems[0].lineTotal.value = 190;
    expect(check(invoice, "line-0").status).toBe("fail");
    expect(check(invoice, "subtotal").status).toBe("fail");
  });
  it("rounds currency and accepts a one-cent difference", () => {
    expect(roundMoney(1.005)).toBe(1.01);
    expect(roundMoney(10.075)).toBe(10.08);
    expect(roundMoney(-1.005)).toBe(-1.01);
    const invoice = fresh();
    invoice.lineItems[0].qty.value = 3;
    invoice.lineItems[0].unitPrice.value = 0.335;
    invoice.lineItems[0].lineTotal.value = 1.01;
    expect(check(invoice, "line-0").status).toBe("pass");
    invoice.lineItems[0].lineTotal.value = 1.02;
    expect(check(invoice, "line-0").status).toBe("pass");
    invoice.lineItems[0].lineTotal.value = 1.03;
    expect(check(invoice, "line-0").status).toBe("fail");
    invoice.total.value = 259.21;
    expect(check(invoice, "total").status).toBe("pass");
    invoice.total.value = 259.22;
    expect(check(invoice, "total").status).toBe("fail");
  });
  it("handles discount and zero-rate tax", () => {
    const invoice = invoiceSchema.parse(recorded["form-and-field"].output);
    expect(check(invoice, "total").status).toBe("pass");
    expect(check(invoice, "tax").status).toBe("pass");
    expect(toLedgerRow(invoice, "Professional services", [], "1").net).toBe(2160);
  });
  it("flags incorrect tax", () => {
    const invoice = fresh();
    invoice.taxAmount.value = 20;
    expect(check(invoice, "tax").status).toBe("fail");
  });
  it.each(["2026-11-01", "2026-11-02"])("rejects due date %s", (date) => {
    const invoice = fresh();
    invoice.dueDate.value = date;
    expect(check(invoice, "dates").status).toBe("fail");
  });
  it("warns about absent fields without inventing values", () => {
    const invoice = fresh();
    invoice.subtotal.value = null;
    invoice.dueDate.value = null;
    invoice.currency.value = null;
    invoice.invoiceNumber.value = null;
    invoice.vendorName.value = null;
    for (const id of ["subtotal", "total", "tax", "dates", "currency", "duplicate", "confidence"])
      expect(check(invoice, id).status).toBe("warn");
    invoice.lineItems = [];
    expect(check(invoice, "subtotal").status).toBe("warn");
  });
  it("checks currency conflicts", () => {
    const invoice = fresh();
    invoice.lineItems[0].currency.value = "EUR";
    expect(check(invoice, "currency").status).toBe("fail");
  });
  it("flags an incomplete edited currency", () => {
    const invoice = fresh();
    invoice.currency.value = "US";
    expect(check(invoice, "currency").status).toBe("fail");
  });
  it("requires review for medium and low confidence", () => {
    const invoice = fresh();
    invoice.total.confidence = "medium";
    expect(overallStatus(checkInvoice(invoice))).toBe("Needs review");
  });
  it("normalizes duplicate numbers against other session rows", () => {
    expect(isDuplicate("  cl-2026-1042 ", [{ invoiceNumber: "CL-2026-1042" }])).toBe(true);
    expect(isDuplicate(null, [{ invoiceNumber: null }])).toBe(false);
    expect(isDuplicate("different", [{ invoiceNumber: "CL-2026-1042" }])).toBe(false);
    expect(
      checkInvoice(fresh(), [{ invoiceNumber: "CL-2026-1042" }]).find((c) => c.id === "duplicate")
        ?.status,
    ).toBe("fail");
  });
});
describe("category rules", () => {
  it.each<[string, Category]>([
    ["cloud subscription", "Software"],
    ["A4 paper", "Office supplies"],
    ["Hotel stay", "Travel"],
    ["Restaurant lunch", "Meals"],
    ["Electricity", "Utilities"],
    ["Design agency", "Professional services"],
    ["Laptop", "Equipment"],
    ["Unclassified", "Other"],
    ["paperweight", "Other"],
  ])("maps %s to %s", (text, expected) => {
    const invoice = fresh();
    invoice.vendorName.value = text;
    invoice.lineItems = [];
    expect(suggestCategory(invoice)).toBe(expected);
  });
  it("also reads line descriptions", () => {
    const invoice = fresh();
    invoice.vendorName.value = "Acme";
    expect(suggestCategory(invoice)).toBe("Software");
  });
});
describe("schema and coordinates", () => {
  it("validates all five complete recordings and normalised boxes", () => {
    expect(Object.keys(recorded)).toEqual(samples.map((s) => s.id));
    Object.values(recorded).forEach((result) => {
      expect(invoiceRunSchema.parse(result).recorded).toBe("placeholder");
      invoiceFields(invoiceSchema.parse(result.output)).forEach(({ field }) => {
        if (field.box_2d) expect(boxSchema.safeParse(field.box_2d).success).toBe(true);
      });
    });
  });
  it("converts native Gemini boxes to render pixels", () =>
    expect(boxToPixels([100, 200, 300, 600], 800, 1000)).toEqual({
      x: 160,
      y: 100,
      width: 320,
      height: 200,
    }));
  it.each([
    [0, 0, 1001, 10],
    [20, 10, 10, 20],
    [0, 10, 20, 10],
  ])("rejects invalid box %o", (...box) => expect(boxSchema.safeParse(box).success).toBe(false));
  it("accepts absent values and rejects guesses, negatives and invalid dates", () => {
    const invoice = fresh();
    invoice.vendorTaxId = { value: null, box_2d: null, confidence: "low" };
    expect(invoiceSchema.safeParse(invoice).success).toBe(true);
    expect(
      invoiceSchema.safeParse({ ...invoice, total: { ...invoice.total, value: "259" } }).success,
    ).toBe(false);
    invoice.invoiceDate.value = "2026-02-30";
    expect(invoiceSchema.safeParse(invoice).success).toBe(false);
    invoice.invoiceDate.value = "2026-11-02";
    invoice.total.value = -1;
    expect(invoiceSchema.safeParse(invoice).success).toBe(false);
  });
  it("produces a JSON schema for Gemini", () =>
    expect(z.toJSONSchema(invoiceSchema).type).toBe("object"));
});
describe("ledger exports", () => {
  it("exports stable headers, quotes, commas, newlines and neutralizes formulas", () => {
    const row = toLedgerRow(fresh(), "Software", [], "id");
    row.vendor = 'Acme, "Cloud"\nLtd';
    row.invoiceNumber = "=HYPERLINK(1)";
    const csv = exportCsv([row]);
    expect(csv).toContain('"Acme, ""Cloud""\nLtd"');
    expect(csv).toContain('"\'=HYPERLINK(1)"');
    expect(csv.split("\r\n")[0]).toBe(
      '"date","vendor","invoiceNumber","category","net","tax","total","currency","status"',
    );
    expect(exportCsv([]).split("\r\n")).toHaveLength(1);
  });
  it("preserves nulls in JSON, blanks in CSV and category overrides", () => {
    const invoice = fresh();
    invoice.total.value = null;
    const row = toLedgerRow(invoice, "Equipment", [], "id");
    expect(row.category).toBe("Equipment");
    expect(row.status).toBe("Needs review");
    expect(sheetRow(row)).not.toHaveProperty("id");
    expect(sheetRow(row).total).toBeNull();
    expect(exportCsv([row])).not.toContain("null");
  });
});
