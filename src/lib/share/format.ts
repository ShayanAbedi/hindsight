import type { ArchetypeId } from "@/lib/contracts";
import { APP } from "@/lib/config";
import type { Accent } from "@/lib/theme";

/** One loud accent per card, picked by archetype so the same type always looks the same. */
const ARCHETYPE_ACCENT: Record<ArchetypeId, Accent> = {
  "theta-gang": "violet",
  "lotto-desk": "amber",
  "ipo-tourist": "amber",
  "knife-catcher": "red",
  "human-algo": "green",
  scalper: "green",
  "full-port": "red",
  "human-etf": "blue",
  "dca-bot": "green",
  "dividend-aristocrat": "amber",
  "dry-powder": "blue",
  "new-listing": "violet",
  "diamond-hands": "blue",
  "retail-flow": "green",
};

export function accentFor(id: ArchetypeId): Accent {
  return ARCHETYPE_ACCENT[id];
}

/** "$12,480" for US dollars; other currencies carry their code, "12,480 CAD". Whole units only. */
export function formatMoney(amount: number, currency: string): string {
  const rounded = Math.round(amount).toLocaleString("en-US");
  return currency === "USD" ? `$${rounded}` : `${rounded} ${currency}`;
}

export function formatCount(n: number): string {
  return n.toLocaleString("en-US");
}

/** The app's address as printed on a card: host only, no scheme. */
export function appAddress(url: string = APP.url): string {
  try {
    return new URL(url).host;
  } catch {
    return url.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  }
}
