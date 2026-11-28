"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ROUTES, type RecapResponse, type RecapSummary } from "@/lib/contracts";
import { track } from "@/lib/analytics/client";
import { APP } from "@/lib/config";
import { RecapPlayer } from "@/components/player/RecapPlayer";
import { SharePanel } from "@/components/share/SharePanel";
import { plural } from "@/components/slides/format";
import { parseRecapResponse, pollDelay } from "./response";
import { Copy, DeleteMyData, PrimaryLink, Pulling, Screen, SecondaryButton, Title } from "./screens";

/** Network failures in a row before the page gives up and shows an error. */
const MAX_FAILURES = 3;
const FAILURE_RETRY_MS = 3000;

async function request(url: string, method: "GET" | "POST"): Promise<RecapResponse> {
  const res = await fetch(url, { method, cache: "no-store", credentials: "same-origin", headers: { accept: "application/json" } });
  const body: unknown = await res.json().catch(() => null);
  const parsed = parseRecapResponse(body, res.status);
  if (!parsed) throw new Error(`Unexpected response (${res.status})`);
  return parsed;
}

interface Playing {
  summary: RecapSummary;
  /** The holdings-first partial shown while history is still syncing. */
  partial: boolean;
}

/** Polls `/api/recap` and renders each state; plays the recap once there is one. */
export function RecapClient() {
  const [response, setResponse] = useState<RecapResponse | null>(null);
  const [playing, setPlaying] = useState<Playing | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [deleted, setDeleted] = useState(false);
  const [rebuilding, setRebuilding] = useState(false);
  const [fetchCount, setFetchCount] = useState(0);
  const failures = useRef(0);

  const apply = useCallback((res: RecapResponse) => {
    failures.current = 0;
    setFailure(null);
    setResponse(res);
    setPlaying((prev) => {
      if (res.state === "ready") return prev?.partial ? prev : { summary: res.summary, partial: false };
      if (res.state === "building") return prev ?? (res.summary ? { summary: res.summary, partial: true } : null);
      return null;
    });
  }, []);

  // One fetch per `fetchCount`; transient network failures retry quietly.
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = async () => {
      try {
        const res = await request(ROUTES.api.recap, "GET");
        if (!cancelled) apply(res);
      } catch {
        if (cancelled) return;
        failures.current += 1;
        if (failures.current < MAX_FAILURES) timer = setTimeout(load, FAILURE_RETRY_MS);
        else setFailure("We couldn't reach the server.");
      }
    };
    void load();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [fetchCount, apply]);

  // Keep polling while the build is still running.
  useEffect(() => {
    if (!response) return;
    const delay = pollDelay(response);
    if (delay == null) return;
    const timer = setTimeout(() => setFetchCount((n) => n + 1), delay);
    return () => clearTimeout(timer);
  }, [response]);

  const retry = () => {
    failures.current = 0;
    setFailure(null);
    setFetchCount((n) => n + 1);
  };

  const rebuild = async () => {
    setRebuilding(true);
    try {
      const res = await request(ROUTES.api.recapRebuild, "POST");
      setPlaying(null);
      apply(res);
    } catch {
      setFailure("We couldn't start a rebuild.");
    } finally {
      setRebuilding(false);
    }
  };

  if (deleted) {
    return (
      <Screen eyebrow="Deleted">
        <Title>Done. It&apos;s all gone.</Title>
        <Copy>Your recap, your share card and the app&apos;s access to your brokerage data have been removed, and you&apos;re signed out.</Copy>
        <div className="mt-8">
          <PrimaryLink href={ROUTES.home}>Back to the start</PrimaryLink>
        </div>
      </Screen>
    );
  }

  if (failure) {
    return (
      <Screen eyebrow="Connection trouble">
        <Title>{failure}</Title>
        <Copy>Check your connection and try again. If you&apos;ve connected, your recap is kept for 7 days, so nothing is lost.</Copy>
        <div className="mt-8 flex flex-col gap-3">
          <SecondaryButton onClick={retry}>Try again</SecondaryButton>
          <Link href={ROUTES.home} className="text-center text-sm text-paper/60 underline underline-offset-4">
            Back to the start
          </Link>
        </div>
      </Screen>
    );
  }

  if (playing) {
    const fullReady = playing.partial && response?.state === "ready" ? response.summary : null;
    const { summary, partial } = playing;
    return (
      <>
        <RecapPlayer
          key={`${summary.generatedAt}-${partial ? "partial" : "full"}`}
          summary={summary}
          onFinish={() => {
            if (!partial) {
              track("recap_finished", { mode: summary.mode, status: summary.status, archetype: summary.archetype.id, slides: summary.slides.length });
            }
          }}
          endScreen={
            partial ? (
              <PartialEnd fullReady={!!fullReady} onWatchFull={() => fullReady && setPlaying({ summary: fullReady, partial: false })} />
            ) : (
              <ReadyEnd summary={summary} rebuild={rebuild} rebuilding={rebuilding} onDeleted={() => setDeleted(true)} />
            )
          }
        />
        {fullReady && (
          <div className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={() => setPlaying({ summary: fullReady, partial: false })}
              className="flex w-full max-w-sm items-center justify-between gap-3 bg-paper px-5 py-4 text-left text-ink shadow-2xl"
            >
              <span className="font-display text-base leading-tight font-extrabold">Your trades are in.</span>
              <span className="font-mono text-xs font-bold tracking-[0.12em] uppercase">Watch your full year →</span>
            </button>
          </div>
        )}
      </>
    );
  }

  if (!response) {
    return (
      <Screen>
        <p className="flex items-center gap-2 font-mono text-xs tracking-[0.14em] text-muted uppercase" role="status">
          <span className="recap-pulse inline-block size-2 bg-green" aria-hidden />
          Loading your recap
        </p>
      </Screen>
    );
  }

  switch (response.state) {
    case "building":
    case "ready":
      return <Pulling />;

    case "unauthenticated":
      return (
        <Screen eyebrow="Not connected">
          <Title>There&apos;s no recap here yet.</Title>
          <Copy>Either you haven&apos;t connected a brokerage, or your session ended (they last 7 days). Start again from the home page. It takes about a minute.</Copy>
          <div className="mt-8">
            <PrimaryLink href={ROUTES.home}>Go to the home page</PrimaryLink>
          </div>
        </Screen>
      );

    case "no-accounts":
      return (
        <Screen eyebrow="Nothing to recap yet">
          <Title>{response.paperOnly ? "Only paper accounts came through." : "No brokerage accounts came through."}</Title>
          <Copy>
            {response.paperOnly
              ? "Recaps only count real money, so paper and practice accounts are left out. "
              : "You approved the connection, but no brokerage account was shared with the app. "}
            Connect a real brokerage account in SnapTrade, then come back here and rebuild.
          </Copy>
          <div className="mt-8 flex flex-col gap-3">
            <PrimaryLink href={APP.snaptradeDashboardUrl}>Connect a brokerage in SnapTrade</PrimaryLink>
            <SecondaryButton onClick={rebuild} disabled={rebuilding}>
              {rebuilding ? "Rebuilding…" : "Rebuild my recap"}
            </SecondaryButton>
          </div>
          <div className="mt-12">
            <DeleteMyData onDeleted={() => setDeleted(true)} />
          </div>
        </Screen>
      );

    case "error":
      return (
        <Screen eyebrow="Something broke">
          <Title>We couldn&apos;t build your recap.</Title>
          <Copy>{response.message}</Copy>
          <div className="mt-8 flex flex-col gap-3">
            <SecondaryButton onClick={rebuild} disabled={rebuilding}>
              {rebuilding ? "Rebuilding…" : "Try building it again"}
            </SecondaryButton>
            <Link href={ROUTES.home} className="text-center text-sm text-paper/60 underline underline-offset-4">
              Back to the start
            </Link>
          </div>
          <div className="mt-12">
            <DeleteMyData onDeleted={() => setDeleted(true)} />
          </div>
        </Screen>
      );
  }
}

