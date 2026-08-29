"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { Bot, Send, Sparkles } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { CopilotAnswer } from "@/server/copilot/provider";

const starters = ["Which products should I reorder today?", "Which products are blocking the most money?", "Which sizes are selling fastest?", "What should I buy from Western Garment Supply?"];

export function CopilotPanel() {
  const { t } = useLanguage();
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<CopilotAnswer | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function ask(value: string) { setLoading(true); setError(""); try { const response = await fetch("/api/copilot", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: value }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); setAnswer(data); } catch (e) { setError(e instanceof Error ? e.message : t("copilot.error", "Unable to answer right now.")); } finally { setLoading(false); } }
  function submit(e: FormEvent) { e.preventDefault(); if (question.trim()) void ask(question); }
  return <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr] lg:gap-6">
    <Card><CardHeader><CardTitle className="flex items-center gap-2"><Sparkles className="size-5" />{t("copilot.try", "Try asking")}</CardTitle><CardDescription>{t("copilot.templates", "Answers use live database metrics and transparent templates—no paid AI service.")}</CardDescription></CardHeader><CardContent className="space-y-2">{starters.map((s) => <Button key={s} variant="outline" className="h-auto min-h-11 w-full justify-start whitespace-normal py-3 text-left" onClick={() => { setQuestion(s); void ask(s); }}>{s}</Button>)}</CardContent></Card>
    <Card><CardHeader><CardTitle className="flex items-center gap-2"><Bot className="size-5" />{t("copilot.title", "Inventory Copilot")}</CardTitle><CardDescription>{t("copilot.askAbout", "Ask about stock risk, purchasing, capital, slow movers, suppliers, or sizes.")}</CardDescription></CardHeader><CardContent><form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row"><Input className="min-h-10" aria-label={t("copilot.title", "Inventory question")} value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={300} placeholder={t("copilot.placeholder", "What should I reorder today?")} /><Button className="min-h-10 sm:w-auto" disabled={loading || question.trim().length < 3}>{loading ? t("copilot.thinking", "Thinking…") : <><Send className="size-4" />{t("copilot.ask", "Ask")}</>}</Button></form>{error && <p className="mt-4 text-sm text-destructive">{error}</p>}{answer && <div aria-live="polite" className="mt-6 space-y-4"><p className="font-medium">{answer.answer}</p><div className="divide-y rounded-lg border">{answer.evidence.map((x) => <div key={x.label} className="flex flex-col gap-1 p-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4">{x.href ? <Link className="break-words font-medium hover:underline" href={x.href}>{x.label}</Link> : <span className="break-words font-medium">{x.label}</span>}<span className="font-mono text-muted-foreground sm:shrink-0">{x.value}</span></div>)}</div><div className="flex flex-wrap gap-2">{answer.followUps.map((x) => <Button className="h-auto min-h-10 whitespace-normal text-left" key={x} size="sm" variant="ghost" onClick={() => { setQuestion(x); void ask(x); }}>{x}</Button>)}</div></div>}</CardContent></Card>
  </div>;
}
