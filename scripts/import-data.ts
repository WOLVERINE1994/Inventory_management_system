import { db } from "../src/server/db/client";
import { importDailyWorkbook } from "../src/server/imports/daily-import";
import { DuplicateImportError } from "../src/server/imports/errors";
import { importMasterWorkbook } from "../src/server/imports/master-import";

function option(name: string) {
  const prefix = `--${name}=`;
  return process.argv.find((argument) => argument.startsWith(prefix))?.slice(prefix.length);
}

const mode = process.argv.includes("--replace") ? "replace" : "append";
const target = option("target") ?? "all";
const masterPath = option("master") ?? process.env.MASTER_WORKBOOK_PATH;
const dailyPath = option("daily") ?? process.env.DAILY_WORKBOOK_PATH;

async function main() {
  if ((target === "all" || target === "master") && !masterPath) throw new Error("Set MASTER_WORKBOOK_PATH or pass --master=<path>.");
  if ((target === "all" || target === "daily") && !dailyPath) throw new Error("Set DAILY_WORKBOOK_PATH or pass --daily=<path>.");

  if (target === "all" || target === "master") {
    try {
      console.log(await importMasterWorkbook(masterPath!, mode));
    } catch (error) {
      if (error instanceof DuplicateImportError) console.log(error.message);
      else throw error;
    }
  }
  if (target === "all" || target === "daily") {
    try {
      console.log(await importDailyWorkbook(dailyPath!, mode));
    } catch (error) {
      if (error instanceof DuplicateImportError) console.log(error.message);
      else throw error;
    }
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
