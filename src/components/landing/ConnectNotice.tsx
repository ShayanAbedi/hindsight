"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { track } from "@/lib/analytics/client";

/** The plain message shown when OAuth comes back with `?connect=cancelled` (or any other failure). */
export function ConnectNotice() {
  const params = useSearchParams();
  const status = params.get("connect");
  const tracked = useRef(false);

  useEffect(() => {
    if (status === "cancelled" && !tracked.current) {
      tracked.current = true;
      track("oauth_cancelled");
    }
  }, [status]);

  if (!status) return null;
  const message =
    status === "cancelled"
      ? "No problem. Nothing was connected and nothing was saved."
      : "Connecting didn't finish, so nothing was saved. You can try again.";
  return (
    <p role="status" className="rounded-2xl border border-line bg-panel px-4 py-3 text-paper/90">
      {message}
    </p>
  );
}
