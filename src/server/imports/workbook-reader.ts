import ExcelJS from "exceljs";
import { ImportValidationError } from "./errors";

export type WorkbookRow = Record<string, unknown>;

export function assertHeaders(sheetName: string, actual: string[], required: readonly string[]) {
  const missing = required.filter((header) => !actual.includes(header));
  if (missing.length) {
    throw new ImportValidationError(`Sheet "${sheetName}" is missing required columns: ${missing.join(", ")}.`, [
      { severity: "ERROR", sheetName, message: `Missing columns: ${missing.join(", ")}` },
    ]);
  }
}

export function worksheetRows(worksheet: ExcelJS.Worksheet): { headers: string[]; rows: WorkbookRow[] } {
  const headerRow = worksheet.getRow(1);
  const headers = Array.from({ length: worksheet.columnCount }, (_, index) =>
    String(headerRow.getCell(index + 1).value ?? "").trim(),
  );
  const rows: WorkbookRow[] = [];

  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const result = Object.fromEntries(headers.map((header, index) => [header, row.getCell(index + 1).value]));
    if (Object.values(result).some((value) => value !== null && value !== undefined && value !== "")) rows.push(result);
  });

  return { headers, rows };
}

export function cellScalar(value: ExcelJS.CellValue): unknown {
  if (value && typeof value === "object" && !(value instanceof Date)) {
    if ("result" in value) return value.result;
    if ("text" in value) return value.text;
    if ("richText" in value) return value.richText.map((part) => part.text).join("");
  }
  return value;
}
