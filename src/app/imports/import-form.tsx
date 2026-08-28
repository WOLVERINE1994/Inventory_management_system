"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Upload } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Feedback = { kind: "success" | "error"; message: string } | null;

export function ImportForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setFeedback(null);
    try {
      const response = await fetch("/api/imports", { method: "POST", body: new FormData(event.currentTarget) });
      const body = await response.json();
      if (!response.ok) return setFeedback({ kind: "error", message: body.error ?? "Import failed." });
      setFeedback({ kind: "success", message: "Workbook imported successfully." });
      router.refresh();
    } catch {
      setFeedback({ kind: "error", message: "The import request could not be completed." });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2"><Label htmlFor="importType">Dataset</Label><Select name="importType" defaultValue="master"><SelectTrigger id="importType"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="master">Master and inventory workbook</SelectItem><SelectItem value="daily">Daily sales workbook</SelectItem></SelectContent></Select></div>
        <div className="space-y-2"><Label htmlFor="mode">Import mode</Label><Select name="mode" defaultValue="append"><SelectTrigger id="mode"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="append">Append safely</SelectItem><SelectItem value="replace">Replace matching dataset</SelectItem></SelectContent></Select></div>
      </div>
      <div className="space-y-2"><Label htmlFor="file">Workbook or daily CSV</Label><Input id="file" name="file" type="file" accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" required /><p className="text-xs text-muted-foreground">Maximum 100 MB. CSV is supported for daily sales; master data requires Excel.</p></div>
      {feedback && <Alert variant={feedback.kind === "error" ? "destructive" : "default"}>{feedback.kind === "error" ? <AlertCircle className="size-4" /> : <CheckCircle2 className="size-4" />}<AlertTitle>{feedback.kind === "error" ? "Import not completed" : "Import complete"}</AlertTitle><AlertDescription>{feedback.message}</AlertDescription></Alert>}
      <Button type="submit" disabled={pending}>{pending ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}{pending ? "Importing…" : "Import workbook"}</Button>
    </form>
  );
}
