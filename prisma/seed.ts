import { db } from "../src/server/db/client";
import { importDailyWorkbook } from "../src/server/imports/daily-import";
import { DuplicateImportError } from "../src/server/imports/errors";
import { importMasterWorkbook } from "../src/server/imports/master-import";

async function safelyImport(run: () => Promise<unknown>) {
  try {
    return await run();
  } catch (error) {
    if (error instanceof DuplicateImportError) return { skipped: true, message: error.message };
    throw error;
  }
}

async function seed() {
  const master = process.env.MASTER_WORKBOOK_PATH;
  const daily = process.env.DAILY_WORKBOOK_PATH;
  if (!master || !daily) throw new Error("MASTER_WORKBOOK_PATH and DAILY_WORKBOOK_PATH are required.");
  console.log(await safelyImport(() => importMasterWorkbook(master, "append")));
  console.log(await safelyImport(() => importDailyWorkbook(daily, "append")));
}

seed().finally(() => db.$disconnect());
