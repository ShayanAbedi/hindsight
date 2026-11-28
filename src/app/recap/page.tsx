import type { Metadata, Viewport } from "next";
import { RecapClient } from "./RecapClient";

export const metadata: Metadata = {
  title: "Your recap",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0B0D0F",
  viewportFit: "cover",
};

/** The person's own recap. Static shell; the client polls `/api/recap`. */
export default function RecapPage() {
  return <RecapClient />;
}
