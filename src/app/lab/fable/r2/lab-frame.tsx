import Link from "next/link";
import type { ReactNode } from "react";
import { VERSIONS, versionById } from "./versions";

/** Phone screens are 390x844; the share card is the same width at 9:16. */
export const PHONE = { width: 390, height: 844 } as const;
export const CARD = { width: 390, height: 693 } as const;

export function Frame({ label, height = PHONE.height, children }: { label: string; height?: number; children: ReactNode }) {
  return (
    <figure style={{ width: PHONE.width, margin: 0 }}>
      <figcaption style={{ font: "600 13px/1 ui-monospace, Menlo, monospace", letterSpacing: "0.04em", marginBottom: 10, color: "#111" }}>{label}</figcaption>
      <div
        style={{
          width: PHONE.width,
          height,
          overflow: "hidden",
          position: "relative",
          borderRadius: height === PHONE.height ? 28 : 0,
          boxShadow: "0 0 0 1px rgba(0,0,0,0.55), 0 18px 40px rgba(0,0,0,0.28)",
          isolation: "isolate",
        }}
      >
        {children}
      </div>
    </figure>
  );
}

export interface VersionScreens {
  landing: ReactNode;
  tradeCount: ReactNode;
  yearPicture: ReactNode;
  nov5: ReactNode;
  finale: ReactNode;
  /** The finale for the holder demo: a short archetype name and a holdings-only person. */
  finaleHolder: ReactNode;
  shareCard: ReactNode;
}

const link = { color: "#111", textDecoration: "underline", textUnderlineOffset: 3 } as const;

/** One version's seven screens as labelled frames. At 1600px wide they sit three to a row. */
export function VersionPage({ id, screens }: { id: string; screens: VersionScreens }) {
  const version = versionById(id);
  const index = VERSIONS.findIndex((v) => v.id === id);
  const prev = VERSIONS[index - 1];
  const next = VERSIONS[index + 1];
  return (
    <main style={{ padding: "28px 32px 48px" }}>
      <header style={{ maxWidth: 1250, margin: "0 auto 26px" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 18, flexWrap: "wrap" }}>
          <h1 style={{ font: "700 22px/1.2 ui-sans-serif, system-ui, sans-serif", margin: 0 }}>
            <span style={{ fontFamily: "ui-monospace, Menlo, monospace", fontWeight: 600 }}>r2 {version.id}</span> {version.name}
            {version.edge && <span style={{ font: "600 12px/1 ui-monospace, Menlo, monospace", marginLeft: 10, padding: "3px 6px", border: "1px solid #111" }}>edge</span>}
          </h1>
          <p style={{ font: "400 15px/1.35 ui-sans-serif, system-ui, sans-serif", margin: 0, flex: "1 1 420px" }}>{version.concept}</p>
          <nav style={{ font: "500 13px/1 ui-monospace, Menlo, monospace", display: "flex", gap: 14 }}>
            {prev && <Link href={`/lab/fable/r2/${prev.id}`} style={link}>{`← ${prev.id}`}</Link>}
            <Link href="/lab/fable/r2" style={link}>round 2</Link>
            {next && <Link href={`/lab/fable/r2/${next.id}`} style={link}>{`${next.id} →`}</Link>}
          </nav>
        </div>
        <p style={{ font: "400 13.5px/1.4 ui-sans-serif, system-ui, sans-serif", margin: "8px 0 0", maxWidth: 980 }}>
          <strong>From the v0s:</strong> {version.changes}
        </p>
      </header>
      <div style={{ maxWidth: 1250, margin: "0 auto", display: "flex", flexWrap: "wrap", gap: "34px 40px", alignItems: "flex-start" }}>
        <Frame label="1 · Landing hero">{screens.landing}</Frame>
        <Frame label="2 · Trade count">{screens.tradeCount}</Frame>
        <Frame label="3 · Year picture">{screens.yearPicture}</Frame>
        <Frame label="4 · Nov 5">{screens.nov5}</Frame>
        <Frame label="5 · Finale">{screens.finale}</Frame>
        <Frame label="7 · Finale, holder demo">{screens.finaleHolder}</Frame>
        <Frame label="6 · Share card, 9:16" height={CARD.height}>{screens.shareCard}</Frame>
      </div>
    </main>
  );
}
