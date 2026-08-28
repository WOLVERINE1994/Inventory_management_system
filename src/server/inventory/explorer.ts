import { db } from "@/server/db/client";

export const INVENTORY_STATUSES = ["HEALTHY", "REORDER_NOW", "LOW_STOCK", "STOCKOUT", "EXCESS_STOCK", "DEAD_STOCK"] as const;
export type InventoryQuery = { q: string; category: string; gender: string; brand: string; supplier: string; size: string; colour: string; status: string; sort: string; dir: "asc" | "desc"; page: number };

type RawParams = Record<string, string | string[] | undefined>;
const one = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] ?? "" : value ?? "";

export function parseInventoryQuery(params: RawParams | URLSearchParams): InventoryQuery {
  const get = (key: string) => params instanceof URLSearchParams ? params.get(key) ?? "" : one(params[key]);
  const page = Number.parseInt(get("page"), 10);
  return {
    q: get("q").trim(), category: get("category"), gender: get("gender"), brand: get("brand"),
    supplier: get("supplier"), size: get("size"), colour: get("colour"), status: get("status"),
    sort: ["sku", "stock", "cover", "reorder", "value", "sales"].includes(get("sort")) ? get("sort") : "sku",
    dir: get("dir") === "desc" ? "desc" : "asc", page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

export async function loadInventoryRows(query?: InventoryQuery) {
  const latest = await db.inventoryMetricSnapshot.aggregate({ _max: { calculatedAt: true } });
  const calculatedAt = latest._max.calculatedAt;
  if (!calculatedAt) return { rows: [], calculatedAt: null };
  const variants = await db.skuVariant.findMany({
    include: {
      product: { include: { category: true, genderSegment: true, brand: true } }, size: true, colour: true, supplier: true,
      metricSnapshots: { where: { calculatedAt }, take: 1 }, inventorySnapshots: { orderBy: { snapshotDate: "desc" }, take: 1 }, forecasts: { where: { horizonDays: 30 }, orderBy: { generatedAt: "desc" }, take: 1 },
    },
  });
  let rows = variants.map((v) => ({
    id: v.id, sku: v.externalSku, product: v.product.name, category: v.product.category.name,
    gender: v.product.genderSegment.name, brand: v.product.brand.name, size: v.size.name, colour: v.colour.name,
    supplier: v.supplier.name, leadDays: v.supplier.typicalLeadDays, stock: v.inventorySnapshots[0]?.currentStock ?? 0,
    unitCost: Number(v.unitCostInr), mrp: Number(v.mrpInr), forecast30: v.forecasts[0]?.predictedDemand ?? null, metric: v.metricSnapshots[0]!,
  })).filter((r) => r.metric);
  if (query) {
    const needle = query.q.toLowerCase();
    rows = rows.filter((r) => (!needle || `${r.sku} ${r.product} ${r.brand} ${r.colour}`.toLowerCase().includes(needle))
      && (!query.category || r.category === query.category) && (!query.gender || r.gender === query.gender)
      && (!query.brand || r.brand === query.brand) && (!query.supplier || r.supplier === query.supplier)
      && (!query.size || r.size === query.size) && (!query.colour || r.colour === query.colour)
      && (!query.status || r.metric.inventoryStatus === query.status));
    const value = (r: typeof rows[number]) => ({ sku: r.sku, stock: r.stock, cover: r.metric.daysOfCover ?? Infinity, reorder: r.metric.recommendedOrderQuantity, value: Number(r.metric.inventoryValueInr), sales: r.metric.netUnitsSold }[query.sort] ?? r.sku);
    rows.sort((a, b) => { const av = value(a); const bv = value(b); const result = typeof av === "string" ? av.localeCompare(String(bv)) : Number(av) - Number(bv); return query.dir === "desc" ? -result : result; });
  }
  return { rows, calculatedAt };
}

export async function loadFilterOptions() {
  const [categories, genders, brands, suppliers, sizes, colours] = await Promise.all([
    db.category.findMany({ orderBy: { name: "asc" } }), db.genderSegment.findMany({ orderBy: { name: "asc" } }),
    db.brand.findMany({ orderBy: { name: "asc" } }), db.supplier.findMany({ orderBy: { name: "asc" } }),
    db.size.findMany({ orderBy: { name: "asc" } }), db.colour.findMany({ orderBy: { name: "asc" } }),
  ]);
  return { categories: categories.map(x => x.name), genders: genders.map(x => x.name), brands: brands.map(x => x.name), suppliers: suppliers.map(x => x.name), sizes: sizes.map(x => x.name), colours: colours.map(x => x.name) };
}

export function inventoryCsv(rows: Awaited<ReturnType<typeof loadInventoryRows>>["rows"]) {
  const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  const headers = ["SKU", "Product", "Category", "Gender", "Brand", "Size", "Colour", "Supplier", "Stock", "Days of cover", "30-day forecast", "Status", "Movement", "Recommended order", "Inventory value INR", "Net units sold"];
  return [headers, ...rows.map(r => [r.sku, r.product, r.category, r.gender, r.brand, r.size, r.colour, r.supplier, r.stock, r.metric.daysOfCover?.toFixed(1) ?? "∞", r.forecast30?.toFixed(1) ?? "", r.metric.inventoryStatus, r.metric.movementClass, r.metric.recommendedOrderQuantity, Number(r.metric.inventoryValueInr).toFixed(2), r.metric.netUnitsSold])].map(row => row.map(escape).join(",")).join("\r\n");
}
