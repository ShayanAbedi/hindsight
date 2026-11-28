/** The ten candidate identities. Each lives in its own folder and shares nothing with the others. */
export interface LabVersion {
  id: string;
  name: string;
  concept: string;
  ground: "light" | "dark" | "colour";
  volume: "quiet" | "medium" | "loud";
  type: string;
}

export const VERSIONS: LabVersion[] = [
  {
    id: "v01",
    name: "Morning Edition",
    concept: "Your year set as the front page of a financial broadsheet: masthead, kickers, column rules and a corrections box.",
    ground: "light",
    volume: "medium",
    type: "Bodoni Moda + Newsreader",
  },
  {
    id: "v02",
    name: "Departure Board",
    concept: "Every headline clacks onto a split-flap board, ivory tiles on bottle green, as if your trades were departures.",
    ground: "dark",
    volume: "medium",
    type: "Barlow Condensed + B612 Mono",
  },
  {
    id: "v03",
    name: "Gallery Placard",
    concept: "Each number hangs as a framed piece on a white wall with a museum placard beneath it.",
    ground: "light",
    volume: "quiet",
    type: "Instrument Serif + Hanken Grotesk",
  },
  {
    id: "v04",
    name: "Year Orbit",
    concept: "The year is one thin ring in a night sky, and every screen marks its facts as points on that orbit.",
    ground: "dark",
    volume: "quiet",
    type: "Cormorant Garamond + DM Mono",
  },
  {
    id: "v05",
    name: "Hazard Label",
    concept: "Your trading habits written up as safety signage: signal words, pictograms and hazard tape.",
    ground: "colour",
    volume: "loud",
    type: "Big Shoulders Stencil + Chivo",
  },
  {
    id: "v06",
    name: "Riso Poster",
    concept: "A two-ink gig poster, pink over blue and slightly off register, with halftone dots and a starburst sticker.",
    ground: "light",
    volume: "loud",
    type: "Bowlby One + Rubik",
  },
  {
    id: "v07",
    name: "Block Trade",
    concept: "Flat colour blocks sized by your own numbers, so the layout of every screen is the chart.",
    ground: "colour",
    volume: "medium",
    type: "Unbounded + Onest",
  },
  {
    id: "v08",
    name: "Field Guide",
    concept: "A naturalist's notebook that treats your archetype as a species, with plates, specimen tags and field notes.",
    ground: "light",
    volume: "medium",
    type: "Fraunces + Courier Prime",
  },
  {
    id: "v09",
    name: "Working Drawing",
    concept: "The year drafted as a blueprint: white linework, dimension arrows on every number and a title block.",
    ground: "dark",
    volume: "medium",
    type: "Saira Condensed + Space Mono",
  },
  {
    id: "v10",
    name: "Foil Card",
    concept: "Every screen is a collectible card with a holographic foil edge, and the finale is the rare pull.",
    ground: "dark",
    volume: "medium",
    type: "Bricolage Grotesque + Martian Mono",
  },
];

export function versionById(id: string): LabVersion {
  const found = VERSIONS.find((v) => v.id === id);
  if (!found) throw new Error(`Unknown lab version "${id}"`);
  return found;
}
