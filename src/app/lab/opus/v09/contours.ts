/**
 * Terrain for v09: one hill per month whose height is that month's trades,
 * then contour lines traced with marching squares. Pure and deterministic,
 * so it renders on the server as plain SVG paths.
 */

export interface Hill {
  x: number;
  y: number;
  h: number;
  s: number;
}

/** Hills for twelve monthly counts, laid out along a gentle S across the frame. */
export function monthHills(monthly: number[], w: number, h: number): Hill[] {
  const max = Math.max(1, ...monthly);
  return monthly.map((v, m) => {
    const row = Math.floor(m / 4);
    const col = row % 2 === 0 ? m % 4 : 3 - (m % 4);
    return {
      x: w * (0.14 + col * 0.24),
      y: h * (0.2 + row * 0.3) + (col % 2 ? h * 0.05 : 0),
      h: v / max,
      s: Math.min(w, h) * 0.16,
    };
  });
}

function field(hills: Hill[], x: number, y: number): number {
  let z = 0;
  for (const k of hills) {
    const dx = x - k.x;
    const dy = y - k.y;
    z += k.h * Math.exp(-(dx * dx + dy * dy) / (2 * k.s * k.s));
  }
  return z;
}

/** One SVG path per contour level. `levels` are field heights. */
export function contourPaths(hills: Hill[], w: number, h: number, levels: number[], step = 8): string[] {
  const cols = Math.ceil(w / step) + 1;
  const rows = Math.ceil(h / step) + 1;
  const z: number[][] = [];
  for (let j = 0; j < rows; j++) {
    z.push([]);
    for (let i = 0; i < cols; i++) z[j].push(field(hills, i * step, j * step));
  }
  const r = (n: number) => Math.round(n * 10) / 10;
  return levels.map((L) => {
    let d = "";
    for (let j = 0; j < rows - 1; j++) {
      for (let i = 0; i < cols - 1; i++) {
        const a = z[j][i];
        const b = z[j][i + 1];
        const c = z[j + 1][i + 1];
        const e = z[j + 1][i];
        const idx = (a > L ? 8 : 0) | (b > L ? 4 : 0) | (c > L ? 2 : 0) | (e > L ? 1 : 0);
        if (idx === 0 || idx === 15) continue;
        const x0 = i * step;
        const y0 = j * step;
        const t = (p: number, q: number) => (L - p) / (q - p);
        const top = [x0 + step * t(a, b), y0];
        const right = [x0 + step, y0 + step * t(b, c)];
        const bottom = [x0 + step * t(e, c), y0 + step];
        const left = [x0, y0 + step * t(a, e)];
        const seg = (p: number[], q: number[]) => {
          d += `M${r(p[0])} ${r(p[1])}L${r(q[0])} ${r(q[1])}`;
        };
        switch (idx) {
          case 1:
          case 14:
            seg(left, bottom);
            break;
          case 2:
          case 13:
            seg(bottom, right);
            break;
          case 3:
          case 12:
            seg(left, right);
            break;
          case 4:
          case 11:
            seg(top, right);
            break;
          case 6:
          case 9:
            seg(top, bottom);
            break;
          case 7:
          case 8:
            seg(left, top);
            break;
          case 5:
            seg(left, top);
            seg(bottom, right);
            break;
          case 10:
            seg(top, right);
            seg(left, bottom);
            break;
        }
      }
    }
    return d;
  });
}
