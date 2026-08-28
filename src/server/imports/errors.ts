export type ImportIssueInput = {
  severity: "WARNING" | "ERROR";
  sheetName?: string;
  rowNumber?: number;
  fieldName?: string;
  message: string;
  rawValue?: string;
};

export class ImportValidationError extends Error {
  constructor(
    message: string,
    public readonly issues: ImportIssueInput[],
  ) {
    super(message);
    this.name = "ImportValidationError";
  }
}

export class DuplicateImportError extends Error {
  constructor(public readonly batchId: number, checksum: string) {
    super(`This file was already imported (checksum ${checksum.slice(0, 12)}…).`);
    this.name = "DuplicateImportError";
  }
}
