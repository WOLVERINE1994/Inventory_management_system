import { ImportValidationError, type ImportIssueInput } from "./errors";

export function cleanText(value: unknown, field: string, maxLength = 200): string {
  const text = String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
  if (!text) throw new ImportValidationError(`${field} is required.`, []);
  return text.slice(0, maxLength);
}

export function optionalText(value: unknown, maxLength = 200): string | null {
  if (value === null || value === undefined || String(value).trim() === "") return null;
  return String(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLength);
}

export function numberValue(value: unknown, field: string): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) throw new ImportValidationError(`${field} must be numeric.`, []);
  return parsed;
}

export function integerValue(value: unknown, field: string, minimum = 0): number {
  const parsed = numberValue(value, field);
  if (!Number.isInteger(parsed) || parsed < minimum) {
    throw new ImportValidationError(`${field} must be an integer greater than or equal to ${minimum}.`, []);
  }
  return parsed;
}

export function businessDate(value: unknown, field: string): Date {
  if (value instanceof Date && !Number.isNaN(value.valueOf())) {
    return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return new Date(Math.round((value - 25569) * 86400 * 1000));
  }
  const match = String(value ?? "").trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) throw new ImportValidationError(`${field} must use YYYY-MM-DD.`, []);
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  if (
    date.getUTCFullYear() !== Number(match[1]) ||
    date.getUTCMonth() !== Number(match[2]) - 1 ||
    date.getUTCDate() !== Number(match[3])
  ) {
    throw new ImportValidationError(`${field} is not a valid calendar date.`, []);
  }
  return date;
}

export function rowIssue(
  error: unknown,
  sheetName: string,
  rowNumber: number,
  rawValue?: unknown,
): ImportIssueInput {
  return {
    severity: "ERROR",
    sheetName,
    rowNumber,
    message: error instanceof Error ? error.message : "Unknown row validation error",
    rawValue: rawValue === undefined ? undefined : String(rawValue).slice(0, 500),
  };
}
