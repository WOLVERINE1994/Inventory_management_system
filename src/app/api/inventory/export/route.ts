import { inventoryCsv, loadInventoryRows, parseInventoryQuery } from "@/server/inventory/explorer";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const query = parseInventoryQuery(new URL(request.url).searchParams); const { rows } = await loadInventoryRows(query); const csv = inventoryCsv(rows);
  return new Response(`\uFEFF${csv}`, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="hosiery-inventory-${new Date().toISOString().slice(0,10)}.csv"`, "Cache-Control": "no-store" } });
}
