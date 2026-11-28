import Link from "next/link";
import { VERSIONS } from "./versions";

/** Index of the ten candidates. */
export default function LabIndex() {
  return (
    <main style={{ maxWidth: 880, margin: "0 auto", padding: "48px 28px 80px" }}>
      <h1 style={{ font: "700 28px/1.15 ui-sans-serif, system-ui, sans-serif", margin: 0 }}>UI lab: ten candidate identities</h1>
      <p style={{ font: "400 16px/1.45 ui-sans-serif, system-ui, sans-serif", margin: "10px 0 30px", maxWidth: 640 }}>
        Each version shows the same six screens with the same sample data: landing hero, trade count, year picture, Nov 5,
        finale and the 9:16 share card.
      </p>
      <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 10 }}>
        {VERSIONS.map((v) => (
          <li key={v.id}>
            <Link
              href={`/lab/fable/${v.id}`}
              style={{
                display: "grid",
                gridTemplateColumns: "56px 1fr",
                gap: 16,
                padding: "16px 18px",
                background: "#f2f2f2",
                color: "#111",
                textDecoration: "none",
                borderRadius: 10,
              }}
            >
              <span style={{ font: "600 15px/1.3 ui-monospace, Menlo, monospace" }}>{v.id}</span>
              <span>
                <strong style={{ font: "700 18px/1.25 ui-sans-serif, system-ui, sans-serif", display: "block" }}>{v.name}</strong>
                <span style={{ font: "400 15px/1.4 ui-sans-serif, system-ui, sans-serif", display: "block", marginTop: 3 }}>{v.concept}</span>
                <span style={{ font: "500 12px/1.3 ui-monospace, Menlo, monospace", display: "block", marginTop: 8, color: "#444" }}>
                  {v.ground} ground · {v.volume} · {v.type}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </main>
  );
}
