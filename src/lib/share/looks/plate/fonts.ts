import { readFileSync } from "node:fs";
import { parseFontMetrics, type FontMetrics } from "../../text";
import type { ShareFont } from "../index";

/**
 * The font files the Plate Index share images are drawn with: Instrument
 * Serif (upright, and italic for the wordmark), Inter Tight and IBM Plex Mono, all under the SIL Open Font License
 * (the licence texts sit next to the files). Static instances, because the
 * renderer cannot read variable fonts. Each path is a literal so the bundler
 * ships exactly these files.
 */
export const PLATE_FONT_FILES = {
  serif: { family: "Instrument Serif", weight: 400, style: "normal", load: () => readFileSync(new URL("./InstrumentSerif-Regular.ttf", import.meta.url)) },
  /** The wordmark only. */
  "serif-italic": { family: "Instrument Serif", weight: 400, style: "italic", load: () => readFileSync(new URL("./InstrumentSerif-Italic.ttf", import.meta.url)) },
  sans: { family: "Inter Tight", weight: 400, style: "normal", load: () => readFileSync(new URL("./InterTight-Regular.ttf", import.meta.url)) },
  "sans-semibold": { family: "Inter Tight", weight: 600, style: "normal", load: () => readFileSync(new URL("./InterTight-SemiBold.ttf", import.meta.url)) },
  mono: { family: "IBM Plex Mono", weight: 400, style: "normal", load: () => readFileSync(new URL("./IBMPlexMono-Regular.ttf", import.meta.url)) },
  "mono-medium": { family: "IBM Plex Mono", weight: 500, style: "normal", load: () => readFileSync(new URL("./IBMPlexMono-Medium.ttf", import.meta.url)) },
} as const;

export type PlateFace = keyof typeof PLATE_FONT_FILES;

const data = new Map<PlateFace, Buffer>();
const metrics = new Map<PlateFace, FontMetrics>();

/** The raw file, read once per process. */
function fontData(face: PlateFace): Buffer {
  let buffer = data.get(face);
  if (!buffer) {
    buffer = PLATE_FONT_FILES[face].load();
    data.set(face, buffer);
  }
  return buffer;
}

export function plateMetrics(face: PlateFace): FontMetrics {
  let m = metrics.get(face);
  if (!m) {
    m = parseFontMetrics(new Uint8Array(fontData(face)));
    metrics.set(face, m);
  }
  return m;
}

/** In the shape the image renderer takes. */
export function plateFonts(): ShareFont[] {
  return (Object.keys(PLATE_FONT_FILES) as PlateFace[]).map((face) => {
    const buffer = fontData(face);
    return {
      name: PLATE_FONT_FILES[face].family,
      weight: PLATE_FONT_FILES[face].weight,
      style: PLATE_FONT_FILES[face].style,
      data: buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer,
    };
  });
}
