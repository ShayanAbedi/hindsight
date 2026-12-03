"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { COOKIES, QUIZ_MOMENTS, ROUTES, type QuizAnswers, type RecapResponse, type RecapSummary } from "@/lib/contracts";
import { track } from "@/lib/analytics/client";
import { APP } from "@/lib/config";
import { LoadingScreen } from "@/components/looks/plate/Loading";
import { MusicPicker } from "@/components/music";
import { Quiz } from "@/components/quiz/Quiz";
import { parseQuizAnswers } from "@/components/quiz/guess";
import { RecapPlayer } from "@/components/player/RecapPlayer";
import { SharePanel } from "@/components/share/SharePanel";
import { plural } from "@/components/slides/format";
import { withQuizAnswers } from "@/lib/stats/quiz";
import { parseRecapResponse, pollDelay } from "./response";
import { Copy, DeleteMyData, PrimaryLink, Screen, SecondaryButton, Title } from "./screens";

/** Network failures in a row before the page gives up and shows an error. */
const MAX_FAILURES = 3;
const FAILURE_RETRY_MS = 3000;

async function request(url: string, method: "GET" | "POST"): Promise<RecapResponse> {
  const res = await fetch(url, {
    method,
    cache: "no-store",
    credentials: "same-origin",
    headers: { accept: "application/json" },
  });
  const body: unknown = await res.json().catch(() => null);
  const parsed = parseRecapResponse(body, res.status);
  if (!parsed) throw new Error(`Unexpected response (${res.status})`);
  return parsed;
}

/** Set in this tab once the person has opened their recap, so a reload skips the loading walk-through. */
const OPENED_KEY = "pr_recap_opened";
const noSubscription = () => () => {};
const readOpened = () => {
  try {
    return window.sessionStorage.getItem(OPENED_KEY) === "1";
  } catch {
    return false;
  }
};
const writeOpened = (opened: boolean) => {
  try {
    if (opened) window.sessionStorage.setItem(OPENED_KEY, "1");
    else window.sessionStorage.removeItem(OPENED_KEY);
  } catch {
    // Storage blocked: the walk-through simply plays again on a reload.
  }
};

/** The quiz cookie as it stands, undecoded. A string, so the snapshot is stable between renders. */
const readQuizCookie = (): string | null => {
  try {
    const prefix = `${COOKIES.quiz}=`;
    const hit = document.cookie.split("; ").find((part) => part.startsWith(prefix));
    return hit ? hit.slice(prefix.length) : null;
  } catch {
    return null;
  }
};

/**
 * Polls `/api/recap` and renders each state. The loading screen stays up until
 * the whole recap is built, then the recap plays: nothing partial is shown and
 * there is no screen in between. When the build outlasts the loading steps the
 * screen offers the quiz; a quiz the person has started holds the recap until
 * they finish it or skip it.
 */
