import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-muted/30">
        <header className="border-b bg-background">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
            <Link href="/" className="font-semibold tracking-tight">Smart Hosiery Inventory</Link>
            <nav className="flex items-center gap-5 text-sm text-muted-foreground" aria-label="Primary navigation">
              <Link href="/" className="hover:text-foreground">Dashboard</Link>
              <Link href="/inventory" className="hover:text-foreground">Inventory</Link>
              <Link href="/alerts" className="hover:text-foreground">Alerts</Link>
              <Link href="/purchasing" className="hover:text-foreground">Purchasing</Link>
              <Link href="/copilot" className="hover:text-foreground">Copilot</Link>
              <Link href="/imports" className="hover:text-foreground">Imports</Link>
            </nav>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
