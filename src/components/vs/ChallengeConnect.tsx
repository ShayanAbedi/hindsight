"use client";

import { useEffect } from "react";
import { ConnectButton } from "@/components/connect/ConnectButton";
import { track } from "@/lib/analytics/client";
import { rememberChallenger } from "./cookie";

/**
 * The connect button on a challenge or head-to-head page. Pressing it
 * remembers whose card the visitor is taking on, so the end of their own
 * recap can put the two side by side.
 */
export function ChallengeConnect({ challenger, placement, opened = false }: { challenger: string; placement: string; opened?: boolean }) {
  useEffect(() => {
    if (opened) track("challenge_opened", { placement });
  }, [opened, placement]);

  return (
    <div onClickCapture={() => rememberChallenger(challenger)}>
      <ConnectButton placement={placement} note={false} />
    </div>
  );
}
