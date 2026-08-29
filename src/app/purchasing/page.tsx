import { ClipboardList } from "lucide-react";
import { SupplierPlan } from "@/components/purchasing/supplier-plan";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from "@/server/db/client";
import { getI18n } from "@/i18n/server";

export const dynamic = "force-dynamic";

export default async function PurchasingPage() {
  const { t } = await getI18n();
  const latest = await db.reorderRecommendation.aggregate({ _max: { generatedAt: true } });
  const [recommendations, drafts] = await Promise.all([
    db.reorderRecommendation.findMany({
      where: {
        generatedAt: latest._max.generatedAt ?? undefined,
        status: { in: ["NEW", "REVIEWED"] },
        recommendedQuantity: { gt: 0 },
      },
      include: {
        skuVariant: {
          include: {
            product: true,
            supplier: true,
            inventorySnapshots: { orderBy: { snapshotDate: "desc" }, take: 1 },
            forecasts: { where: { horizonDays: 30 }, orderBy: { generatedAt: "desc" }, take: 1 },
          },
        },
      },
      orderBy: { severity: "asc" },
    }),
    db.purchaseOrder.findMany({
      where: { status: "DRAFT" },
      include: { supplier: true, items: true },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const groups = new Map<number, {
    supplier: string;
    leadDays: number;
    items: Array<{ id: number; sku: string; product: string; stock: number; forecast: number; quantity: number; cost: number; risk: string }>;
  }>();
  for (const recommendation of recommendations) {
    const variant = recommendation.skuVariant;
    const group = groups.get(variant.supplierId) ?? { supplier: variant.supplier.name, leadDays: variant.supplier.typicalLeadDays, items: [] };
    if (!group.items.some((item) => item.sku === variant.externalSku)) {
      group.items.push({
        id: recommendation.id,
        sku: variant.externalSku,
        product: variant.product.name,
        stock: variant.inventorySnapshots[0]?.currentStock ?? 0,
        forecast: variant.forecasts[0]?.predictedDemand ?? 0,
        quantity: recommendation.recommendedQuantity,
        cost: Number(variant.unitCostInr),
        risk: recommendation.severity,
      });
    }
    groups.set(variant.supplierId, group);
  }

  return <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:space-y-6 sm:px-6 sm:py-8">
    <header>
      <p className="text-sm font-medium text-muted-foreground">{t("purchasing.eyebrow", "Human-approved purchasing")}</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{t("purchasing.title", "Purchase planning")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t("purchasing.desc", "Recommendations are grouped by supplier. Nothing is transmitted externally.")}</p>
    </header>
    <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {drafts.slice(0, 3).map((draft) => <Card key={draft.id}>
        <CardHeader><CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base"><span className="break-all font-mono">{draft.orderNumber}</span><Badge variant="secondary">Draft</Badge></CardTitle></CardHeader>
        <CardContent className="text-sm text-muted-foreground">{draft.supplier.name} · {draft.items.length} lines · {draft.createdAt.toLocaleString("en-IN")}</CardContent>
      </Card>)}
    </section>
    <div className="flex items-center gap-2 font-medium"><ClipboardList className="size-5" />{t("purchasing.openPlans", "Open supplier plans")}</div>
    <section className="space-y-5">
      {[...groups.values()].map((group) => <SupplierPlan key={group.supplier} {...group} />)}
      {!groups.size && <Card><CardContent className="py-16 text-center text-sm text-muted-foreground">{t("purchasing.noPlans", "No purchase recommendations are awaiting approval.")}</CardContent></Card>}
    </section>
  </main>;
}
