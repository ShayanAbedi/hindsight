import { Suspense, type ReactNode } from "react";
import { ConnectButton } from "@/components/connect/ConnectButton";
import { ConnectNotice } from "@/components/landing/ConnectNotice";
import { Footer } from "@/components/landing/Footer";
import { RecapPlayer } from "@/components/player/RecapPlayer";
import { Quiz } from "@/components/quiz/Quiz";
import { APP } from "@/lib/config";
import { STORY_TRADER } from "@/lib/contracts/fixtures";
import { getDemoSummary } from "@/lib/demo";
import { bestLine } from "./card";
import { TraderCardView } from "./TraderCard";

function Entry({ n, children }: { n: string; children: ReactNode }) {
  return (
    <p className="font-mono text-[0.68rem] leading-tight tracking-[0.09em] text-muted uppercase">
      No. {n} · {children}
    </p>
  );
}

function Caption({ label, children }: { label: string; children: ReactNode }) {
  return (
    <p className="mb-2 flex items-baseline justify-between gap-3">
      <span className="font-mono text-[0.62rem] tracking-[0.09em] text-muted uppercase">{label}</span>
      <span className="font-display text-[1.3rem] leading-none">{children}</span>
    </p>
  );
}

/** The Plate Index landing page: a blank Trader Card and a finished sample, the sample recap, the quiz, and the connect button. */
export function PlateLanding() {
  const demo = getDemoSummary("trader");
  // The finished sample card. Until the demo person carries a card of their own, the story fixture stands in.
  const sample = demo.card ? demo : STORY_TRADER;
  return (
    <>
      <main className="plate-landing relative mx-auto w-full max-w-md flex-1 px-6 pb-14">
        {/* The six-column hairline grid, behind everything. */}
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-6 left-6 flex justify-between">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i} className="w-px bg-paper/[0.065]" />
          ))}
        </div>

        <div className="relative">
          <header className="flex items-baseline justify-between border-b border-paper pt-6 pb-2.5">
            <span className="text-[0.95rem] font-semibold tracking-[-0.01em]">{APP.name}</span>
            <span className="font-mono text-[0.68rem] tracking-[0.09em] text-muted">2026</span>
          </header>

          <section id="connect" className="pt-12">
            <Entry n="00">Your year in the market</Entry>
            <h1 className="mt-3.5 font-display text-[clamp(3.7rem,21vw,5.2rem)] leading-[0.92] tracking-[-0.015em]">
              Your 2026, <i>as a story.</i>
            </h1>
            <p className="mt-5 max-w-[21rem] bg-ink text-[1.06rem] leading-[1.42]">
              Connect a brokerage and get a one-minute recap of how you actually traded: your busiest month, the ticker you couldn&apos;t
              quit, and what you did on <span className="font-mono text-[0.95em]">Nov 5</span>.
            </p>

            <div className="mt-9 flex flex-col gap-6">
              <div>
                <Caption label="Yours · blank">
                  <i>Six lines to fill</i>
                </Caption>
                <TraderCardView card={null} year={2026} compact />
              </div>
              <div>
                <Caption label="Sample · complete">{sample.archetype.name}</Caption>
                {sample.card && <TraderCardView card={sample.card} year={sample.year} marked={[bestLine(sample.card)]} compact />}
              </div>
            </div>
            <p className="mt-4 bg-ink text-[0.92rem] leading-[1.42] text-muted">
              Every recap fills one Trader Card: six scores, one filled in by each part of your year. The scales are fixed, so you can hold
              your card against a friend&apos;s line by line.
            </p>

            <div className="mt-8 flex flex-col gap-5">
              <Suspense fallback={null}>
                <ConnectNotice />
              </Suspense>
              <ConnectButton placement="hero" />
            </div>
          </section>

          <section className="pt-16">
            <Entry n="01">Sample</Entry>
            <h2 className="mt-3 font-display text-[2.7rem] leading-[0.98] tracking-[-0.01em]">
              Watch a <i>sample year.</i>
            </h2>
            <p className="mt-2.5 bg-ink text-muted">Made-up data. Yours is built from your real trades.</p>
            <div className="plate-demo mx-auto mt-6 w-full max-w-[320px] border border-paper bg-panel">
              <RecapPlayer
                summary={demo}
                demo
                variant="embedded"
                loop={false}
                endScreen={
                  <div className="flex flex-col gap-4 p-5">
                    <p className="font-display text-[1.7rem] leading-[1.05]">That was a sample year. What did you do on Nov 5?</p>
                    <ConnectButton placement="demo-end" label="See your own" note={false} />
                  </div>
                }
              />
            </div>
          </section>

          <section className="pt-16">
            <Entry n="02">Quiz</Entry>
            <h2 className="mt-3 font-display text-[2.7rem] leading-[0.98] tracking-[-0.01em]">
              How did you <i>play 2026?</i>
            </h2>
            <p className="mt-2.5 bg-ink text-muted">Five moments. Answer from memory, then check against your trades.</p>
            <div className="mt-6">
              <Quiz />
            </div>
          </section>

          <section className="pt-16">
            <Entry n="03">What we can see</Entry>
            <dl className="mt-4 border-b border-line bg-ink">
              {[
                ["Read-only", "We can see holdings and 2026 transactions. We can't trade or move money."],
                ["No passwords", "You sign in with your brokerage through SnapTrade. We never see or store your brokerage password."],
                ["Gone in 7 days", "Your recap is kept for a week, and you can delete it sooner from the recap itself."],
              ].map(([term, text], i) => (
                <div key={term} className={`grid grid-cols-[6.4rem_1fr] gap-3 border-t py-3.5 ${i === 0 ? "border-paper" : "border-line"}`}>
                  <dt className="pt-0.5 font-mono text-[0.68rem] leading-tight tracking-[0.09em] text-muted uppercase">{term}</dt>
                  <dd className="text-[0.98rem] leading-[1.4]">{text}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-8">
              <ConnectButton placement="footer" />
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
