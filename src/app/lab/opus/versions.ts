/**
 * The ten design versions in this lab, in order. Each one lives in its own
 * folder (`./v01` and so on) and is shown at `/lab/opus/<id>`.
 */
export interface LabVersion {
  id: string;
  name: string;
  concept: string;
  ground: "light" | "dark" | "colour";
  volume: "quiet" | "balanced" | "loud";
  fonts: [display: string, text: string];
  /** Ground, ink, then accents. */
  palette: string[];
  signature: string;
}

export const VERSIONS: LabVersion[] = [
  {
    id: "v01",
    name: "Till Receipt",
    concept: "Your year printed on a shop receipt: thermal paper, dotted leaders, a torn edge and a barcode drawn from your trades.",
    ground: "light",
    volume: "quiet",
    fonts: ["Rubik Mono One", "Courier Prime"],
    palette: ["#E3DED3", "#FBF9F4", "#24211E", "#B3261E"],
    signature: "A zigzag torn paper edge on every screen, and a barcode whose bars are your trade days.",
  },
  {
    id: "v02",
    name: "Swiss Index",
    concept: "A strict hairline grid where every screen states one fact, numbered like an index and marked by a single orange square.",
    ground: "light",
    volume: "quiet",
    fonts: ["Inter Tight", "IBM Plex Mono"],
    palette: ["#F3F3EF", "#111111", "#FF5A1F", "#D3D3CC"],
    signature: "The visible six-column hairline grid, with one orange square marking the fact that matters.",
  },
  {
    id: "v03",
    name: "Moonwatch",
    concept: "Night-sky calm: the year as twelve moons that wax with how much you traded each month.",
    ground: "dark",
    volume: "quiet",
    fonts: ["Fraunces", "DM Mono"],
    palette: ["#0B1322", "#ECE5D3", "#E8C66F", "#8E99B0"],
    signature: "A moon whose phase is the data: monthly moons, a full moon for the busiest month, a crescent for progress.",
  },
  {
    id: "v04",
    name: "Riso Overprint",
    concept: "A two-ink risograph zine: fluorescent pink printed under blue, slightly out of register, with halftone dots everywhere.",
    ground: "light",
    volume: "loud",
    fonts: ["Bricolage Grotesque", "Space Mono"],
    palette: ["#F4EFE4", "#1D3BD1", "#FF4FA3", "#8E3FBE"],
    signature: "Every hero shape printed twice, pink under blue and knocked out of register, over halftone dot fields.",
  },
  {
    id: "v05",
    name: "Tomato Press",
    concept: "Poster type at full volume: a tomato-red ground and numerals so big they run off the edge of the screen.",
    ground: "colour",
    volume: "loud",
    fonts: ["Anton", "Work Sans"],
    palette: ["#C7311C", "#FFF0D6", "#1B0E0A", "#FFC53A"],
    signature: "Giant condensed numerals cropped by the screen edge, with a rotated mustard stamp on each screen.",
  },
  {
    id: "v06",
    name: "High Score",
    concept: "Your year as an arcade run: pixel type, CRT scanlines, lives for progress and your archetype on the high-score table.",
    ground: "dark",
    volume: "loud",
    fonts: ["Press Start 2P", "VT323"],
    palette: ["#140B2E", "#41F0FF", "#FF4FD8", "#FFE45C"],
    signature: "Scanlines and pixel blocks: the progress bar is a row of lives, the calendar is a pixel map, the finale a high-score table.",
  },
  {
    id: "v07",
    name: "Blueprint Sheet",
    concept: "A technical drawing of your year: cobalt drafting paper, white linework and dimension callouts measuring every number.",
    ground: "colour",
    volume: "balanced",
    fonts: ["Chakra Petch", "Share Tech Mono"],
    palette: ["#163B9C", "#F2F6FF", "#9CC8FF", "#FF9F43"],
    signature: "Dimension lines with arrowheads and leader callouts that annotate each hero number, plus a title block in the corner.",
  },
  {
    id: "v08",
    name: "Late Edition",
    concept: "A broadsheet front page for your year: masthead, column rules and headlines that report what you did.",
    ground: "light",
    volume: "balanced",
    fonts: ["Playfair Display", "Libre Franklin"],
    palette: ["#EFEADF", "#151311", "#A8161C", "#C9C1B0"],
    signature: "A newspaper masthead and dateline on every screen, with hairline column rules and a red edition flag.",
  },
  {
    id: "v09",
    name: "Contour Field",
    concept: "Your year as terrain: contour lines drawn from monthly trade counts, with the busiest month as the summit.",
    ground: "dark",
    volume: "balanced",
    fonts: ["Syne", "Azeret Mono"],
    palette: ["#0F2A22", "#EFE6CC", "#FF7F3F", "#8FC28A"],
    signature: "Topographic contour rings whose spacing comes from the trade data, with a summit marker on the peak.",
  },
  {
    id: "v10",
    name: "Velvet Deco",
    concept: "A members'-club statement in burgundy and gold: Art Deco sunbursts, stepped frames and engraved numerals.",
    ground: "dark",
    volume: "loud",
    fonts: ["DM Serif Display", "Jost"],
    palette: ["#2B0B17", "#F6DDD3", "#E4C06E", "#C65B6F"],
    signature: "A gold Art Deco sunburst fan rising behind each hero element, inside stepped double-line frames.",
  },
];

export function versionById(id: string): LabVersion {
  const v = VERSIONS.find((x) => x.id === id);
  if (!v) throw new Error(`Unknown lab version ${id}`);
  return v;
}
