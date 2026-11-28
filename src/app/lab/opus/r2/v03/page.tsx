import type { Metadata } from "next";
import { getDemoSummary } from "@/lib/demo";
import { Gallery } from "../_lab/Gallery";
import { r2VersionById } from "../versions";
import { finaleContent, labContent } from "./content";
import { display, text } from "./fonts";
import { Finale, Landing, Nov5, ShareCard, TradeCount, YearPicture } from "./screens";

const version = r2VersionById("v03");

export const metadata: Metadata = { title: `r2 ${version.id} ${version.name} · Design lab` };

export default function Page() {
  const c = labContent(getDemoSummary("trader"));
  const holder = finaleContent(getDemoSummary("holder"));
  return (
    <Gallery
      version={version}
      className={`${display.variable} ${text.variable}`}
      screens={{
        landing: <Landing c={c} />,
        tradeCount: <TradeCount c={c} />,
        yearPicture: <YearPicture c={c} />,
        nov5: <Nov5 c={c} />,
        finale: <Finale c={c} f={c.finale} />,
        card: <ShareCard c={c} />,
        holderFinale: <Finale c={c} f={holder} />,
      }}
    />
  );
}
