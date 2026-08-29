import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { db } from "@/server/db/client";
import { ImportForm } from "./import-form";

export const dynamic = "force-dynamic";

export default async function ImportsPage() {
  const imports = await db.importBatch.findMany({ orderBy: { startedAt: "desc" }, take: 25 });
  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-5 sm:space-y-8 sm:px-6 sm:py-10">
      <div><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Data imports</h1><p className="mt-2 text-sm text-muted-foreground sm:text-base">Validate and load master or daily sales workbooks with a complete audit trail.</p></div>
      <Card><CardHeader><CardTitle>Import workbook</CardTitle><CardDescription>Duplicate files are detected by SHA-256 checksum before data is written.</CardDescription></CardHeader><CardContent><ImportForm /></CardContent></Card>
      <Card><CardHeader><CardTitle>Import history</CardTitle><CardDescription>Latest 25 import attempts, including failed validation runs.</CardDescription></CardHeader><CardContent className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>File</TableHead><TableHead>Type</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Rows</TableHead><TableHead>Started</TableHead></TableRow></TableHeader><TableBody>{imports.map((item) => <TableRow key={item.id}><TableCell className="max-w-64 truncate font-medium">{item.fileName}</TableCell><TableCell>{item.importType.replaceAll("_", " ")}</TableCell><TableCell><Badge variant={item.status === "SUCCESS" ? "secondary" : item.status === "FAILED" ? "destructive" : "outline"}>{item.status}</Badge></TableCell><TableCell className="text-right font-mono">{item.totalRows.toLocaleString("en-IN")}</TableCell><TableCell>{item.startedAt.toLocaleString("en-IN")}</TableCell></TableRow>)}{!imports.length && <TableRow><TableCell colSpan={5} className="py-10 text-center text-muted-foreground">No imports recorded.</TableCell></TableRow>}</TableBody></Table></CardContent></Card>
    </main>
  );
}
