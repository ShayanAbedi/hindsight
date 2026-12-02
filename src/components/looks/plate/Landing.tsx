import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ConnectButton } from "@/components/connect/ConnectButton";
import { ConnectNotice } from "@/components/landing/ConnectNotice";
import { Logo } from "@/components/brand/Logo";
import { Footer } from "@/components/landing/Footer";
import { APP } from "@/lib/config";
import { ROUTES } from "@/lib/contracts";
import { getDemoSummary } from "@/lib/demo";
import { VersusPlate, YearPlate } from "./LandingFigures";

/** The light-page "Powered by SnapTrade" badge, served by SnapTrade. */
const SNAPTRADE_BADGE_URL = "https://snaptrade.com/brand/powered-by-snaptrade.svg";

/** A section below the first screen: the heading on the left and the thing itself on the right on a wide window, stacked on a phone. */
function Section({ title, lede, children }: { title: ReactNode; lede?: ReactNode; children?: ReactNode }) {
  return (
    <section className="pt-16 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-x-20 lg:border-t lg:border-line lg:pt-12 lg:mt-20">
      <div>
        <h2 className="font-display text-[2.7rem] leading-[0.98] tracking-[-0.01em] text-balance lg:text-[3.6rem]">{title}</h2>
        {lede && <p className="mt-2.5 max-w-[26rem] bg-ink text-muted">{lede}</p>}
      </div>
      {children && <div className="mt-6 lg:mt-0">{children}</div>}
    </section>
  );
}

/**
 * The Plate Index landing page. The first screen is the headline, one
 * sentence, the connect button and a link to the sample recap on `/demo`,
 * with a sample year as a calendar beside it on a wide window. Below it sit
 * the head-to-head teaser, beside a sample head to head, and what the app can
 * see.
 */
export function PlateLanding() {
  const trader = getDemoSummary("trader");
  const holder = getDemoSummary("holder");
  return (
    <>
      <main className="plate-landing relative mx-auto w-full max-w-md flex-1 px-6 pb-14 lg:max-w-5xl lg:pb-24">
        {/* The six-column hairline grid, behind everything. */}
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-6 left-6 flex justify-between">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i} className="w-px bg-paper/[0.065]" />
          ))}
        </div>

        <div className="relative">
          <header className="flex items-center justify-between gap-4 border-b border-paper pt-5 pb-3">
            <Logo className="text-[1.6rem] lg:text-[1.85rem]" />
            {/* SnapTrade's own badge, embedded from its brand page as that page asks (snaptrade.com/brand): nothing is copied into this repo. */}
            <a href={APP.snaptradeLinkUrl} className="shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element -- a small remote SVG; the image optimiser adds nothing */}
              <img src={SNAPTRADE_BADGE_URL} alt="Powered by SnapTrade" width={223} height={44} className="h-9 w-auto lg:h-11" />
            </a>
          </header>

          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-x-16">
            {/* The first screen: headline, one sentence, the button. */}
            <section id="connect" className="pt-10 lg:pt-20">
              <h1 className="font-display text-[clamp(3.4rem,19vw,5rem)] leading-[0.92] tracking-[-0.015em] lg:text-[7.4rem]">
                Your year <i>in the market.</i>
              </h1>
              <p className="mt-5 max-w-[26rem] bg-ink text-[1.06rem] leading-[1.42] lg:text-[1.2rem]">
                Connect a brokerage and we replay your 2026 as a story: your trades, your nerve on the five worst days, the ticker you kept
                going back to. Then you get a Trader Card to share.
              </p>

              <div className="mt-7 flex max-w-[26rem] flex-col gap-4">
                <Suspense fallback={null}>
                  <ConnectNotice />
                </Suspense>
                <ConnectButton placement="hero" note={false} />
                <Link
                  href={ROUTES.demo}
                  className="self-start font-mono text-[0.72rem] tracking-[0.09em] uppercase underline decoration-line underline-offset-[5px] hover:decoration-paper"
                >
                  Watch a demo →
                </Link>
                <p className="bg-ink text-[0.9rem] leading-[1.42] text-muted">
                  Read-only. We never see your brokerage password. Delete everything any time.
                </p>
              </div>
            </section>

            {/* Beside the headline on a wide window only: a phone's first screen stays the headline and the button. */}
            <div className="hidden lg:block lg:pt-24">
              <YearPlate summary={trader} />
            </div>
          </div>

          <Section
            title={
              <>
                Put your card <i>next to a friend&apos;s.</i>
              </>
            }
            lede="Six scores, one winner. The challenge link is at the end of your recap."
          >
            <VersusPlate a={trader} b={holder} />
          </Section>

          <Section
            title={
              <>
                Read-only, <i>and short-lived.</i>
              </>
            }
          >
            <dl className="border-b border-line bg-ink">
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
              <ConnectButton placement="footer" note={false} />
            </div>
          </Section>
        </div>
      </main>
      <Footer />
    </>
  );
}
