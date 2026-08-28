import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { db } from "@/server/db/client";
import { importDailyWorkbook } from "@/server/imports/daily-import";
import { DuplicateImportError, ImportValidationError } from "@/server/imports/errors";
import { importMasterWorkbook } from "@/server/imports/master-import";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const imports = await db.importBatch.findMany({ orderBy: { startedAt: "desc" }, take: 50, include: { issues: { take: 5 } } });
  return Response.json({ imports });
}

export async function POST(request: Request) {
  let temporaryPath: string | null = null;
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const importType = formData.get("importType");
    const mode = formData.get("mode") === "replace" ? "replace" : "append";
    if (!(file instanceof File)) return Response.json({ error: "Choose an Excel workbook." }, { status: 400 });
    if (importType !== "master" && importType !== "daily") return Response.json({ error: "Choose a valid import type." }, { status: 400 });

    const extension = path.extname(file.name).toLowerCase();
    const maxBytes = Number(process.env.IMPORT_MAX_FILE_SIZE_MB ?? 100) * 1024 * 1024;
    if (extension !== ".xlsx" && !(extension === ".csv" && importType === "daily")) {
      return Response.json({ error: "Use .xlsx for master data, or .xlsx/.csv for daily sales." }, { status: 400 });
    }
    if (file.size > maxBytes) return Response.json({ error: "The upload exceeds the configured file-size limit." }, { status: 413 });

    const directory = await fs.mkdtemp(path.join(os.tmpdir(), "hosiery-import-"));
    temporaryPath = path.join(directory, `${randomUUID()}${extension}`);
    await fs.writeFile(temporaryPath, new Uint8Array(await file.arrayBuffer()));
    const result = importType === "master" ? await importMasterWorkbook(temporaryPath, mode) : await importDailyWorkbook(temporaryPath, mode);
    return Response.json({ result }, { status: 201 });
  } catch (error) {
    if (error instanceof DuplicateImportError) return Response.json({ error: error.message, batchId: error.batchId }, { status: 409 });
    if (error instanceof ImportValidationError) return Response.json({ error: error.message, issues: error.issues.slice(0, 20) }, { status: 400 });
    return Response.json({ error: error instanceof Error ? error.message : "Import failed." }, { status: 500 });
  } finally {
    if (temporaryPath) await fs.rm(path.dirname(temporaryPath), { recursive: true, force: true }).catch(() => undefined);
  }
}
