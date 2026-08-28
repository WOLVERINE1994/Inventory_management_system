import { existsSync } from "node:fs";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/server/db/client";
import { DuplicateImportError } from "@/server/imports/errors";
import { importMasterWorkbook } from "@/server/imports/master-import";

const hasDatabase = existsSync("prisma/dev.db");
const masterPath = process.env.MASTER_WORKBOOK_PATH;

describe.skipIf(!hasDatabase)("imported database", () => {
  afterAll(() => db.$disconnect());

  it("contains the reconciled production-sized dataset", async () => {
    const [skus, suppliers, monthly, snapshots, daily] = await Promise.all([
      db.skuVariant.count(), db.supplier.count(), db.monthlySkuHistory.count(), db.inventorySnapshot.count(), db.dailySale.count(),
    ]);
    expect({ skus, suppliers, monthly, snapshots, daily }).toEqual({ skus: 500, suppliers: 8, monthly: 6500, snapshots: 500, daily: 182500 });
  });

  it.skipIf(!masterPath)("prevents duplicate workbook imports by checksum", async () => {
    await expect(importMasterWorkbook(masterPath!, "append")).rejects.toBeInstanceOf(DuplicateImportError);
  });
});
