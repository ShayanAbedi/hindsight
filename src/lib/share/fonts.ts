import { readFileSync } from "node:fs";
import { THEME } from "@/lib/theme";
import { parseFontMetrics, type FontMetrics } from "./text";

/**
 * The font files the share images are drawn with. Both families are under the
 * SIL Open Font License; the licence texts sit next to the files.
 * Static instances, because the renderer cannot read variable fonts. Each
 * path is a literal so the bundler ships exactly these files.
 */
export const FONT_FILES = {
  "display-medium": { family: THEME.font.display, weight: 500, load: () => readFileSync(new URL("./fonts/Archivo-Medium.ttf", import.meta.url)) },
  "display-bold": { family: THEME.font.display, weight: 700, load: () => readFileSync(new URL("./fonts/Archivo-Bold.ttf", import.meta.url)) },
  "display-black": { family: THEME.font.display, weight: 900, load: () => readFileSync(new URL("./fonts/Archivo-Black.ttf", import.meta.url)) },
  "mono-medium": { family: THEME.font.mono, weight: 500, load: () => readFileSync(new URL("./fonts/JetBrainsMono-Medium.ttf", import.meta.url)) },
  "mono-bold": { family: THEME.font.mono, weight: 700, load: () => readFileSync(new URL("./fonts/JetBrainsMono-Bold.ttf", import.meta.url)) },
} as const;

export type FontFace = keyof typeof FONT_FILES;

const data = new Map<FontFace, Buffer>();
const metrics = new Map<FontFace, FontMetrics>();

/** The raw file, read once per process. The files never change at runtime. */
export function fontData(face: FontFace): Buffer {
  let buffer = data.get(face);
  if (!buffer) {
    buffer = FONT_FILES[face].load();
    data.set(face, buffer);
  }
  return buffer;
}

export function metricsFor(face: FontFace): FontMetrics {
  let m = metrics.get(face);
  if (!m) {
    m = parseFontMetrics(new Uint8Array(fontData(face)));
    metrics.set(face, m);
  }
  return m;
}

/** In the shape `ImageResponse` takes. */
export function imageFonts() {
  return (Object.keys(FONT_FILES) as FontFace[]).map((face) => {
    const buffer = fontData(face);
    return {
      name: FONT_FILES[face].family,
      weight: FONT_FILES[face].weight,
      style: "normal" as const,
      data: buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer,
    };
  });
}