export function RecapClient() {
  const [response, setResponse] = useState<RecapResponse | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [deleted, setDeleted] = useState(false);
  const [rebuilding, setRebuilding] = useState(false);
  const [fetchCount, setFetchCount] = useState(0);
  const failures = useRef(0);
  // The loading steps are walked through once per tab; a reload goes straight back in.
  const openedBefore = useSyncExternalStore(noSubscription, readOpened, () => false);
  const [walked, setWalked] = useState(false);
  const stepsDone = walked || openedBefore;
  // The quiz as answered on this visit, once a question has been answered. `over` when finished or skipped.
  const [quizRun, setQuizRun] = useState<{ answers: QuizAnswers; over: boolean } | null>(null);
  const [quizSkipped, setQuizSkipped] = useState(false);
  const savedQuiz = useSyncExternalStore(noSubscription, readQuizCookie, () => null);
  const answers = useMemo(() => quizRun?.answers ?? parseQuizAnswers(savedQuiz), [quizRun, savedQuiz]);
  // Only a finished build plays. A holdings-first summary sent while building is ignored.
  const built: RecapSummary | null = response?.state === "ready" ? response.summary : null;
  // The build may have started before the answers existed, so receipts are stamped here from the latest ones.
  const summary = useMemo(() => (built ? withQuizAnswers(built, answers) : null), [built, answers]);
  const midQuiz = !!quizRun && !quizRun.over;
  const showing = !!summary && stepsDone && !midQuiz;
  // Offered once the server has said the build is still running after the steps; never to someone who has answered it before.
  const quizOpen =
    !quizSkipped && (!!quizRun || (stepsDone && response?.state === "building" && QUIZ_MOMENTS.some((id) => !answers?.[id])));
  useEffect(() => {
    if (showing) writeOpened(true);
  }, [showing]);
  const markDeleted = () => {
    writeOpened(false);
    setDeleted(true);
  };

  const apply = useCallback((res: RecapResponse) => {
    failures.current = 0;
    setFailure(null);
    setResponse(res);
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

  if (summary && showing) {
    return (
      <RecapPlayer
        key={summary.generatedAt}
        summary={summary}
        onFinish={() => {
          track("recap_finished", {
            mode: summary.mode,
            status: summary.status,
            archetype: summary.archetype.id,
            slides: summary.slides.length,
          });
        }}
        endScreen={<ReadyEnd summary={summary} rebuild={rebuild} rebuilding={rebuilding} onDeleted={markDeleted} />}
      />
    );
  }

  // Fetching, building, or built while the loading steps finish. The music choice sits here, so a pick is the tap that lets sound start.
  if (!response || response.state === "building" || response.state === "ready") {
    return (
      <LoadingScreen
        done={stepsDone}
        fetching={!response}
        music={<MusicPicker />}
        ready={!!summary}
        quizOver={!!quizRun?.over}
        quiz={
          quizOpen ? (
            <Quiz
              ready={!!summary}
              onAnswer={(next) => setQuizRun({ answers: next, over: false })}
              onFinish={(next) => setQuizRun({ answers: next, over: true })}
              onSkip={() => {
                setQuizSkipped(true);
                setQuizRun((run) => run && { ...run, over: true });
              }}
            />
          ) : undefined
        }
        onDone={() => setWalked(true)}
      />
    );
  }

  switch (response.state) {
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
          <Title>No brokerage accounts came through.</Title>
          <Copy>
            You approved the connection, but no brokerage account was shared with the app. Connect a brokerage account in SnapTrade, then come back here and rebuild.
          </Copy>
          <div className="mt-8 flex flex-col gap-3">
            <PrimaryLink href={APP.snaptradeDashboardUrl}>Connect a brokerage in SnapTrade</PrimaryLink>
            <SecondaryButton onClick={rebuild} disabled={rebuilding}>
              {rebuilding ? "Rebuilding…" : "Rebuild my recap"}
            </SecondaryButton>
          </div>
          <div className="mt-12">
            <DeleteMyData onDeleted={markDeleted} />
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
            <DeleteMyData onDeleted={markDeleted} />
          </div>
        </Screen>
      );
  }
}

function ReadyEnd({ summary, rebuild, rebuilding, onDeleted }: { summary: RecapSummary; rebuild: () => void; rebuilding: boolean; onDeleted: () => void }) {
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

      {summary.paperRecap && (
        <section className="border border-line p-4">
          <p className="font-mono text-xs tracking-[0.14em] text-muted uppercase">Paper recap</p>
          <p className="mt-2 text-base leading-snug">
            Only paper accounts came through, so this recap is built from paper trades. It isn&apos;t ranked. Connect a real-money account and rebuild, and the recap switches to that.
          </p>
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
                {paper} paper {plural(paper, "account")} left out. A recap with a real-money account counts only real money.
              </li>
            )}
            {noHistory > 0 && (
              <li>
                {noHistory} {plural(noHistory, "account")} had no trade history to pull, so {noHistory === 1 ? "its" : "their"} trades aren&apos;t in this recap.
              </li>
            )}
          </ul>
        </section>
      )}

      <DeleteMyData onDeleted={onDeleted} />
    </div>
  );
}
