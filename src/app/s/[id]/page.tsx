import type { Metadata } from "next";
import Link from "next/link";
import { cache, Suspense } from "react";
import { ROUTES, SHARE_IMAGE_DIMENSIONS } from "@/lib/contracts";
import { APP } from "@/lib/config";
import { getStore } from "@/lib/store";
import { isCardId } from "@/lib/share/server";
import { absoluteUrl, shareImageUrl } from "@/lib/share/urls";

type Props = { params: Promise<{ id: string }> };

const MAKE_YOURS_HREF = `${ROUTES.home}?ref=share`;

const getCard = cache(async (id: string) => (isCardId(id) ? getStore().getShareCard(id) : null));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const card = await getCard(id);
  if (!card) {
    return { title: { absolute: `Not found · ${APP.name}` }, robots: { index: false, follow: false } };
  }

  const title = `${card.archetype.name} · my 2026 on ${APP.name}`;
  const description = card.roast;
  const og = SHARE_IMAGE_DIMENSIONS.og;
  const image = {
    url: absoluteUrl(shareImageUrl(card, "og")),
    width: og.width,
    height: og.height,
    alt: `${card.archetype.name}: ${card.roast}`,
    type: "image/png",
  };
  return {
    metadataBase: new URL(APP.url),
    // Absolute: the root layout's template would add the app name a second time.
    title: { absolute: title },
    description,
    // A person's card is for the people they send it to, not for search results.
    robots: { index: false, follow: true },
    openGraph: {
      type: "website",
      siteName: APP.name,
      url: absoluteUrl(ROUTES.share(card.id)),
      title,
      description,
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default function SharePage({ params }: Props) {
  return (
    <main className="flex min-h-svh flex-1 flex-col items-center justify-center gap-5 px-4 py-6">
      <Suspense fallback={<div className="aspect-[9/16] h-[calc(100svh-11rem)] max-w-full bg-panel" />}>
        <SharedCard params={params} />
      </Suspense>
    </main>
  );
}

const LINK = "font-mono text-[0.72rem] tracking-[0.09em] uppercase underline decoration-line underline-offset-[5px] hover:decoration-paper";

async function SharedCard({ params }: Props) {
  const { id } = await params;
  const card = await getCard(id);
  if (!card) {
    return (
      <div className="flex max-w-sm flex-col items-center gap-3 text-center">
        <p className="font-mono text-sm uppercase tracking-widest text-muted">Not found</p>
        <h1 className="font-display text-3xl font-black">This card isn&apos;t here anymore.</h1>
        <p className="text-muted">It may have been deleted by the person who made it.</p>
        <Link href={MAKE_YOURS_HREF} className={`mt-3 ${LINK}`}>
          Make yours →
        </Link>
      </div>
    );
  }

  const alt = `${card.archetype.name}: ${card.roast}`;
  return (
    <>
      {card.name && (
        <p className="font-mono text-[0.72rem] tracking-[0.09em] text-muted uppercase">
          {card.name} · 2026
        </p>
      )}
      <picture>
        {/* Wide screens get the square, phones the story. Both are the same card. */}
        <source media="(min-aspect-ratio: 1/1)" srcSet={shareImageUrl(card, "square")} />
        <img src={shareImageUrl(card, "story")} alt={alt} className="h-auto max-h-[calc(100svh-11rem)] w-auto max-w-full border border-line" />
      </picture>
      <div className="flex w-full max-w-sm flex-col items-center gap-4">
        <Link
          href={MAKE_YOURS_HREF}
          className="flex min-h-14 w-full items-center justify-center rounded-full bg-green px-8 font-display text-lg font-black text-ink transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper"
        >
          Make yours
        </Link>
        {card.card && (
          <Link href={ROUTES.vs(card.id)} className={LINK}>
            Can you beat this card? →
          </Link>
        )}
      </div>
    </>
  );
}
