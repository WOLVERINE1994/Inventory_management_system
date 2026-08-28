import { describe, expect, it } from "vitest";
import { ImportValidationError } from "@/server/imports/errors";
import { assertHeaders } from "@/server/imports/workbook-reader";
import { businessDate, cleanText, integerValue } from "@/server/imports/value-parsers";

describe("import validation", () => {
  it("parses business dates without timezone drift", () => {
    expect(businessDate("2025-08-28", "Date").toISOString()).toBe("2025-08-28T00:00:00.000Z");
  });

  it("rejects missing required headers with useful details", () => {
    expect(() => assertHeaders("Daily Sales", ["Date", "SKU"], ["Date", "SKU", "Units_Sold"]))
      .toThrowError(ImportValidationError);
  });

  it("sanitizes control characters and validates nonnegative integers", () => {
    expect(cleanText(" HOS-0\u0000001 ", "SKU")).toBe("HOS-0001");
    expect(integerValue(0, "Units_Sold")).toBe(0);
    expect(() => integerValue(-1, "Units_Sold")).toThrow();
  });
});
