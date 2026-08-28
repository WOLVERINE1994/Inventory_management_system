import { createHash } from "node:crypto";
import { createReadStream, promises as fs } from "node:fs";
import path from "node:path";
import { ImportValidationError } from "./errors";

const ALLOWED_EXTENSIONS = new Set([".xlsx", ".csv"]);

export async function validateImportFile(filePath: string) {
  const stats = await fs.stat(filePath);
  const extension = path.extname(filePath).toLowerCase();
  const maxMb = Number(process.env.IMPORT_MAX_FILE_SIZE_MB ?? 100);

  if (!stats.isFile()) {
    throw new ImportValidationError("Import source must be a file.", []);
  }
  if (!ALLOWED_EXTENSIONS.has(extension)) {
    throw new ImportValidationError(
      `Unsupported file type ${extension || "(none)"}. Use .xlsx or .csv.`,
      [],
    );
  }
  if (stats.size > maxMb * 1024 * 1024) {
    throw new ImportValidationError(`File exceeds the ${maxMb} MB limit.`, []);
  }

  const checksum = await new Promise<string>((resolve, reject) => {
    const hash = createHash("sha256");
    createReadStream(filePath)
      .on("error", reject)
      .on("data", (chunk) => hash.update(chunk))
      .on("end", () => resolve(hash.digest("hex")));
  });

  return { extension, fileName: path.basename(filePath), fileSizeBytes: stats.size, checksum };
}
