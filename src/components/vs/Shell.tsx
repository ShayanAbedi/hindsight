import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { APP } from "@/lib/config";
import { ROUTES } from "@/lib/contracts";

/** The page frame for the head-to-head pages: the app's name over an ink rule, on the six-column grid. */
export function VsShell({ children }: { children: ReactNode }) {
  return (
    <main className="relative mx-auto w-full max-w-md flex-1 px-6 pb-16">
      <div aria-hidden className="pointer-events-none absolute inset-y-0 right-6 left-6 flex justify-between">
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} className="w-px bg-paper/[0.065]" />
        ))}
      </div>
      <div className="relative">
        <header className="flex items-end justify-between border-b border-paper pt-6 pb-2.5">
          <Link href={ROUTES.home} aria-label={`${APP.name}, home`}>
            <Logo className="text-[1.45rem]" />
          </Link>
          <span className="font-mono text-[0.68rem] tracking-[0.09em] text-muted uppercase">Head to head · 2026</span>
        </header>
        {children}
      </div>
    </main>
  );
}

export function Kicker({ children }: { children: ReactNode }) {
  return <p className="font-mono text-[0.68rem] leading-tight tracking-[0.09em] text-muted uppercase">{children}</p>;
}

/** Shown for a card that was deleted, never existed, or has no Trader Card to compare. */
export function Gone({ what = "This card is gone." }: { what?: string }) {
  return (
    <VsShell>
      <section className="pt-16">
        <Kicker>Not found</Kicker>
        <h1 className="mt-3.5 font-display text-[3.2rem] leading-[0.95] tracking-[-0.015em]">{what}</h1>
        <p className="mt-5 bg-ink text-[1.02rem] leading-[1.42]">It may have been deleted by the person who made it, or the link is missing a piece.</p>
        <Link href={ROUTES.home} className="mt-7 inline-block font-mono text-[0.72rem] tracking-[0.09em] uppercase underline decoration-line underline-offset-[5px] hover:decoration-paper">
          Make your own →
        </Link>
      </section>
    </VsShell>
  );
}
