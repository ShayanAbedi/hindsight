import type { Metadata } from "next";
import { getDemoSummary } from "@/lib/demo";
import { VersionPage } from "../lab-frame";
import { buildContent } from "./content";
import { Finale, Landing, Nov5, ShareCard, TradeCount, YearPicture } from "./screens";

export const metadata: Metadata = { title: "r2 v04 · UI lab" };

export default function Page() {
  const c = buildContent(getDemoSummary("trader"));
  const holder = buildContent(getDemoSummary("holder"));
  return (
    <VersionPage
      id="v04"
      screens={{
        landing: <Landing c={c} />,
        tradeCount: <TradeCount c={c} />,
        yearPicture: <YearPicture c={c} />,
        nov5: <Nov5 c={c} />,
        finale: <Finale c={c} />,
        finaleHolder: <Finale c={holder} />,
        shareCard: <ShareCard c={c} />,
      }}
    />
  );
}
