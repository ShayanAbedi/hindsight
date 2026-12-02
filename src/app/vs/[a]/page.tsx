import type { Metadata } from "next";
import Link from "next/link";
import { cache, Suspense } from "react";
import { TraderCardView } from "@/components/looks/plate/TraderCard";
import { bestLine } from "@/components/looks/plate/card";
import { ChallengeConnect } from "@/components/vs/ChallengeConnect";
import { CopyLink } from "@/components/vs/CopyLink";
import { PasteLink } from "@/components/vs/PasteLink";
import { Gone, Kicker, VsShell } from "@/components/vs/Shell";
import { APP } from "@/lib/config";
import { ROUTES, SHARE_IMAGE_DIMENSIONS } from "@/lib/contracts";
import { getSession } from "@/lib/session";
import { isCardId } from "@/lib/share/server";
import { absoluteUrl, shareImageUrl } from "@/lib/share/urls";
import { cardLabel, compareCards } from "@/lib/share/versus";
import { getStore } from "@/lib/store";

type Props = { params: Promise<{ a: string }> };

const getCard = cache(async (id: string) => (isCardId(id) ? getStore().getShareCard(id) : null));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { a } = await params;
  const card = await getCard(a);
  if (!card?.card) return { title: { absolute: `Not found · ${APP.name}` }, robots: { index: false, follow: false } };

  const title = `Can you beat ${cardLabel(card)}? · ${APP.name}`;
  const description = "Unwrap your own 2026 and put your Trader Card next to theirs: six scores, one winner.";
  const og = SHARE_IMAGE_DIMENSIONS.og;
  const image = { url: absoluteUrl(shareImageUrl(card, "og")), width: og.width, height: og.height, alt: `${cardLabel(card)}'s 2026 Trader Card`, type: "image/png" };
  return {
    metadataBase: new URL(APP.url),
    // Absolute: the root layout's template would add the app name a second time.
    title: { absolute: title },
    description,
    robots: { index: false, follow: true },
    openGraph: { type: "website", siteName: APP.name, url: absoluteUrl(ROUTES.vs(card.id)), title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default function ChallengePage({ params }: Props) {
  return (
    <Suspense fallback={<VsShell>{null}</VsShell>}>
      <Challenge params={params} />
    </Suspense>
  );
}

async function Challenge({ params }: Props) {
  const { a } = await params;
  const card = await getCard(a);
  // A card from before the Trader Card existed has nothing to go head to head on.
  if (!card?.card || !compareCards(card, card)) return <Gone />;

  const session = await getSession();
  const own = session ? await getStore().getShareCardForSession(session.id) : null;
  const mine = own?.id === card.id;
  const label = cardLabel(card);

  return (
    <VsShell>
      <section className="pt-10">
        <Kicker>{mine ? "Your challenge link" : "You've been challenged"}</Kicker>
        <h1 className="mt-3.5 font-display text-[clamp(3.2rem,17vw,4.6rem)] leading-[0.92] tracking-[-0.015em] text-balance break-words">
          {mine ? (
            <>
              Who can <i>beat you?</i>
            </>
          ) : (
            <>
              Can you beat <i>{label}?</i>
            </>
          )}
        </h1>
        <p className="mt-5 bg-ink text-[1.06rem] leading-[1.42]">
          {mine
            ? "Send this page to a friend. When they unwrap their own 2026, you both see the two Trader Cards side by side: six scores, one winner."
            : "Unwrap your own 2026 and we put your Trader Card next to theirs: six scores, one winner."}
        </p>

        <div className="mt-7 flex flex-col gap-4">
          {mine ? (
            <CopyLink url={absoluteUrl(ROUTES.vs(card.id))} text="Can you beat my 2026?" label="Send the challenge" primary />
          ) : (
            <>
              <ChallengeConnect challenger={card.id} placement="challenge" opened />
              <p className="bg-ink text-[0.9rem] leading-[1.42] text-muted">Read-only. We never see your brokerage password. Delete everything any time.</p>
            </>
          )}
        </div>
      </section>

      <section className="pt-14">
        <Kicker>The card to beat</Kicker>
        <p className="mt-3 mb-3 flex items-baseline justify-between gap-3">
          <span className="font-display text-[1.7rem] leading-none">{card.name ? card.archetype.name : label}</span>
          {card.traderAge != null && <span className="shrink-0 font-mono text-[0.66rem] tracking-[0.09em] text-muted uppercase">Trader age {card.traderAge}</span>}
        </p>
        <TraderCardView card={card.card} year={2026} rank={card.rank} marked={[bestLine(card.card, card.rank)]} notes />
        <p className="mt-4 bg-ink text-[0.92rem] leading-[1.42] text-muted">
          Higher takes the line. Take more of the six than {label} and it&apos;s yours. The scores describe how someone traded, on fixed scales. They are not a grade,
          and nothing here is about money made or lost.
        </p>
      </section>

      {!mine && (
        <section className="pt-12">
          <PasteLink challenger={card.id} />
        </section>
      )}

      <footer className="mt-12 flex items-baseline justify-between border-t border-paper pt-3 font-mono text-[0.66rem] tracking-[0.09em] text-muted uppercase">
        <Link href={ROUTES.demo} className="underline decoration-line underline-offset-[5px] hover:decoration-paper">
          Watch a demo →
        </Link>
        <Link href={ROUTES.privacy} className="underline decoration-line underline-offset-[5px] hover:decoration-paper">
          Privacy
        </Link>
      </footer>
    </VsShell>
  );
}
