"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { LOOK_IDS, LOOK_NAMES } from "@/lib/look";
import { useLook } from "./LookProvider";

/**
 * Trial only: a slim tab on the right edge for switching looks while the
 * owner chooses one. It sits at mid-height, clear of the text at the top and
 * bottom of a slide. Remove it, and the looks not chosen, before launch.
 */
export function LookSwitcher() {
  const look = useLook();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed top-1/2 right-0 z-[60] flex -translate-y-1/2 items-center font-mono text-[11px] leading-none">
      {open && (
        <ul className="mr-1 flex flex-col gap-1">
          {LOOK_IDS.map((id) => (
            <li key={id}>
              <a
                href={`/api/look?set=${id}&to=${encodeURIComponent(pathname)}`}
                aria-current={id === look ? "true" : undefined}
                className={`block rounded-full border px-3 py-2 whitespace-nowrap shadow ${id === look ? "border-black bg-black text-white" : "border-black/30 bg-white text-black"}`}
              >
                {LOOK_NAMES[id]}
              </a>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`Look: ${LOOK_NAMES[look]}. Switch look`}
        className="rounded-l-md border border-r-0 border-black/30 bg-white/90 px-1 py-2 text-black shadow [writing-mode:vertical-rl]"
      >
        Look
      </button>
    </div>
  );
}
