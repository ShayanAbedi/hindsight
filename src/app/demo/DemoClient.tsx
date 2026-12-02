"use client";

import { useEffect, useState } from "react";
import type { RecapSummary } from "@/lib/contracts";
import type { DemoPersona } from "@/lib/demo";
import { ConnectButton } from "@/components/connect/ConnectButton";
import { ReadyScreen } from "@/components/looks/plate/Loading";
import { MusicPicker, startMusic } from "@/components/music";
import { RecapPlayer } from "@/components/player/RecapPlayer";
import { SharePanel } from "@/components/share/SharePanel";

const OTHER: Record<DemoPersona, { persona: DemoPersona; label: string }> = {
  trader: { persona: "holder", label: "Watch a holdings-only year" },
  holder: { persona: "trader", label: "Watch an active trader's year" },
};

const WHO: Record<DemoPersona, string> = {
  trader: "A made-up active trader.",
  holder: "A made-up person who holds one fund.",
};

/** `/demo#holder` starts on the holdings-only person, for screen recordings. */
function personaFromHash(): DemoPersona | null {
  const hash = window.location.hash.replace("#", "");
  return hash === "holder" || hash === "trader" ? hash : null;
}

export function DemoClient({ trader, holder }: { trader: RecapSummary; holder: RecapSummary }) {
  const [persona, setPersona] = useState<DemoPersona>("trader");
  // The sample has nothing to load, so it starts from a screen that says whose year this is.
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    const sync = () => {
      const fromHash = personaFromHash();
      if (fromHash) setPersona(fromHash);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const summary = persona === "holder" ? holder : trader;
  const other = OTHER[persona];
  const switchPersona = () => {
    setPersona(other.persona);
    history.replaceState(null, "", `#${other.persona}`);
  };

  if (!opened) {
    return (
      <ReadyScreen
        status="Sample data"
        music={<MusicPicker />}
        onOpen={() => {
          // Inside the tap, so the browser lets the music start.
          startMusic();
          setOpened(true);
        }}
        note={
          <>
            {WHO[persona]} Nothing here is real.{" "}
            <button type="button" onClick={switchPersona} className="text-paper underline underline-offset-4">
              {other.label}
            </button>
          </>
        }
      >
        A sample year <i>in the market.</i>
      </ReadyScreen>
    );
  }

  return (
    <RecapPlayer
      key={persona}
      summary={summary}
      demo
      endScreen={
        <div className="flex flex-col gap-8">
          <SharePanel summary={summary} demo />
          <section className="border-t border-line pt-8">
            <p className="font-display text-3xl leading-tight font-extrabold tracking-tight text-balance">
              That was a sample year. What did you do on Nov 5?
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <ConnectButton placement="demo-end" />
              <button
                type="button"
                onClick={switchPersona}
                className="border border-line px-5 py-4 text-center font-mono text-sm tracking-[0.08em] text-paper/80 uppercase hover:border-paper/60"
              >
                {other.label}
              </button>
            </div>
          </section>
        </div>
      }
    />
  );
}
