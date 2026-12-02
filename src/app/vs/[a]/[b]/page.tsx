import type { Metadata } from "next";
import Link from "next/link";
import { cache, Suspense } from "react";
import { ChallengeConnect } from "@/components/vs/ChallengeConnect";
import { CopyLink } from "@/components/vs/CopyLink";
import { Duel } from "@/components/vs/Duel";
import { Gone, Kicker, VsShell } from "@/components/vs/Shell";
import { APP } from "@/lib/config";
import { ROUTES, SHARE_IMAGE_DIMENSIONS, type ShareCard } from "@/lib/contracts";
import { getSession } from "@/lib/session";
import { isCardId } from "@/lib/share/server";
import { absoluteUrl, vsImageUrl } from "@/lib/share/urls";
import { cardLabel, compareCards, tallyText, verdict, type Versus } from "@/lib/share/versus";
import { getStore } from "@/lib/store";

type Props = { params: Promise<{ a: string; b: string }> };

const getPair = cache(async (a: string, b: string): Promise<[ShareCard, ShareCard] | null> => {
  if (!isCardId(a) || !isCardId(b) || a === b) return null;
  const store = getStore();
  const [cardA, cardB] = await Promise.all([store.getShareCard(a), store.getShareCard(b)]);
  return cardA && cardB && compareCards(cardA, cardB) ? [cardA, cardB] : null;
});

/** Two cards may carry the same label (two unnamed Knife Catchers): then they are told apart by who challenged whom. */
function labels(a: ShareCard, b: ShareCard): [string, string] {
  const [la, lb] = [cardLabel(a), cardLabel(b)];
  return la === lb ? ["The challenger", "The challenged"] : [la, lb];
}

/** "Sam takes it, 4–2." */
function verdictLine(vs: Versus, a: ShareCard, b: ShareCard): string {
  if (vs.winner === "draw" || cardLabel(a) !== cardLabel(b)) return verdict(vs, a, b);
  return `${labels(a, b)[vs.winner === "a" ? 0 : 1]} takes it, ${tallyText(vs)}.`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { a, b } = await params;
  const pair = await getPair(a, b);
  if (!pair) return { title: { absolute: `Not found · ${APP.name}` }, robots: { index: false, follow: false } };

  const [cardA, cardB] = pair;
  const vs = compareCards(cardA, cardB)!;
  const title = `${cardLabel(cardA)} vs ${cardLabel(cardB)}: ${tallyText(vs)} · ${APP.name}`;
  const description = `${verdictLine(vs, cardA, cardB)} Two 2026 Trader Cards, six scores, head to head.`;
  const og = SHARE_IMAGE_DIMENSIONS.og;
  const image = { url: absoluteUrl(vsImageUrl(cardA, cardB)), width: og.width, height: og.height, alt: description, type: "image/png" };
  return {
    metadataBase: new URL(APP.url),
    // Absolute: the root layout's template would add the app name a second time.
    title: { absolute: title },
    description,
    robots: { index: false, follow: true },
    openGraph: { type: "website", siteName: APP.name, url: absoluteUrl(ROUTES.vsResult(cardA.id, cardB.id)), title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default function HeadToHeadPage({ params }: Props) {
  return (
    <Suspense fallback={<VsShell>{null}</VsShell>}>
      <HeadToHead params={params} />
    </Suspense>
  );
}

function Side({ card, label, role, align }: { card: ShareCard; label: string; role: string | null; align: "left" | "right" }) {
  return (
    <div className={`min-w-0 ${align === "right" ? "text-right" : ""}`}>
      <p className="font-display text-[1.55rem] leading-[1.02] text-balance break-words">{label}</p>
      <p className="mt-1.5 font-mono text-[0.62rem] leading-[1.35] tracking-[0.09em] text-muted uppercase">
        {role ?? (card.name ? card.archetype.name : "Trader Card")}
        {card.traderAge != null && (
          <>
            <br />
            Trader age {card.traderAge}
          </>
        )}
      </p>
    </div>
  );
}

async function HeadToHead({ params }: Props) {
  const { a, b } = await params;
  const pair = await getPair(a, b);
  if (!pair) return <Gone what="This head to head is gone." />;

  const [cardA, cardB] = pair;
  const vs = compareCards(cardA, cardB)!;
  const [aLabel, bLabel] = labels(cardA, cardB);

  const session = await getSession();
  const own = session ? await getStore().getShareCardForSession(session.id) : null;
  const taking = own?.id === cardA.id || own?.id === cardB.id;
  const url = absoluteUrl(ROUTES.vsResult(cardA.id, cardB.id));
  // A visitor who is neither takes on whoever came out ahead.
  const toBeat = vs.winner === "b" ? cardB : cardA;

  return (
    <VsShell>
      <section className="pt-10">
        <Kicker>The result</Kicker>
        <h1 className="mt-2 font-display text-[clamp(6.5rem,38vw,9.5rem)] leading-[0.86] tracking-[-0.02em] tabular-nums">{tallyText(vs)}</h1>
        <p className="mt-3 bg-ink font-display text-[2rem] leading-[1.02] text-balance break-words italic">{verdictLine(vs, cardA, cardB)}</p>
      </section>

      <section className="pt-10">
        <div className="grid grid-cols-2 gap-x-5 pb-4">
          <Side card={cardA} label={cardLabel(cardA)} role={aLabel === cardLabel(cardA) ? null : aLabel} align="left" />
          <Side card={cardB} label={cardLabel(cardB)} role={bLabel === cardLabel(cardB) ? null : bLabel} align="right" />
        </div>
        <Duel vs={vs} aLabel={aLabel} bLabel={bLabel} />
        <p className="mt-4 bg-ink text-[0.92rem] leading-[1.42] text-muted">
          Higher takes the line. The six scores describe how each of you traded in 2026, on fixed scales: more Activity is more trading, not better trading. They are
          not a grade, and nothing here is about money made or lost.
        </p>
      </section>

      <section className="flex flex-col gap-3 pt-10">
        {taking ? (
          <>
            <CopyLink url={url} text={`${verdictLine(vs, cardA, cardB)} Our 2026, head to head.`} label="Share the result" primary />
            <Link href={ROUTES.vs(own!.id)} className="self-start font-mono text-[0.72rem] tracking-[0.09em] uppercase underline decoration-line underline-offset-[5px] hover:decoration-paper">
              Challenge someone else →
            </Link>
          </>
        ) : (
          <>
            <Kicker>Your turn</Kicker>
            <p className="bg-ink font-display text-[1.9rem] leading-[1.04] text-balance">
              Can you beat <i>{cardLabel(toBeat)}?</i>
            </p>
            <ChallengeConnect challenger={toBeat.id} placement="head-to-head" />
            <p className="bg-ink text-[0.9rem] leading-[1.42] text-muted">Read-only. We never see your brokerage password. Delete everything any time.</p>
            <CopyLink url={url} text={`${verdictLine(vs, cardA, cardB)} Two 2026 Trader Cards, head to head.`} label="Copy this link" />
          </>
        )}
      </section>

      <footer className="mt-10 flex items-baseline justify-between border-t border-paper pt-3 font-mono text-[0.66rem] tracking-[0.09em] text-muted uppercase">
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
