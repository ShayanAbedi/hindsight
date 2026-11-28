import Link from "next/link";
import "../_lab/index.css";
import { R2_VERSIONS } from "./versions";

export default function R2Index() {
  return (
    <main className="labi-page">
      <header className="labi-header">
        <p className="labi-crumb">
          <Link href="/lab/opus">Design lab · opus</Link> · round 2
        </p>
        <h1 className="labi-title">Five iterations on Swiss Index and Gallery Placard</h1>
        <p className="labi-lede">
          The two picks from round 1 stay as they are: O-02 Swiss Index at <Link href="/lab/opus/v02">/lab/opus/v02</Link> and
          F-03 Gallery Placard on the other lab branch. Each version below shows the same six screens plus the finale for a
          holdings-only person.
        </p>
      </header>
      <ol className="labi-list">
        {R2_VERSIONS.map((v) => (
          <li key={v.id}>
            <Link href={`/lab/opus/r2/${v.id}`} className="labi-item">
              <span className="labi-swatch" style={{ background: v.palette[0] }}>
                {v.palette.slice(1).map((c) => (
                  <span key={c} style={{ background: c }} />
                ))}
              </span>
              <span className="labi-body">
                <span className="labi-id">
                  r2 {v.id} · {v.ground} ground
                </span>
                <span className="labi-name">{v.name}</span>
                <span className="labi-concept">{v.concept}</span>
                <span className="labi-fonts">{v.changes}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </main>
  );
}
