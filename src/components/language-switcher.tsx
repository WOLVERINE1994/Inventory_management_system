"use client";

import { useRouter } from "next/navigation";
import type { Locale } from "@/i18n/translations";

export function LanguageSwitcher({ locale, label }: { locale: Locale; label: string }) {
  const router = useRouter();
  return <label className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-md border px-2 text-xs font-medium text-foreground">
    <span className="sr-only sm:not-sr-only">{label}</span>
    <select
      aria-label={label}
      className="bg-transparent text-sm outline-none"
      value={locale}
      onChange={(event) => {
        document.cookie = `inventory-language=${event.target.value}; path=/; max-age=31536000; samesite=lax`;
        router.refresh();
      }}
    >
      <option value="en">English</option>
      <option value="hi">हिन्दी</option>
    </select>
  </label>;
}
