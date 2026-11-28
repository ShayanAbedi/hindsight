import { PIECE_GRID, type Piece, type PieceShape, type PieceTile } from "@/lib/piece";
import { PIECE_STROKE, type PiecePalette } from "@/lib/piece/svg";

function Shape({ shape, palette }: { shape: PieceShape; palette: PiecePalette }) {
  const colour = palette[shape.tone];
  if (shape.kind === "line") {
    return <line x1={shape.x1} y1={shape.y1} x2={shape.x2} y2={shape.y2} stroke={colour} strokeWidth={PIECE_STROKE} strokeLinecap="square" />;
  }
  const paint = shape.fill ? { fill: colour } : { fill: "none", stroke: colour, strokeWidth: PIECE_STROKE };
  if (shape.kind === "circle") return <circle cx={shape.cx} cy={shape.cy} r={shape.r} {...paint} />;
  return <rect x={shape.x} y={shape.y} width={shape.w} height={shape.h} {...paint} />;
}

export interface PieceSvgProps {
  piece: Piece;
  palette: PiecePalette;
  /**
   * How visible each tile is, 0 to 1. A number shows that many tiles (the
   * piece partway through the story); a function lets a slide fade one in.
   * Default: the whole piece.
   */
  reveal?: number | ((tile: PieceTile, index: number) => number);
  /** Show only this tile, filling the drawing: a slide's own plate. */
  only?: PieceTile | null;
  className?: string;
  /** Read aloud; leave out when the piece is decoration beside text that says the same. */
  title?: string;
}

/**
 * Draws the person's piece. Shared by every look: a look chooses the palette
 * and where the piece sits, never the marks themselves.
 */
export function PieceSvg({ piece, palette, reveal, only, className, title }: PieceSvgProps) {
  const viewBox = only ? `${only.col} ${only.row} ${only.cols} ${only.rows}` : `0 0 ${PIECE_GRID} ${PIECE_GRID}`;
  const tiles = only ? [only] : piece.tiles;
  const opacity = (tile: PieceTile, index: number) => {
    if (only || reveal === undefined) return 1;
    return typeof reveal === "number" ? (index < reveal ? 1 : 0) : reveal(tile, index);
  };
  return (
    <svg viewBox={viewBox} className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {palette.ground && !only ? <rect x={0} y={0} width={PIECE_GRID} height={PIECE_GRID} fill={palette.ground} /> : null}
      {palette.rule && !only
        ? piece.tiles.map((tile) => (
            <rect key={`rule-${tile.slide}`} x={tile.col} y={tile.row} width={tile.cols} height={tile.rows} fill="none" stroke={palette.rule} strokeWidth={PIECE_STROKE / 2} />
          ))
        : null}
      {tiles.map((tile) => {
        const visible = opacity(tile, piece.tiles.indexOf(tile));
        if (visible <= 0) return null;
        return (
          <g key={tile.slide} opacity={visible}>
            {tile.shapes.map((shape, i) => (
              <Shape key={i} shape={shape} palette={palette} />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
