/**
 * Round 2: five iterations on the two picks from round 1, which stay as they
 * are and act as the v0s: F-03 Gallery Placard (`../v03`) and O-02 Swiss Index
 * (the other lab's `opus/v02`).
 */
export interface Round2Version {
  id: string;
  name: string;
  concept: string;
  /** What it keeps from the v0s and what it changes or pushes. */
  changes: string;
  type: string;
  accent: string;
  /** True for the one version that tests an edge of the territory. */
  edge?: boolean;
}

export const VERSIONS: Round2Version[] = [
  {
    id: "v01",
    name: "Plate Index",
    concept: "The gallery's plates hung on the Swiss grid: each fact is a numbered catalogue entry with a serif title, mono data and one blue square.",
    changes:
      "Keeps the gallery's data-drawn plate and serif titles, and the index's six-column hairline grid, entry numbers and square mark. Changes the frame into a flat hairline plate on the grid, and sets the facts as catalogue rows.",
    type: "Instrument Serif + Inter Tight + IBM Plex Mono",
    accent: "blue square",
  },
  {
    id: "v02",
    name: "Hang Line",
    concept: "Nothing is framed: one hairline at eye level is the year, January at the left edge and December at the right, and a single red dot marks each fact on it.",
    changes:
      "Keeps the wall, the white space and the single accent. Removes both the frame and the grid, sets everything in one serif, and lets one continuous line carry the data across every screen. The story chrome recedes to a hairline.",
    type: "Newsreader only",
    accent: "red dot",
  },
  {
    id: "v03",
    name: "Plain Figures",
    concept: "A statistical abstract: light-weight numerals in ruled tables, no colour at all, and emphasis carried by weight alone.",
    changes:
      "Keeps the index's grotesk, mono figures and one-fact-per-screen plainness. Turns the vertical grid into horizontal table rules, makes the numerals thin instead of heavy, raises the density, and drops the accent colour entirely.",
    type: "Geist + Geist Mono",
    accent: "none (weight only)",
  },
  {
    id: "v04",
    name: "Print Room",
    concept: "Each fact is a small print on warm paper, pulled in one green ink, centred and signed in italics like an edition: 1/1, title, year.",
    changes:
      "Keeps the gallery's piece-and-caption idea and its serif voice. Replaces the frame with a sheet and plate mark, centres every screen on one axis, warms the paper, and makes the accent the ink the whole print is pulled in.",
    type: "EB Garamond only",
    accent: "green ink",
  },
  {
    id: "v05",
    name: "After Hours",
    concept: "The same gallery with the lights down: a charcoal wall, one lit sheet per screen and the placard in pale type, with the index's orange square as the only colour.",
    changes:
      "Keeps the gallery's piece and placard and the index's orange square. Tests the edge of the territory by going dark: the wall is charcoal, only the sheet is light. Everything else stays as quiet as the picks.",
    type: "Libre Caslon Display + Libre Franklin",
    accent: "orange square",
    edge: true,
  },
];

export function versionById(id: string): Round2Version {
  const found = VERSIONS.find((v) => v.id === id);
  if (!found) throw new Error(`Unknown round 2 version "${id}"`);
  return found;
}
