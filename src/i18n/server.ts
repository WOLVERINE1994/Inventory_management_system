import "server-only";
import { cookies } from "next/headers";
import { localeCode, translate, type Locale } from "./translations";

export async function getLocale(): Promise<Locale> {
  return (await cookies()).get("inventory-language")?.value === "hi" ? "hi" : "en";
}

export async function getI18n() {
  const locale = await getLocale();
  return { locale, localeCode: localeCode(locale), t: (key: string, fallback?: string) => translate(locale, key, fallback) };
}
