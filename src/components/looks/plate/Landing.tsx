import { Suspense, type ReactNode } from "react";
import { ConnectButton } from "@/components/connect/ConnectButton";
import { ConnectNotice } from "@/components/landing/ConnectNotice";
import { Footer } from "@/components/landing/Footer";
import { PieceSvg } from "@/components/piece/PieceSvg";
import { RecapPlayer } from "@/components/player/RecapPlayer";
import { Quiz } from "@/components/quiz/Quiz";
import { APP } from "@/lib/config";
import { getDemoSummary } from "@/lib/demo";
import { buildPiece } from "@/lib/piece";
import type { PiecePalette } from "@/lib/piece/svg";

/** Same values as the player's palette; kept here so this server component does not import a client module's constants. */
const PIECE: PiecePalette = { ink: "#161616", soft: "#a3a097", accent: "#1f3bdb", rule: "#cfccc3" };

function Entry({ n, children }: { n: string; children: ReactNode }) {
  return (
    <p className="font-mono text-[0.68rem] leading-tight tracking-[0.09em] text-muted uppercase">
      No. {n} · {children}
    </p>
  );
}

/** The empty plate: a six by six grid with nothing on it yet but the one blue square. */
function EmptyPlate() {
  return (
    <svg viewBox="0 0 6 6" className="block h-full w-full" aria-hidden>
      {[1, 2, 3, 4, 5].map((i) => (
        <g key={i} stroke="#cfccc3" strokeWidth={0.0175}>
          <line x1={i} y1={0} x2={i} y2={6} />
          <line x1={0} y1={i} x2={6} y2={i} />
        </g>
      ))}
      <rect x={3.3} y={2.3} width={0.4} height={0.4} fill="#1f3bdb" />
    </svg>
  );
}

function Plate({ children, caption }: { children: ReactNode; caption: ReactNode }) {
  return (
    <figure className="min-w-0 flex-1">
      <div className="aspect-square border border-paper bg-panel p-[6%]">{children}</div>
      <figcaption className="mt-2">{caption}</figcaption>
    </figure>
  );
}

/** The Plate Index landing page: the empty plate, the sample recap, the quiz, and the connect button. */
export function PlateLanding() {
  const demo = getDemoSummary("trader");
  const piece = buildPiece(demo);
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

            <div className="mt-9 flex gap-5">
              <Plate
                caption={
                  <>
                    <span className="block font-mono text-[0.62rem] tracking-[0.09em] text-muted uppercase">Pl. 01 · empty</span>
                    <span className="mt-1 block font-display text-[1.45rem] leading-[1.02] italic">Untitled (your year)</span>
                  </>
                }
              >
                <EmptyPlate />
              </Plate>
              <Plate
                caption={
                  <>
                    <span className="block font-mono text-[0.62rem] tracking-[0.09em] text-muted uppercase">Sample · complete</span>
                    <span className="mt-1 block font-display text-[1.45rem] leading-[1.02]">{demo.archetype.name}</span>
                  </>
                }
              >
                <PieceSvg piece={piece} palette={PIECE} className="block h-full w-full" title={`A sample piece: ${demo.archetype.name}`} />
              </Plate>
            </div>
            <p className="mt-4 bg-ink text-[0.92rem] leading-[1.42] text-muted">
              Every recap fills one plate, a tile per slide, each drawn from your own numbers. No two come out alike.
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
