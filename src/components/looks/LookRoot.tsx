import type { ReactNode } from "react";
import { getLook } from "@/lib/look/server";
import { LOOK_FONT_CLASS } from "./fonts";
import { LookProvider } from "./LookProvider";
import { LookSwitcher } from "./LookSwitcher";

/**
 * Wraps the app in the look this browser is trying: `data-look` switches the
 * colour and font tokens, and `useLook()` tells client components which look
 * to draw. It reads a cookie, so it must sit under a Suspense boundary.
 */
export async function LookRoot({ children }: { children: ReactNode }) {
  const look = await getLook();
  return (
    <div data-look={look} className={`flex min-h-full flex-1 flex-col bg-ink font-sans text-paper ${LOOK_FONT_CLASS[look]}`}>
      <LookProvider look={look}>
        {children}
        <LookSwitcher />
      </LookProvider>
    </div>
  );
}
