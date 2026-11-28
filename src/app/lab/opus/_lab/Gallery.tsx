import Link from "next/link";
import type { ReactNode } from "react";
import { VERSIONS, type LabVersion } from "../versions";
import "./gallery.css";

export interface GalleryScreens {
  landing: ReactNode;
  tradeCount: ReactNode;
  yearPicture: ReactNode;
  nov5: ReactNode;
  finale: ReactNode;
  card: ReactNode;
}

const LABELS: [keyof GalleryScreens, string][] = [
  ["landing", "1 · Landing hero"],
  ["tradeCount", "2 · Trade count"],
  ["yearPicture", "3 · Year picture"],
  ["nov5", "4 · Nov 5"],
  ["finale", "5 · Finale"],
  ["card", "6 · Share card 9:16"],
];

/**
 * A version's six screens as phone frames on a neutral mid-grey page, so
 * light and dark designs are judged on equal footing. Lab chrome only: not
 * part of any version.
 */
export function Gallery({ version, className, screens }: { version: LabVersion; className?: string; screens: GalleryScreens }) {
  const i = VERSIONS.findIndex((v) => v.id === version.id);
  const prev = VERSIONS[i - 1];
  const next = VERSIONS[i + 1];
  return (
    <main className="lab-page">
      <header className="lab-header">
        <div>
          <p className="lab-crumb">
            <Link href="/lab/opus">Lab · opus</Link> / {version.id}
          </p>
          <h1 className="lab-title">{version.name}</h1>
          <p className="lab-concept">{version.concept}</p>
        </div>
        <dl className="lab-meta">
          <div>
            <dt>Type</dt>
            <dd>
              {version.fonts[0]} + {version.fonts[1]}
            </dd>
          </div>
          <div>
            <dt>Palette</dt>
            <dd className="lab-swatches">
              {version.palette.map((c) => (
                <span key={c} style={{ background: c }} title={c} />
              ))}
            </dd>
          </div>
          <div>
            <dt>Signature</dt>
            <dd>{version.signature}</dd>
          </div>
        </dl>
      </header>

      <div className={`lab-grid ${className ?? ""}`}>
        {LABELS.map(([key, label]) => (
          <figure key={key} className="lab-figure">
            <figcaption className="lab-label">{label}</figcaption>
            <div className={key === "card" ? "lab-card" : "lab-phone"}>{screens[key]}</div>
          </figure>
        ))}
      </div>

      <nav className="lab-nav">
        {prev ? <Link href={`/lab/opus/${prev.id}`}>← {prev.id} {prev.name}</Link> : <span />}
        {next ? <Link href={`/lab/opus/${next.id}`}>{next.id} {next.name} →</Link> : <span />}
      </nav>
    </main>
  );
}
