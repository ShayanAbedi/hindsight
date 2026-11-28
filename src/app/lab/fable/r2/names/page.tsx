import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Archetype, RecapSummary } from "@/lib/contracts";
import { getDemoSummary } from "@/lib/demo";
import { CARD, Frame } from "../lab-frame";
import { VERSIONS } from "../versions";
import { buildContent as content1 } from "../v01/content";
import * as v01 from "../v01/screens";
import { buildContent as content2 } from "../v02/content";
import * as v02 from "../v02/screens";
import { buildContent as content3 } from "../v03/content";
import * as v03 from "../v03/screens";
import { buildContent as content4 } from "../v04/content";
import * as v04 from "../v04/screens";
import { buildContent as content5 } from "../v05/content";
import * as v05 from "../v05/screens";

export const metadata: Metadata = { title: "r2 long names · UI lab" };

/** The two archetype names most likely to break a layout: the longest words, and a colon with a ticker. */
const NAMES: Archetype[] = [
  { id: "dividend-aristocrat", name: "Dividend Aristocrat", ticker: null },
  { id: "full-port", name: "Full Port: NVDA", ticker: "NVDA" },
];

const withArchetype = (summary: RecapSummary, archetype: Archetype): RecapSummary => ({ ...summary, archetype });

/**
 * A check page, not a set of screens: every version's finale and share card
 * with the long names, at 60% so one row holds a version.
 */
export default function LongNames() {
  const base = getDemoSummary("trader");
  const summaries = NAMES.map((a) => withArchetype(base, a));
  const rows: { id: string; frames: ReactNode[] }[] = [
    { id: "v01", frames: summaries.flatMap((s) => [<v01.Finale key={`f${s.archetype.id}`} c={content1(s)} />, <v01.ShareCard key={`s${s.archetype.id}`} c={content1(s)} />]) },
    { id: "v02", frames: summaries.flatMap((s) => [<v02.Finale key={`f${s.archetype.id}`} c={content2(s)} />, <v02.ShareCard key={`s${s.archetype.id}`} c={content2(s)} />]) },
    { id: "v03", frames: summaries.flatMap((s) => [<v03.Finale key={`f${s.archetype.id}`} c={content3(s)} />, <v03.ShareCard key={`s${s.archetype.id}`} c={content3(s)} />]) },
    { id: "v04", frames: summaries.flatMap((s) => [<v04.Finale key={`f${s.archetype.id}`} c={content4(s)} />, <v04.ShareCard key={`s${s.archetype.id}`} c={content4(s)} />]) },
    { id: "v05", frames: summaries.flatMap((s) => [<v05.Finale key={`f${s.archetype.id}`} c={content5(s)} />, <v05.ShareCard key={`s${s.archetype.id}`} c={content5(s)} />]) },
  ];
  return (
    <main style={{ padding: "28px 32px 48px" }}>
      <header style={{ maxWidth: 1250, margin: "0 auto 22px" }}>
        <h1 style={{ font: "700 22px/1.2 ui-sans-serif, system-ui, sans-serif", margin: 0 }}>Round 2: long archetype names</h1>
        <p style={{ font: "400 15px/1.4 ui-sans-serif, system-ui, sans-serif", margin: "6px 0 0" }}>
          Each version&apos;s finale and share card with “Dividend Aristocrat” and “Full Port: NVDA”, on the trader demo data.{" "}
          <Link href="/lab/fable/r2" style={{ color: "#111" }}>Back to round 2</Link>
        </p>
      </header>
      <div style={{ maxWidth: 1250, margin: "0 auto", display: "grid", gap: 26 }}>
        {rows.map((row) => (
          <section key={row.id}>
            <h2 style={{ font: "600 13px/1 ui-monospace, Menlo, monospace", margin: "0 0 12px" }}>
              {row.id} {VERSIONS.find((v) => v.id === row.id)?.name}
            </h2>
            <div style={{ display: "flex", gap: 44, alignItems: "flex-start", zoom: 0.6 }}>
              {row.frames.map((frame, i) => (
                <Frame key={i} label={i % 2 ? "Share card" : "Finale"} height={i % 2 ? CARD.height : undefined}>
                  {frame}
                </Frame>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
