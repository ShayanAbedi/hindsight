/**
 * Round 2: five iterations on the owner's two picks from round 1, which stay
 * as they are and are the v0s:
 * - O-02 Swiss Index (`/lab/opus/v02`)
 * - F-03 Gallery Placard (`/lab/fable/v03`, on the other lab branch)
 */
export interface R2Version {
  id: string;
  name: string;
  concept: string;
  /** What it keeps from the v0s and what it changes. */
  changes: string;
  ground: "light" | "dark";
  fonts: [display: string, text: string];
  /** Ground, ink, then the accent. */
  palette: string[];
}

export const R2_VERSIONS: R2Version[] = [
  {
    id: "v01",
    name: "Catalogue Plate",
    concept: "Each screen is a page of the exhibition catalogue: a numbered plate of your data on the Swiss grid, captioned in a serif.",
    changes:
      "Keeps O-02's six-column grid, index numbers and single orange square, and F-03's serif titles and plate-plus-caption pairing. Changes: the two voices merge on one page, and F-03's shadowed frames flatten into hairline plates.",
    ground: "light",
    fonts: ["Instrument Serif", "Inter Tight"],
    palette: ["#F4F3EF", "#141414", "#FF5A1F"],
  },
  {
    id: "v02",
    name: "Annual Report",
    concept: "Your year as a well-set annual report: statement tables, hairline charts and footnotes, every figure tabular and every claim sourced.",
    changes:
      "Keeps O-02's grotesk precision, index numbering and plain statements. Changes: density goes up (tables, small multiples, footnotes), the grid stops showing, and the accent becomes a single green figure per screen instead of a square.",
    ground: "light",
    fonts: ["Geist", "Geist Mono"],
    palette: ["#FFFFFF", "#111418", "#0A6B4A"],
  },
  {
    id: "v03",
    name: "Wall Text",
    concept: "No frames at all: the sentence is the exhibit, set large in a serif on a gallery wall, with a red sale dot on the one fact that matters.",
    changes:
      "Keeps F-03's wall, serif statements and placard labels, and O-02's one-marker rule. Changes: the framed pieces go, the data becomes typographic, and the marker becomes a gallery's red dot.",
    ground: "light",
    fonts: ["Newsreader", "Public Sans"],
    palette: ["#F7F6F2", "#1A1918", "#D7301F"],
  },
  {
    id: "v04",
    name: "Horizon Line",
    concept: "One fact per screen and a lot of air: a single hairline of the year, one tick per trade day, runs across every screen like a horizon.",
    changes:
      "Keeps O-02's one fact per screen and F-03's blue. Changes: density drops to the minimum, there is one grotesk family, the story chrome recedes to a hairline and a page number, and the signature becomes a single timeline that recurs at the same height.",
    ground: "light",
    fonts: ["Schibsted Grotesk", "Schibsted Grotesk"],
    palette: ["#EFEFEC", "#161616", "#2443D6"],
  },
  {
    id: "v05",
    name: "After Hours",
    concept: "The same gallery after closing: a charcoal wall, pieces outlined in warm light, and one brass mark. The dark edge of the territory.",
    changes:
      "Keeps F-03's frames and placards and O-02's restraint and index. Changes, as the boundary test: a dark ground, a high-contrast Bodoni for numerals, and frames drawn as light outlines with no shadow.",
    ground: "dark",
    fonts: ["Bodoni Moda", "Instrument Sans"],
    palette: ["#1B1B19", "#EDE9E1", "#C9A45C"],
  },
];

export function r2VersionById(id: string): R2Version {
  const v = R2_VERSIONS.find((x) => x.id === id);
  if (!v) throw new Error(`Unknown round 2 version ${id}`);
  return v;
}
