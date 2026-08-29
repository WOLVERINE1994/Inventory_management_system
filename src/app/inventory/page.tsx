import Link from "next/link";
import { Download, PackageSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { InventoryFilters } from "@/components/inventory/inventory-filters";
import { StatusBadge } from "@/components/inventory/status-badge";
import { getI18n } from "@/i18n/server";
import { INVENTORY_STATUSES, loadFilterOptions, loadInventoryRows, parseInventoryQuery } from "@/server/inventory/explorer";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 25;

export default async function InventoryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = parseInventoryQuery(await searchParams);
  const [{ rows, calculatedAt }, baseOptions, { localeCode, t }] = await Promise.all([loadInventoryRows(query), loadFilterOptions(), getI18n()]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const page = Math.min(query.page, pages);
  const shown = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const options = { ...baseOptions, status: [...INVENTORY_STATUSES] };
  const params = (withPage = true) => { const p = new URLSearchParams(); Object.entries(query).forEach(([k, v]) => { if (v && (withPage || k !== "page")) p.set(k, String(v)); }); return p; };
  const pageHref = (target: number) => { const p = params(); p.set("page", String(target)); return `/inventory?${p}`; };
  return <main className="mx-auto w-full max-w-[1500px] space-y-5 px-4 py-5 sm:space-y-6 sm:px-6 sm:py-8">
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-sm font-medium text-muted-foreground">{t("inventory.eyebrow", "Inventory control")}</p><h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{t("inventory.title", "SKU inventory")}</h1><p className="mt-2 text-sm text-muted-foreground">{rows.length.toLocaleString(localeCode)} {t("inventory.matching", "matching SKUs")} · {t("inventory.calculated", "calculated")} {calculatedAt?.toLocaleString(localeCode) ?? "—"}</p></div><Button className="min-h-10 w-full sm:w-auto" variant="outline" asChild><a href={`/api/inventory/export?${params(false)}`}><Download className="size-4" />{t("inventory.export", "Export CSV")}</a></Button></header>
    <Card><CardContent className="pt-6"><InventoryFilters values={query} options={options} /></CardContent></Card>
    <Card className="min-w-0"><CardHeader><CardTitle className="flex items-center gap-2"><PackageSearch className="size-5" />{t("inventory.explorer", "Inventory explorer")}</CardTitle></CardHeader><CardContent className="px-0"><Table className="min-w-[980px]"><TableHeader><TableRow><TableHead>SKU / Product</TableHead><TableHead>{t("common.variant", "Variant")}</TableHead><TableHead>{t("common.supplier", "Supplier")}</TableHead><TableHead className="text-right">{t("common.stock", "Stock")}</TableHead><TableHead className="text-right">{t("common.cover", "Cover")}</TableHead><TableHead className="text-right">{t("purchasing.forecast30", "30d forecast")}</TableHead><TableHead>{t("common.status", "Status")}</TableHead><TableHead className="text-right">{t("common.order", "Order")}</TableHead><TableHead className="text-right">{t("common.value", "Value")}</TableHead></TableRow></TableHeader><TableBody>{shown.map((r) => <TableRow key={r.sku}><TableCell><Link className="font-mono font-medium hover:underline" href={`/inventory/${encodeURIComponent(r.sku)}`}>{r.sku}</Link><p className="max-w-56 truncate text-xs text-muted-foreground">{r.product} · {r.brand}</p></TableCell><TableCell>{r.size} · {r.colour}</TableCell><TableCell>{r.supplier}</TableCell><TableCell className="text-right font-mono">{r.stock.toLocaleString(localeCode)}</TableCell><TableCell className="text-right font-mono">{r.metric.daysOfCover?.toFixed(1) ?? "∞"}</TableCell><TableCell className="text-right font-mono">{r.forecast30?.toFixed(0) ?? "—"}</TableCell><TableCell><StatusBadge status={r.metric.inventoryStatus} label={t(`status.${r.metric.inventoryStatus}`, r.metric.inventoryStatus.replaceAll("_", " "))} /></TableCell><TableCell className="text-right font-mono font-medium">{r.metric.recommendedOrderQuantity.toLocaleString(localeCode)}</TableCell><TableCell className="text-right font-mono">₹{Number(r.metric.inventoryValueInr).toLocaleString(localeCode, { maximumFractionDigits: 0 })}</TableCell></TableRow>)}</TableBody></Table>{shown.length === 0 ? <p className="py-16 text-center text-sm text-muted-foreground">{t("inventory.noMatch", "No SKUs match these filters.")}</p> : null}<div className="flex flex-col gap-3 border-t px-4 pt-5 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6"><span>{t("common.page", "Page")} {page.toLocaleString(localeCode)} {t("common.of", "of")} {pages.toLocaleString(localeCode)}</span><div className="grid grid-cols-2 gap-2 sm:flex"><Button className="min-h-10" variant="outline" size="sm" asChild={page > 1} disabled={page <= 1}>{page > 1 ? <Link href={pageHref(page - 1)}>{t("common.previous", "Previous")}</Link> : <span>{t("common.previous", "Previous")}</span>}</Button><Button className="min-h-10" variant="outline" size="sm" asChild={page < pages} disabled={page >= pages}>{page < pages ? <Link href={pageHref(page + 1)}>{t("common.next", "Next")}</Link> : <span>{t("common.next", "Next")}</span>}</Button></div></div></CardContent></Card>
  </main>;
}
