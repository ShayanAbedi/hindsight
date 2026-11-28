import type { Metadata, Viewport } from "next";
import { Archivo, JetBrains_Mono } from "next/font/google";
import { Suspense, type ReactNode } from "react";
import { LookRoot } from "@/components/looks/LookRoot";
import { AnalyticsBoot } from "@/lib/analytics/AnalyticsBoot";
import { APP } from "@/lib/config";
import { THEME } from "@/lib/theme";
import "./globals.css";

/** Display face for numerals and headlines; mono for tickers and data. Names match `THEME.font`. */
const display = Archivo({ variable: "--font-archivo", subsets: ["latin"] });
const mono = JetBrains_Mono({ variable: "--font-jetbrains-mono", subsets: ["latin"] });

const description = "Your 2026 in the market, as a story. Read-only, and we never see your brokerage password.";

export const metadata: Metadata = {
  metadataBase: new URL(APP.url),
  title: { default: APP.name, template: `%s · ${APP.name}` },
  description,
  applicationName: APP.name,
  authors: [{ name: APP.authorName, url: APP.authorUrl }],
  openGraph: { type: "website", siteName: APP.name, title: APP.name, description, url: "/" },
  twitter: { card: "summary_large_image", title: APP.name, description },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: THEME.color.ink,
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${mono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {/* The look is read from a cookie, so everything inside renders per request. */}
        <Suspense fallback={null}>
          <LookRoot>{children}</LookRoot>
        </Suspense>
        <AnalyticsBoot />
      </body>
    </html>
  );
}
