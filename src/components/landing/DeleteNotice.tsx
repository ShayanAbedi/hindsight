"use client";

import { useSearchParams } from "next/navigation";

/** Shown on the privacy page when delete-my-data removed the data but could not revoke access (`?delete=failed`). */
export function DeleteNotice() {
  const params = useSearchParams();
  if (params.get("delete") !== "failed") return null;
  return (
    <p role="status" className="mt-6 rounded-2xl border border-line bg-panel px-4 py-3 text-paper/90">
      Your recap and share card are deleted, but revoking our access through SnapTrade didn&apos;t go through. Go back
      to your recap and tap Delete my data again, or remove the app from your SnapTrade account.
    </p>
  );
}
