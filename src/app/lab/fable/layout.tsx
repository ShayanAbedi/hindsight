import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "UI lab (fable)",
  robots: { index: false, follow: false },
};

/** A neutral mid-grey ground, so light and dark candidates are judged on equal terms. */
export default function LabLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className="min-h-screen flex-1"
      style={{ background: "#808080", color: "#111111", fontFamily: "ui-sans-serif, system-ui, -apple-system, sans-serif" }}
    >
      {children}
    </div>
  );
}
