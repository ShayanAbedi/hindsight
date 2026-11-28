"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { LOOK_IDS, LOOK_NAMES } from "@/lib/look";
import { useLook } from "./LookProvider";

/**
 * Trial only: a small control for switching looks while the owner chooses one.
 * Remove it, and the looks not chosen, before launch.
 */
export function LookSwitcher() {
  const look = useLook();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 z-[60] font-mono text-[11px] leading-none">
      {open && (
        <ul className="mb-2 flex flex-col gap-1">
          {LOOK_IDS.map((id) => (
            <li key={id}>
              <a
                href={`/api/look?set=${id}&to=${encodeURIComponent(pathname)}`}
                aria-current={id === look ? "true" : undefined}
                className={`block rounded-full border px-3 py-2 ${id === look ? "border-black bg-black text-white" : "border-black/30 bg-white text-black"}`}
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
        className="rounded-full border border-black/30 bg-white px-3 py-2 text-black shadow"
      >
        Look: {LOOK_NAMES[look]}
      </button>
    </div>
  );
}
