import { PIECE_GRID, type Piece, type PieceShape, type PieceTile, type PieceTone } from "./index";

/** The colours a look draws the piece in. */
export interface PiecePalette {
  ink: string;
  soft: string;
  accent: string;
  /** Hairlines between tiles; leave out for no tile outlines. */
  rule?: string;
  /** Painted behind the piece; leave out for a transparent ground. */
  ground?: string;
}

/** Stroke width for outlines and lines, in grid units. */
export const PIECE_STROKE = 0.035;

const round = (n: number) => Math.round(n * 1000) / 1000;

function shapeMarkup(shape: PieceShape, palette: PiecePalette): string {
  const colour = palette[shape.tone as PieceTone];
  if (shape.kind === "line") {
    return `<line x1="${round(shape.x1)}" y1="${round(shape.y1)}" x2="${round(shape.x2)}" y2="${round(shape.y2)}" stroke="${colour}" stroke-width="${PIECE_STROKE}" stroke-linecap="square"/>`;
  }
  const paint = shape.fill ? `fill="${colour}"` : `fill="none" stroke="${colour}" stroke-width="${PIECE_STROKE}"`;
  if (shape.kind === "circle") {
    return `<circle cx="${round(shape.cx)}" cy="${round(shape.cy)}" r="${round(shape.r)}" ${paint}/>`;
  }
  return `<rect x="${round(shape.x)}" y="${round(shape.y)}" width="${round(shape.w)}" height="${round(shape.h)}" ${paint}/>`;
}

function tileOutline(tile: PieceTile, colour: string): string {
  return `<rect x="${tile.col}" y="${tile.row}" width="${tile.cols}" height="${tile.rows}" fill="none" stroke="${colour}" stroke-width="${PIECE_STROKE / 2}"/>`;
}

/**
 * The piece as a standalone SVG document, for places that cannot run React
 * (the share-image renderer takes it as an image). `upTo` draws only the first
 * tiles, as the piece stood partway through the story.
 */
export function pieceSvg(piece: Piece, palette: PiecePalette, options: { upTo?: number } = {}): string {
  const tiles = piece.tiles.slice(0, options.upTo ?? piece.tiles.length);
  const parts: string[] = [];
  if (palette.ground) parts.push(`<rect x="0" y="0" width="${PIECE_GRID}" height="${PIECE_GRID}" fill="${palette.ground}"/>`);
  if (palette.rule) for (const tile of piece.tiles) parts.push(tileOutline(tile, palette.rule));
  for (const tile of tiles) for (const shape of tile.shapes) parts.push(shapeMarkup(shape, palette));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PIECE_GRID} ${PIECE_GRID}">${parts.join("")}</svg>`;
}

/** The same document as a `data:` URL, ready for an `<img src>`. */
export function pieceDataUrl(piece: Piece, palette: PiecePalette, options: { upTo?: number } = {}): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(pieceSvg(piece, palette, options))}`;
}
