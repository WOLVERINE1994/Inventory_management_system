import fs from "node:fs";
import { expect, test } from "@playwright/test";

test("real workbook import is checksum-protected", async ({ request }) => {
  const workbook = process.env.MASTER_WORKBOOK_PATH;
  test.skip(!workbook || !fs.existsSync(workbook), "MASTER_WORKBOOK_PATH is not configured");
  const response = await request.post("/api/imports", { multipart: { importType: "master", mode: "append", file: { name: "smart_hosiery_inventory_dummy_data.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer: fs.readFileSync(workbook!) } } });
  expect(response.status()).toBe(409);
  await expect(response.json()).resolves.toMatchObject({ error: expect.stringContaining("already") });
});

test("dashboard to filtered SKU and recommendation flow", async ({ page }) => {
  const errors: string[]=[]; page.on("console",message=>{if(message.type()==="error")errors.push(message.text())});
  await page.goto("/"); await expect(page.getByRole("heading",{name:"Inventory command center"})).toBeVisible(); await expect(page.getByText("Active SKUs")).toBeVisible();
  await page.goto("/inventory?status=REORDER_NOW"); await expect(page.getByRole("heading",{name:"SKU inventory"})).toBeVisible(); await expect(page.getByText("30d forecast")).toBeVisible(); await expect(page.getByText("Reorder now").first()).toBeVisible();
  const skuLink=page.locator("tbody a").first(); const sku=await skuLink.textContent(); await skuLink.click(); await expect(page.getByRole("heading",{name:sku!})).toBeVisible(); await expect(page.getByText("30-day forecast")).toBeVisible(); await expect(page.getByText("Recommendations",{exact:true})).toBeVisible();
  expect(errors).toEqual([]); expect(await page.locator("[data-nextjs-dialog]").count()).toBe(0);
});

test("alerts, purchase planning, and Copilot are operational", async ({ page }) => {
  await page.goto("/alerts"); await expect(page.getByRole("heading",{name:"Alerts center"})).toBeVisible(); await expect(page.getByText("REORDER REQUIRED").first()).toBeVisible();
  await page.goto("/purchasing"); await expect(page.getByRole("heading",{name:"Purchase planning"})).toBeVisible(); await expect(page.getByRole("button",{name:"Create selected draft PO"}).first()).toBeVisible();
  await page.goto("/copilot"); await page.getByLabel("Inventory question").fill("Which sizes are selling fastest?"); await page.getByRole("button",{name:"Ask"}).click(); await expect(page.getByText("Sizes ranked by trailing net unit sales.")).toBeVisible();
});

test("language switcher persists Hindi and remains usable on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("combobox", { name: "Language" }).selectOption("hi");
  await expect(page.getByRole("heading", { name: /कमांड सेंटर/ })).toBeVisible();
  await page.goto("/inventory");
  await expect(page.getByRole("heading", { name: /^SKU/ })).toBeVisible();
  await expect(page.locator("header select")).toHaveValue("hi");
  await expect(page.locator("body")).toHaveCSS("overflow-x", "hidden");
});
