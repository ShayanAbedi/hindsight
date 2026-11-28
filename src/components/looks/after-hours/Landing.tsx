import { Suspense } from "react";
import { ConnectButton } from "@/components/connect/ConnectButton";
import { ConnectNotice } from "@/components/landing/ConnectNotice";
import { Footer } from "@/components/landing/Footer";
import { PieceSvg } from "@/components/piece/PieceSvg";
import { RecapPlayer } from "@/components/player/RecapPlayer";
import { Quiz } from "@/components/quiz/Quiz";
import { APP } from "@/lib/config";
import { getDemoSummary } from "@/lib/demo";
import { buildPiece } from "@/lib/piece";
import { AH_PIECE } from "./palette";
import "./landing.css";

/**
 * The After Hours landing page: a charcoal wall with one empty frame waiting
 * for the person's year, the sample recap hung in a frame, the quiz, and the
 * connect button with the read-only line.
 */
export function Landing() {
  const demo = getDemoSummary("trader");
  // The frame shows where the tiles will hang, empty. The layout is the sample year's, so nothing personal is implied.
  const piece = buildPiece(demo);
  return (
    <>
      <main className="ahl">
        <header className="ahl-top">
          <span className="ahl-brand">{APP.name}</span>
          <span className="ahl-muted">2026</span>
        </header>

        <section id="connect" className="ahl-hero">
          <h1 className="ahl-h1">
            Your 2026,
            <br />
            <i>as a story.</i>
          </h1>
          <p className="ahl-lede">
            Connect a brokerage and get a one-minute recap of how you actually traded: your busiest month, the ticker you couldn&apos;t quit,
            and what you did on Nov 5.
          </p>

          <figure className="ahl-piece">
            <div className="ahl-frame">
              <div className="ahl-mat">
                <PieceSvg piece={piece} palette={AH_PIECE} reveal={0} className="ahl-svg" />
                <span className="ahl-brass" aria-hidden />
              </div>
            </div>
            <figcaption className="ahl-placard">
              <p className="ahl-ptitle">Untitled (your year)</p>
              <p className="ahl-muted">
                Each slide of your recap hangs one tile here, drawn from your own numbers. The last slide finishes it. No two are alike.
              </p>
            </figcaption>
          </figure>

          <Suspense fallback={null}>
            <ConnectNotice />
          </Suspense>
          <ConnectButton placement="hero" />
        </section>

        <section className="ahl-section">
          <p className="ahl-kicker">In the next room</p>
          <h2 className="ahl-h2">
            Watch a <i>sample year</i>
          </h2>
          <p className="ahl-muted">Made-up data. Yours is built from your real trades.</p>
          <div className="ahl-player-frame">
            <RecapPlayer
              summary={demo}
              demo
              variant="embedded"
              loop={false}
              endScreen={
                <div className="flex flex-col gap-4 p-5">
                  <p className="font-display text-2xl leading-tight">That was a sample year. What did you do on Nov 5?</p>
                  <ConnectButton placement="demo-end" label="See your own" note={false} />
                </div>
              }
            />
          </div>
        </section>

        <section className="ahl-section">
          <p className="ahl-kicker">Before you connect</p>
          <h2 className="ahl-h2">
            How did you <i>play 2026?</i>
          </h2>
          <p className="ahl-muted">Five moments. Answer from memory, then check against your trades.</p>
          <div className="ahl-quiz">
            <Quiz />
          </div>
        </section>

        <section className="ahl-section">
          <ul className="ahl-notes">
            <li>
              <p className="ahl-ptitle">Read-only</p>
              <p>We can see holdings and 2026 transactions. We can&apos;t trade or move money.</p>
            </li>
            <li>
              <p className="ahl-ptitle">No passwords</p>
              <p>You sign in with your brokerage through SnapTrade. We never see or store your brokerage password.</p>
            </li>
            <li>
              <p className="ahl-ptitle">Gone in 7 days</p>
              <p>Your recap is kept for a week, and you can delete it sooner from the recap itself.</p>
            </li>
          </ul>
        </section>
      </main>
      <Footer />
    </>
  );
}
