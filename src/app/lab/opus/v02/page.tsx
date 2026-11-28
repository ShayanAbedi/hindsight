import type { Metadata } from "next";
import { getDemoSummary } from "@/lib/demo";
import { labContent } from "../_lab/content";
import { Gallery } from "../_lab/Gallery";
import { versionById } from "../versions";
import { display, text } from "./fonts";
import { Finale, Landing, Nov5, ShareCard, TradeCount, YearPicture } from "./screens";

const version = versionById("v02");

export const metadata: Metadata = { title: `${version.id} ${version.name} · Design lab` };

export default function Page() {
  const c = labContent(getDemoSummary("trader"));
  return (
    <Gallery
      version={version}
      className={`${display.variable} ${text.variable}`}
      screens={{
        landing: <Landing c={c} />,
        tradeCount: <TradeCount c={c} />,
        yearPicture: <YearPicture c={c} />,
        nov5: <Nov5 c={c} />,
        finale: <Finale c={c} />,
        card: <ShareCard c={c} />,
      }}
    />
  );
}
