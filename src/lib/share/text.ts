/**
 * Text measurement for the share images. The renderer wraps text itself but
 * cannot tell us whether it overflowed, so we measure with the real glyph
 * advances, break the lines ourselves and draw each line as it is.
 */

export interface FontMetrics {
  unitsPerEm: number;
  /** Advance width of a code point, in font units. Unmapped code points use the missing glyph. */
  advance(codePoint: number): number;
  /** Whether the font draws this code point at all. */
  has(codePoint: number): boolean;
}

/** Reads `head`, `hhea`, `hmtx` and `cmap` (formats 4 and 12) from a TrueType/OpenType file. */
export function parseFontMetrics(bytes: Uint8Array): FontMetrics {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = view.getUint32(0);
  if (tag !== 0x00010000 && tag !== 0x4f54544f /* OTTO */) throw new Error("not a TrueType or OpenType font");

  const tables = new Map<string, number>();
  const numTables = view.getUint16(4);
  for (let i = 0; i < numTables; i++) {
    const rec = 12 + i * 16;
    const name = String.fromCharCode(...bytes.subarray(rec, rec + 4));
    tables.set(name, view.getUint32(rec + 8));
  }
  const table = (name: string) => {
    const offset = tables.get(name);
    if (offset === undefined) throw new Error(`font has no ${name} table`);
    return offset;
  };

  const unitsPerEm = view.getUint16(table("head") + 18);
  const numberOfHMetrics = view.getUint16(table("hhea") + 34);
  const hmtx = table("hmtx");
  const advanceOfGlyph = (glyph: number) => view.getUint16(hmtx + 4 * Math.min(glyph, numberOfHMetrics - 1));

  const glyphOf = cmapLookup(view, table("cmap"));
  const cache = new Map<number, number>();
  return {
    unitsPerEm,
    advance(codePoint) {
      let width = cache.get(codePoint);
      if (width === undefined) {
        width = advanceOfGlyph(glyphOf(codePoint));
        cache.set(codePoint, width);
      }
      return width;
    },
    has(codePoint) {
      return glyphOf(codePoint) !== 0;
    },
  };
}

function cmapLookup(view: DataView, cmap: number): (codePoint: number) => number {
  const count = view.getUint16(cmap + 2);
  let format4: number | null = null;
  let format12: number | null = null;
  for (let i = 0; i < count; i++) {
    const rec = cmap + 4 + i * 8;
    const platform = view.getUint16(rec);
    const encoding = view.getUint16(rec + 2);
    const sub = cmap + view.getUint32(rec + 4);
    const format = view.getUint16(sub);
    if (format === 12 && (platform === 0 || (platform === 3 && encoding === 10))) format12 = sub;
    if (format === 4 && (platform === 0 || (platform === 3 && encoding === 1))) format4 = sub;
  }

  if (format12 !== null) {
    const sub = format12;
    const groups = view.getUint32(sub + 12);
    return (cp) => {
      for (let g = 0; g < groups; g++) {
        const rec = sub + 16 + g * 12;
        const start = view.getUint32(rec);
        const end = view.getUint32(rec + 4);
        if (cp >= start && cp <= end) return view.getUint32(rec + 8) + (cp - start);
      }
      return 0;
    };
  }
  if (format4 !== null) {
    const sub = format4;
    const segX2 = view.getUint16(sub + 6);
    const ends = sub + 14;
    const starts = ends + segX2 + 2;
    const deltas = starts + segX2;
    const ranges = deltas + segX2;
    return (cp) => {
      if (cp > 0xffff) return 0;
      for (let s = 0; s < segX2; s += 2) {
        if (cp > view.getUint16(ends + s)) continue;
        const start = view.getUint16(starts + s);
        if (cp < start) return 0;
        const delta = view.getInt16(deltas + s);
        const rangeOffset = view.getUint16(ranges + s);
        if (rangeOffset === 0) return (cp + delta) & 0xffff;
        const glyph = view.getUint16(ranges + s + rangeOffset + 2 * (cp - start));
        return glyph === 0 ? 0 : (glyph + delta) & 0xffff;
      }
      return 0;
    };
  }
  throw new Error("font has no usable cmap");
}

/** Width in pixels. `letterSpacing` is in em, as the renderer applies it after every character. */
export function textWidth(text: string, metrics: FontMetrics, fontSize: number, letterSpacing = 0): number {
  let units = 0;
  let chars = 0;
  for (const ch of text) {
    units += metrics.advance(ch.codePointAt(0)!);
    chars++;
  }
  return (units / metrics.unitsPerEm) * fontSize + chars * letterSpacing * fontSize;
}

/** Drops characters the font cannot draw (emoji, mostly) and collapses whitespace. */
export function drawable(text: string, metrics: FontMetrics): string {
  let out = "";
  for (const ch of text) out += /\s/.test(ch) || metrics.has(ch.codePointAt(0)!) ? ch : "";
  return out.replace(/\s+/g, " ").trim();
}

export interface FitOptions {
  text: string;
  metrics: FontMetrics;
  maxWidth: number;
  maxLines: number;
  maxSize: number;
  minSize: number;
  /** In em. */
  letterSpacing?: number;
  step?: number;
}

export interface Fit {
  fontSize: number;
  lines: string[];
  truncated: boolean;
}

/** Room left for kerning and rounding, which the advance widths do not include. */
const SAFETY = 0.96;

/**
 * The largest size, stepping down from `maxSize`, at which `text` wraps into
 * `maxLines` without any line overflowing. A single word too long for the
 * line at `minSize` shrinks further rather than overflow; text that still has
 * too many lines at `minSize` is cut at a word with an ellipsis.
 */
export function fitText(options: FitOptions): Fit {
  const { metrics, maxLines, maxSize, minSize, letterSpacing = 0, step = 2 } = options;
  const maxWidth = options.maxWidth * SAFETY;
  const words = options.text.split(/\s+/).filter(Boolean);
  const width = (s: string, size: number) => textWidth(s, metrics, size, letterSpacing);

  for (let size = maxSize; size >= minSize; size -= step) {
    const lines = wrap(words, (s) => width(s, size), maxWidth);
    if (lines && lines.length <= maxLines) return { fontSize: size, lines, truncated: false };
  }

  // The longest word decides how small we may have to go.
  const longest = Math.max(...words.map((w) => width(w, 1)), 0);
  const size = longest * minSize > maxWidth ? Math.floor(maxWidth / longest) : minSize;
  const lines = wrap(words, (s) => width(s, size), maxWidth) ?? [];
  if (lines.length <= maxLines) return { fontSize: size, lines, truncated: false };

  const kept = lines.slice(0, maxLines);
  let last = kept[maxLines - 1];
  while (last.includes(" ") && width(`${last}…`, size) > maxWidth) last = last.slice(0, last.lastIndexOf(" "));
  kept[maxLines - 1] = `${last.replace(/[\s,.;:!?—-]+$/, "")}…`;
  return { fontSize: size, lines: kept, truncated: true };
}

/** Greedy word wrap; null when a single word is wider than the line. */
function wrap(words: string[], width: (s: string) => number, maxWidth: number): string[] | null {
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (width(word) > maxWidth) return null;
    const candidate = line ? `${line} ${word}` : word;
    if (width(candidate) <= maxWidth) {
      line = candidate;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}
