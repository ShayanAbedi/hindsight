/** A rectangle of whole grid cells. */
export interface Cell {
  col: number;
  row: number;
  cols: number;
  rows: number;
}

/**
 * Cuts a `grid` x `grid` square into exactly `count` rectangles that cover it
 * with no gaps or overlaps. It always cuts the largest rectangle next, across
 * its longer side, so tiles stay comparable in size; where there is a choice
 * (equal rectangles, where to cut) the seeded generator decides, which is what
 * makes one person's layout differ from another's.
 */
export function splitGrid(grid: number, count: number, rand: () => number): Cell[] {
  const wanted = Math.max(1, Math.min(count, grid * grid));
  const cells: Cell[] = [{ col: 0, row: 0, cols: grid, rows: grid }];

  while (cells.length < wanted) {
    const largest = Math.max(...cells.map((c) => c.cols * c.rows));
    const candidates = cells.filter((c) => c.cols * c.rows === largest);
    const pick = candidates[Math.floor(rand() * candidates.length)];
    const acrossCols = pick.cols > pick.rows || (pick.cols === pick.rows && rand() < 0.5);
    const length = acrossCols ? pick.cols : pick.rows;

    // Keep both halves at least two cells deep when there is room for it.
    let cuts = Array.from({ length: length - 1 }, (_, i) => i + 1);
    if (length >= 4) cuts = cuts.filter((c) => c >= 2 && length - c >= 2);
    const cut = cuts[Math.floor(rand() * cuts.length)];

    const first: Cell = acrossCols ? { ...pick, cols: cut } : { ...pick, rows: cut };
    const second: Cell = acrossCols
      ? { ...pick, col: pick.col + cut, cols: pick.cols - cut }
      : { ...pick, row: pick.row + cut, rows: pick.rows - cut };
    cells.splice(cells.indexOf(pick), 1, first, second);
  }
  return cells;
}
