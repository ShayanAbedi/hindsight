import type { ReactNode } from "react";
import { DEFAULT_LOOK } from "@/lib/look";
import { LookProvider } from "./LookProvider";

/** Wraps the app in its look: the ground and text colours, and `useLook()` for client components. The look's fonts and tokens sit on <html>. */
export function LookRoot({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-ink font-sans text-paper">
      <LookProvider look={DEFAULT_LOOK}>{children}</LookProvider>
    </div>
  );
}
