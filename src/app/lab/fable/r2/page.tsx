import type { Metadata } from "next";
import Link from "next/link";
import { VERSIONS } from "./versions";

export const metadata: Metadata = { title: "UI lab, round 2 (fable)" };

const row = { display: "grid", gridTemplateColumns: "56px 1fr", gap: 16, padding: "16px 18px", background: "#f2f2f2", color: "#111", textDecoration: "none", borderRadius: 10 } as const;
const sans = "ui-sans-serif, system-ui, sans-serif";
const mono = "ui-monospace, Menlo, monospace";

/** Index of round 2: the two v0s, then the five iterations. */
export default function Round2Index() {
  return (
    <main style={{ maxWidth: 880, margin: "0 auto", padding: "48px 28px 80px" }}>
      <h1 style={{ font: `700 28px/1.15 ${sans}`, margin: 0 }}>UI lab, round 2: five iterations on the two picks</h1>
      <p style={{ font: `400 16px/1.45 ${sans}`, margin: "10px 0 26px", maxWidth: 680 }}>
        Each version shows the six screens from round 1 with the same sample data, plus the finale for the holder demo. The share
        cards use only flex layout, solid colours, borders and text, so the share-image renderer could draw them.
      </p>

      <h2 style={{ font: `600 13px/1 ${mono}`, letterSpacing: "0.06em", textTransform: "uppercase", margin: "0 0 10px" }}>The v0s (unchanged)</h2>
      <div style={{ display: "grid", gap: 10, marginBottom: 30 }}>
        <Link href="/lab/fable/v03" style={row}>
          <span style={{ font: `600 15px/1.3 ${mono}` }}>F-03</span>
          <span>
            <strong style={{ font: `700 18px/1.25 ${sans}`, display: "block" }}>Gallery Placard</strong>
            <span style={{ font: `400 15px/1.4 ${sans}`, display: "block", marginTop: 3 }}>
              Each number hangs as a framed piece on a white wall with a museum placard beneath it.
            </span>
          </span>
        </Link>
        <div style={row}>
          <span style={{ font: `600 15px/1.3 ${mono}` }}>O-02</span>
          <span>
            <strong style={{ font: `700 18px/1.25 ${sans}`, display: "block" }}>Swiss Index</strong>
            <span style={{ font: `400 15px/1.4 ${sans}`, display: "block", marginTop: 3 }}>
              A strict hairline six-column grid, every screen one numbered fact marked by a single orange square. It lives in the other
              lab at /lab/opus/v02, on its own branch.
            </span>
          </span>
        </div>
      </div>

      <h2 style={{ font: `600 13px/1 ${mono}`, letterSpacing: "0.06em", textTransform: "uppercase", margin: "0 0 10px" }}>The five</h2>
      <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 10 }}>
        {VERSIONS.map((v) => (
          <li key={v.id}>
            <Link href={`/lab/fable/r2/${v.id}`} style={row}>
              <span style={{ font: `600 15px/1.3 ${mono}` }}>{v.id}</span>
              <span>
                <strong style={{ font: `700 18px/1.25 ${sans}`, display: "block" }}>
                  {v.name}
                  {v.edge && <span style={{ font: `600 11px/1 ${mono}`, marginLeft: 10, padding: "2px 5px", border: "1px solid #111", verticalAlign: "middle" }}>edge</span>}
                </strong>
                <span style={{ font: `400 15px/1.4 ${sans}`, display: "block", marginTop: 3 }}>{v.concept}</span>
                <span style={{ font: `400 14px/1.4 ${sans}`, display: "block", marginTop: 6, color: "#333" }}>{v.changes}</span>
                <span style={{ font: `500 12px/1.3 ${mono}`, display: "block", marginTop: 8, color: "#444" }}>
                  {v.type} · accent: {v.accent}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <p style={{ font: `400 14px/1.4 ${sans}`, margin: "22px 0 0" }}>
        <Link href="/lab/fable/r2/names" style={{ color: "#111" }}>Long-name check</Link>: every finale and share card with “Dividend Aristocrat”
        and “Full Port: NVDA”.
      </p>
    </main>
  );
}
