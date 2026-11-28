import { readFileSync } from "node:fs";
import type { ShareFont } from "../index";

/**
 * The faces the After Hours share images are drawn with, under the family
 * names the layout asks for. The renderer reads static TTF/OTF/WOFF only, not
 * WOFF2 or variable fonts.
 *
 * STAND-IN: these point at the app's bundled Archivo files until static
 * instances of Bodoni Moda (regular, italic) and Instrument Sans (regular,
 * semibold) are added to `./fonts/` with their OFL licence texts. Swapping
 * them in is a change to this file only.
 */
export const AH_FAMILY = { display: "AH Display", sans: "AH Sans" } as const;

const FILES: { name: string; weight: ShareFont["weight"]; style: ShareFont["style"]; load: () => Buffer }[] = [
  { name: AH_FAMILY.display, weight: 400, style: "normal", load: () => readFileSync(new URL("../../fonts/Archivo-Medium.ttf", import.meta.url)) },
  { name: AH_FAMILY.sans, weight: 400, style: "normal", load: () => readFileSync(new URL("../../fonts/Archivo-Medium.ttf", import.meta.url)) },
  { name: AH_FAMILY.sans, weight: 600, style: "normal", load: () => readFileSync(new URL("../../fonts/Archivo-Bold.ttf", import.meta.url)) },
];

let cache: ShareFont[] | null = null;

export function afterHoursFonts(): ShareFont[] {
  if (!cache) {
    cache = FILES.map((f) => {
      const b = f.load();
      return { name: f.name, weight: f.weight, style: f.style, data: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer };
    });
  }
  return cache;
}
