import type { Metadata, Viewport } from "next";
import { getDemoSummary } from "@/lib/demo";
import { DemoClient } from "./DemoClient";

export const metadata: Metadata = {
  title: "Sample recap",
  description: "Watch a sample 2026 recap without connecting anything.",
};

export const viewport: Viewport = {
  themeColor: "#0B0D0F",
  viewportFit: "cover",
};

/** Two synthetic people, watchable without connecting. */
export default function DemoPage() {
  return <DemoClient trader={getDemoSummary("trader")} holder={getDemoSummary("holder")} />;
}
