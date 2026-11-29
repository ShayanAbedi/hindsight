import type { Metadata, Viewport } from "next";
import { DEFAULT_LOOK, LOOK_GROUND } from "@/lib/look";
import { RecapClient } from "./RecapClient";

export const metadata: Metadata = {
  title: "Your recap",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: LOOK_GROUND[DEFAULT_LOOK],
  viewportFit: "cover",
};

/** The person's own recap. Static shell; the client polls `/api/recap`. */
export default function RecapPage() {
  return <RecapClient />;
}
