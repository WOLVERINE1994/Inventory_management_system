import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { LanguageSwitcher } from "@/components/language-switcher";
import { LanguageProvider } from "@/components/language-provider";
import { getI18n } from "@/i18n/server";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Smart Hosiery Inventory",
  description: "Inventory intelligence for hosiery and undergarment businesses.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale, t } = await getI18n();
  return (
    <html
      lang={locale}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full overflow-x-hidden bg-muted/30">
        <LanguageProvider locale={locale}>
        <header className="border-b bg-background">
          <div className="mx-auto flex max-w-7xl flex-col px-4 py-3 sm:px-6 md:h-16 md:flex-row md:items-center md:justify-between md:py-0">
            <Link href="/" className="mb-2 inline-flex min-h-10 items-center font-semibold tracking-tight md:mb-0">{t("app.name", "Smart Hosiery Inventory")}</Link>
            <nav className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-1 overflow-x-auto px-2 pb-1 text-sm text-muted-foreground md:mx-0 md:w-auto md:gap-1 md:overflow-visible md:px-0 md:pb-0" aria-label="Primary navigation">
              <Link href="/" className="inline-flex min-h-10 shrink-0 items-center rounded-md px-3 hover:bg-muted hover:text-foreground">{t("nav.dashboard", "Dashboard")}</Link>
              <Link href="/inventory" className="inline-flex min-h-10 shrink-0 items-center rounded-md px-3 hover:bg-muted hover:text-foreground">{t("nav.inventory", "Inventory")}</Link>
              <Link href="/alerts" className="inline-flex min-h-10 shrink-0 items-center rounded-md px-3 hover:bg-muted hover:text-foreground">{t("nav.alerts", "Alerts")}</Link>
              <Link href="/purchasing" className="inline-flex min-h-10 shrink-0 items-center rounded-md px-3 hover:bg-muted hover:text-foreground">{t("nav.purchasing", "Purchasing")}</Link>
              <Link href="/copilot" className="inline-flex min-h-10 shrink-0 items-center rounded-md px-3 hover:bg-muted hover:text-foreground">{t("nav.copilot", "Copilot")}</Link>
              <Link href="/imports" className="inline-flex min-h-10 shrink-0 items-center rounded-md px-3 hover:bg-muted hover:text-foreground">{t("nav.imports", "Imports")}</Link>
              <LanguageSwitcher locale={locale} label={t("language.label", "Language")} />
            </nav>
          </div>
        </header>
        {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
