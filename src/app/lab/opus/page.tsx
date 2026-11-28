import Link from "next/link";
import "./_lab/index.css";
import { VERSIONS } from "./versions";

export default function LabIndex() {
  return (
    <main className="labi-page">
      <header className="labi-header">
        <p className="labi-crumb">Design lab · opus</p>
        <h1 className="labi-title">Ten visual identities</h1>
        <p className="labi-lede">
          Each version shows the same six screens with the same sample year: landing hero, trade count, year picture, Nov 5,
          finale and the 9:16 share card.
        </p>
      </header>
      <ol className="labi-list">
        {VERSIONS.map((v) => (
          <li key={v.id}>
            <Link href={`/lab/opus/${v.id}`} className="labi-item">
              <span className="labi-swatch" style={{ background: v.palette[0] }}>
                {v.palette.slice(1).map((c) => (
                  <span key={c} style={{ background: c }} />
                ))}
              </span>
              <span className="labi-body">
                <span className="labi-id">
                  {v.id} · {v.ground} ground · {v.volume}
                </span>
                <span className="labi-name">{v.name}</span>
                <span className="labi-concept">{v.concept}</span>
                <span className="labi-fonts">
                  {v.fonts[0]} + {v.fonts[1]}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </main>
  );
}
