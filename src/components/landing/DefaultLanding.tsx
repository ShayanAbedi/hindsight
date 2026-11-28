import { Suspense } from "react";
import { ConnectButton } from "@/components/connect/ConnectButton";
import { ConnectNotice } from "@/components/landing/ConnectNotice";
import { Footer } from "@/components/landing/Footer";
import { TickerTape } from "@/components/landing/TickerTape";
import { RecapPlayer } from "@/components/player/RecapPlayer";
import { Quiz } from "@/components/quiz/Quiz";
import { APP } from "@/lib/config";
import { getDemoSummary } from "@/lib/demo";

/** The Trading Floor landing page, and the fallback for a look without one of its own. */
export function DefaultLanding() {
  const demo = getDemoSummary("trader");
  return (
    <>
      <main className="flex flex-1 flex-col">
        <header className="mx-auto flex w-full max-w-md items-center justify-between px-5 pt-5">
          <span className="font-display text-sm font-black tracking-tight">{APP.name}</span>
          <span className="font-mono text-xs text-muted">2026</span>
        </header>

        <section id="connect" className="mx-auto flex w-full max-w-md flex-col gap-6 px-5 pb-10 pt-10">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-green">Your year in the market</p>
          <h1 className="font-display text-[3.5rem] font-black leading-[0.9] tracking-tight">
            Your 2026, as a story.
          </h1>
          <p className="text-lg leading-snug text-paper/80">
            Connect a brokerage and get a one-minute recap of how you actually traded: your busiest month, the ticker
            you couldn&apos;t quit, and what you did on <span className="font-mono text-paper">Nov 5</span>.
          </p>
          <Suspense fallback={null}>
            <ConnectNotice />
          </Suspense>
          <ConnectButton placement="hero" />
        </section>

        <TickerTape />

        <section className="mx-auto flex w-full max-w-md flex-col gap-5 px-5 py-12">
          <div>
            <h2 className="font-display text-3xl font-black leading-none tracking-tight">Watch a sample year</h2>
            <p className="mt-2 text-muted">Made-up data. Yours is built from your real trades.</p>
          </div>
          <div className="relative mx-auto aspect-[9/16] w-full max-w-[320px] overflow-hidden rounded-[28px] border border-line bg-panel">
            <RecapPlayer
              summary={demo}
              demo
              variant="embedded"
              loop={false}
              endScreen={
                <div className="flex flex-col gap-4 p-5">
                  <p className="font-display text-2xl font-black leading-tight">
                    That was a sample year. What did you do on Nov 5?
                  </p>
                  <ConnectButton placement="demo-end" label="See your own" note={false} />
                </div>
              }
            />
          </div>
        </section>

        <section className="mx-auto flex w-full max-w-md flex-col gap-5 px-5 pb-12">
          <div>
            <h2 className="font-display text-4xl font-black leading-[0.95] tracking-tight">How did you play 2026?</h2>
            <p className="mt-2 text-muted">Five moments. Answer from memory, then check against your trades.</p>
          </div>
          <Quiz />
        </section>

        <section className="mx-auto w-full max-w-md px-5 pb-12">
          <ul className="flex flex-col gap-3 text-paper/90">
            <li className="rounded-2xl bg-panel p-4">
              <strong className="font-display">Read-only.</strong> We can see holdings and 2026 transactions. We
              can&apos;t trade or move money.
            </li>
            <li className="rounded-2xl bg-panel p-4">
              <strong className="font-display">No passwords.</strong> You sign in with your brokerage through
              SnapTrade. We never see or store your brokerage password.
            </li>
            <li className="rounded-2xl bg-panel p-4">
              <strong className="font-display">Gone in 7 days.</strong> Your recap is kept for a week, and you can
              delete it sooner from the recap itself.
            </li>
          </ul>
        </section>
      </main>
      <Footer />
    </>
  );
}
