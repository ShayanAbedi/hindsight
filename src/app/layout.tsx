import type { Metadata } from "next";
import { Archivo, JetBrains_Mono } from "next/font/google";
import { APP } from "@/lib/config";
import "./globals.css";

/** Display face for numerals and headlines; mono for tickers and data. Names match `THEME.font`. */
const display = Archivo({ variable: "--font-archivo", subsets: ["latin"] });
const mono = JetBrains_Mono({ variable: "--font-jetbrains-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: APP.name,
  description: "Your 2026 in the market, as a story.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${mono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
