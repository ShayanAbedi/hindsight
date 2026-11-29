"use client";

import type { SlideProps } from "./types";

/** Placeholder for a slide of the new story that has not been drawn yet. */
export function PendingSlide({ slideId }: SlideProps) {
  return (
    <div className="flex h-full items-center justify-center p-8 text-center font-mono text-sm text-muted">
      {slideId}: not drawn yet
    </div>
  );
}
