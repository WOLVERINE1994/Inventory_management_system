import { Badge } from "@/components/ui/badge";

const labels: Record<string, string> = { HEALTHY: "Healthy", REORDER_NOW: "Reorder now", LOW_STOCK: "Low stock", STOCKOUT: "Stockout", EXCESS_STOCK: "Excess", DEAD_STOCK: "Dead stock" };
export function StatusBadge({ status }: { status: string }) {
  const tone = status === "HEALTHY" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : status === "EXCESS_STOCK" ? "border-amber-200 bg-amber-50 text-amber-700" : "border-red-200 bg-red-50 text-red-700";
  return <Badge variant="outline" className={tone}>{labels[status] ?? status}</Badge>;
}
