import Link from "next/link";
import { BellRing, Check, CircleCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getI18n } from "@/i18n/server";
import { db } from "@/server/db/client";
import { updateAlert } from "./actions";

export const dynamic = "force-dynamic";
export default async function AlertsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const { t } = await getI18n();
  const requestedStatus = typeof raw.status === "string" ? raw.status : "NEW";
  const requestedSeverity = typeof raw.severity === "string" ? raw.severity : "";
  const status = requestedStatus === "all" ? "" : requestedStatus;
  const severity = requestedSeverity === "all" ? "" : requestedSeverity;
  const [alerts, counts] = await Promise.all([db.inventoryAlert.findMany({ where: { ...(status ? { status } : {}), ...(severity ? { severity } : {}) }, include: { skuVariant: true }, orderBy: { generatedAt: "desc" }, take: 200 }), db.inventoryAlert.groupBy({ by: ["status"], _count: true })]);
  return <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:space-y-6 sm:px-6 sm:py-8">
    <header><p className="text-sm font-medium text-muted-foreground">{t("alerts.eyebrow", "Exception management")}</p><h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{t("alerts.title", "Alerts center")}</h1><p className="mt-2 text-sm text-muted-foreground">{counts.map((x) => `${x._count} ${t(`status.${x.status}`, x.status.toLowerCase())}`).join(" · ")}</p></header>
    <Card><CardContent className="pt-6"><form className="flex flex-wrap gap-3"><Select name="status" defaultValue={status || "all"}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">{t("filter.all", "All")} {t("common.status", "statuses")}</SelectItem>{["NEW", "REVIEWED", "RESOLVED"].map((x) => <SelectItem key={x} value={x}>{t(`status.${x}`, x)}</SelectItem>)}</SelectContent></Select><Select name="severity" defaultValue={severity || "all"}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">{t("filter.all", "All")} severities</SelectItem>{["CRITICAL", "HIGH", "MEDIUM"].map((x) => <SelectItem key={x} value={x}>{t(`status.${x}`, x)}</SelectItem>)}</SelectContent></Select><Button type="submit">{t("inventory.apply", "Apply")}</Button></form></CardContent></Card>
    <Card><CardHeader><CardTitle className="flex items-center gap-2"><BellRing className="size-5" />{t("alerts.heading", "Alerts")}</CardTitle></CardHeader><CardContent className="divide-y p-0">{alerts.map((a) => <article key={a.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Badge variant={a.severity === "CRITICAL" ? "destructive" : "outline"}>{t(`status.${a.severity}`, a.severity)}</Badge><Badge variant="secondary">{a.alertType.replaceAll("_", " ")}</Badge><Link className="font-mono text-sm font-medium hover:underline" href={`/inventory/${a.skuVariant.externalSku}`}>{a.skuVariant.externalSku}</Link></div><h2 className="mt-2 font-medium">{a.title}</h2><p className="mt-1 text-sm text-muted-foreground">{a.message}</p></div><div className="grid shrink-0 grid-cols-2 gap-2 sm:flex">{a.status === "NEW" ? <form action={updateAlert.bind(null, a.id, "REVIEWED")}><Button className="min-h-10 w-full" size="sm" variant="outline"><Check className="size-4" />{t("alerts.review", "Review")}</Button></form> : null}{a.status !== "RESOLVED" ? <form action={updateAlert.bind(null, a.id, "RESOLVED")}><Button className="min-h-10 w-full" size="sm"><CircleCheck className="size-4" />{t("alerts.resolve", "Resolve")}</Button></form> : null}</div></article>)}{alerts.length === 0 ? <p className="py-16 text-center text-sm text-muted-foreground">{t("alerts.empty", "No alerts match this view.")}</p> : null}</CardContent></Card>
  </main>;
}