/** After the holdings-first partial: trades are still on their way. */
function PartialEnd({ fullReady, onWatchFull }: { fullReady: boolean; onWatchFull: () => void }) {
  return (
    <section className="flex flex-col gap-4 pt-6">
      <p className="flex items-center gap-2 font-mono text-xs tracking-[0.14em] text-muted uppercase">
        {!fullReady && <span className="recap-pulse inline-block size-2 bg-green" aria-hidden />}
        {fullReady ? "Ready" : "Still pulling your trades"}
      </p>
      <h2 className="font-display text-3xl leading-tight font-black tracking-tight text-balance">
        {fullReady ? "Your full year is in." : "That was the part we could build from your holdings."}
      </h2>
      <p className="text-base leading-snug text-paper/75">
        {fullReady
          ? "Trades, top tickers, the big days of 2026 and your archetype."
          : "Your brokerage is still sending this year's trades. This page checks on its own and will offer the full recap the moment it lands."}
      </p>
      {fullReady && (
        <button type="button" onClick={onWatchFull} className="mt-2 bg-green px-5 py-4 font-display text-lg font-extrabold text-ink hover:brightness-110">
          Watch your full year
        </button>
      )}
    </section>
  );
}

function ReadyEnd({
  summary,
  rebuild,
  rebuilding,
  onDeleted,
}: {
  summary: RecapSummary;
  rebuild: () => void;
  rebuilding: boolean;
  onDeleted: () => void;
}) {
  const { paperAccountsExcluded: paper, accountsWithoutHistory: noHistory } = summary.notices;
  return (
    <div className="flex flex-col gap-8">
      {summary.status === "history-pending" && (
        <section className="border border-amber/70 p-4">
          <p className="font-mono text-xs tracking-[0.14em] text-amber uppercase">History still syncing</p>
          <p className="mt-2 text-base leading-snug">
            Some of your history hadn&apos;t arrived from your brokerage when we built this, so parts of your year may be missing. Rebuild in a few minutes to pull it in.
          </p>
          <div className="mt-4">
            <SecondaryButton onClick={rebuild} disabled={rebuilding}>
              {rebuilding ? "Rebuilding…" : "Rebuild with full history"}
            </SecondaryButton>
          </div>
        </section>
      )}

      <SharePanel summary={summary} />

      <section className="border-t border-line pt-6">
        <h2 className="font-display text-xl leading-tight font-extrabold">Trade somewhere else too?</h2>
        <p className="mt-2 text-sm leading-snug text-paper/75">
          This recap only covers the accounts you connected. Add your other brokerage in SnapTrade for the full picture, then rebuild.
        </p>
        <div className="mt-4 flex flex-col gap-3">
          <a
            href={APP.snaptradeDashboardUrl}
            target="_blank"
            rel="noopener"
            className="block border border-paper/60 px-5 py-3.5 text-center font-display text-base font-extrabold hover:bg-paper hover:text-ink"
          >
            Add another brokerage
          </a>
          <SecondaryButton onClick={rebuild} disabled={rebuilding}>
            {rebuilding ? "Rebuilding…" : "Rebuild my recap"}
          </SecondaryButton>
        </div>
      </section>

      {(paper > 0 || noHistory > 0) && (
        <section className="border-t border-line pt-6">
          <h2 className="font-mono text-xs tracking-[0.14em] text-muted uppercase">Left out</h2>
          <ul className="mt-2 flex flex-col gap-2 text-sm leading-snug text-paper/75">
            {paper > 0 && (
              <li>
                {paper} paper {plural(paper, "account")} left out. Recaps only count real money.
              </li>
            )}
            {noHistory > 0 && (
              <li>
                {noHistory} {plural(noHistory, "account")} didn&apos;t share trade history, so {noHistory === 1 ? "its" : "their"} trades aren&apos;t in this recap.
              </li>
            )}
          </ul>
        </section>
      )}

      <DeleteMyData onDeleted={onDeleted} />
    </div>
  );
}
