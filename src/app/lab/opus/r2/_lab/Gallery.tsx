import Link from "next/link";
import type { ReactNode } from "react";
import { R2_VERSIONS, type R2Version } from "../versions";
import "./gallery.css";

export interface R2Screens {
  landing: ReactNode;
  tradeCount: ReactNode;
  yearPicture: ReactNode;
  nov5: ReactNode;
  finale: ReactNode;
  card: ReactNode;
  holderFinale: ReactNode;
}

const LABELS: [keyof R2Screens, string][] = [
  ["landing", "1 · Landing hero"],
  ["tradeCount", "2 · Trade count"],
  ["yearPicture", "3 · Year picture"],
  ["nov5", "4 · Nov 5"],
  ["finale", "5 · Finale"],
  ["card", "6 · Share card 9:16"],
  ["holderFinale", "7 · Finale, holdings-only person"],
];

/**
 * A round 2 version's seven screens as phone frames on neutral mid-grey.
 * Lab chrome only: not part of any version.
 */
export function Gallery({ version, className, screens }: { version: R2Version; className?: string; screens: R2Screens }) {
  const i = R2_VERSIONS.findIndex((v) => v.id === version.id);
  const prev = R2_VERSIONS[i - 1];
  const next = R2_VERSIONS[i + 1];
  return (
    <main className="lab2-page">
      <header className="lab2-header">
        <div>
          <p className="lab2-crumb">
            <Link href="/lab/opus/r2">Lab · opus · round 2</Link> / {version.id}
          </p>
          <h1 className="lab2-title">{version.name}</h1>
          <p className="lab2-concept">{version.concept}</p>
        </div>
        <dl className="lab2-meta">
          <div>
            <dt>Type</dt>
            <dd>
              {version.fonts[0] === version.fonts[1] ? version.fonts[0] : `${version.fonts[0]} + ${version.fonts[1]}`}
            </dd>
          </div>
          <div>
            <dt>Palette</dt>
            <dd className="lab2-swatches">
              {version.palette.map((c) => (
                <span key={c} style={{ background: c }} title={c} />
              ))}
            </dd>
          </div>
          <div>
            <dt>From v0s</dt>
            <dd>{version.changes}</dd>
          </div>
        </dl>
      </header>

      <div className={`lab2-grid ${className ?? ""}`}>
        {LABELS.map(([key, label]) => (
          <figure key={key} className="lab2-figure">
            <figcaption className="lab2-label">{label}</figcaption>
            <div className={key === "card" ? "lab2-card" : "lab2-phone"}>{screens[key]}</div>
          </figure>
        ))}
      </div>

      <nav className="lab2-nav">
        {prev ? <Link href={`/lab/opus/r2/${prev.id}`}>← {prev.id} {prev.name}</Link> : <span />}
        {next ? <Link href={`/lab/opus/r2/${next.id}`}>{next.id} {next.name} →</Link> : <span />}
      </nav>
    </main>
  );
}
