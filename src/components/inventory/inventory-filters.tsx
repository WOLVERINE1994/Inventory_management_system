"use client";
import { useRouter } from "next/navigation";
import { FormEvent } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Props = { values: Record<string, string | number>; options: Record<string, string[]> };
const fields = [["category", "Category"], ["gender", "Gender"], ["brand", "Brand"], ["supplier", "Supplier"], ["size", "Size"], ["colour", "Colour"], ["status", "Status"]] as const;
export function InventoryFilters({ values, options }: Props) {
  const router = useRouter();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const data = new FormData(event.currentTarget); const params = new URLSearchParams();
    for (const [key, value] of data.entries()) if (String(value) && String(value) !== "all") params.set(key, String(value));
    router.push(`/inventory?${params.toString()}`);
  }
  return <form onSubmit={submit} className="space-y-4">
    <div className="flex items-center gap-2 text-sm font-medium"><SlidersHorizontal className="size-4" /> Filters</div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <div className="relative xl:col-span-2"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" /><Input name="q" defaultValue={String(values.q ?? "")} className="pl-9" placeholder="Search SKU, product, brand or colour" /></div>
      {fields.map(([name, label]) => <Select key={name} name={name} defaultValue={String(values[name] || "all")}><SelectTrigger className="w-full"><SelectValue placeholder={label} /></SelectTrigger><SelectContent><SelectItem value="all">All {label.toLowerCase()}s</SelectItem>{(options[name] ?? []).map(value => <SelectItem key={value} value={value}>{value.replaceAll("_", " ")}</SelectItem>)}</SelectContent></Select>)}
      <Select name="sort" defaultValue={String(values.sort || "sku")}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{[["sku","SKU"],["stock","Stock"],["cover","Days of cover"],["reorder","Order quantity"],["value","Inventory value"],["sales","Units sold"]].map(([v,l]) => <SelectItem key={v} value={v}>Sort: {l}</SelectItem>)}</SelectContent></Select>
      <Select name="dir" defaultValue={String(values.dir || "asc")}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="asc">Ascending</SelectItem><SelectItem value="desc">Descending</SelectItem></SelectContent></Select>
    </div>
    <div className="grid grid-cols-2 gap-2 sm:flex"><Button className="min-h-10" type="submit">Apply filters</Button><Button className="min-h-10" type="button" variant="outline" onClick={() => router.push("/inventory")}>Reset</Button></div>
  </form>;
}
