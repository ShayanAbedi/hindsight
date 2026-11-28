"use client";

import { useSearchParams } from "next/navigation";

/**
 * The plain message shown when the person lands back on the home page:
 * `?connect=cancelled` or `?connect=failed` from OAuth, `?deleted=1` after
 * delete-my-data. The server records `oauth_cancelled`, so nothing is tracked here.
 */
export function ConnectNotice() {
  const params = useSearchParams();
  const connect = params.get("connect");
  const deleted = params.get("deleted");

  let message: string | null = null;
  if (deleted) message = "Done. Your recap and share card are deleted and our access is revoked.";
  else if (connect === "cancelled") message = "No problem. Nothing was connected and nothing was saved.";
  else if (connect) message = "Connecting didn't finish, so nothing was saved. You can try again.";

  if (!message) return null;
  return (
    <p role="status" className="rounded-2xl border border-line bg-panel px-4 py-3 text-paper/90">
      {message}
    </p>
  );
}
