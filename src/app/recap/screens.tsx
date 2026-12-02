"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ROUTES } from "@/lib/contracts";
import { Logo } from "@/components/brand/Logo";

/** Full-screen, non-player states of /recap: empty, signed out, errors. Loading and ready are in the look (`plate/Loading`). */

export function Screen({ children, eyebrow }: { children: ReactNode; eyebrow?: string }) {
  return (
    <main className="fixed inset-0 z-40 flex justify-center overflow-y-auto bg-black">
      <div className="slide-ground flex min-h-dvh w-full max-w-[calc(100dvh*9/16)] min-w-0 flex-col px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] @container">
        <p>
          <Logo className="text-[1.45rem]" />
        </p>
        <div className="flex flex-1 flex-col justify-center py-10">
          {eyebrow && <p className="mb-4 font-mono text-xs tracking-[0.14em] text-muted uppercase">{eyebrow}</p>}
          {children}
        </div>
      </div>
    </main>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return <h1 className="font-display text-4xl leading-[1.02] font-black tracking-[-0.03em] text-balance">{children}</h1>;
}

export function Copy({ children }: { children: ReactNode }) {
  return <p className="mt-4 text-lg leading-snug text-paper/75 text-pretty">{children}</p>;
}

export function PrimaryLink({ href, children }: { href: string; children: ReactNode }) {
  // API routes are full page loads (redirects to SnapTrade), so a plain anchor.
  const offSite = /^https?:/.test(href);
  const external = offSite || href.startsWith("/api/");
  const className = "block bg-green px-5 py-4 text-center font-display text-lg font-extrabold text-ink hover:brightness-110";
  return external ? (
    <a href={href} className={className} {...(offSite ? { target: "_blank", rel: "noopener" } : {})}>
      {children}
    </a>
  ) : (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

export function SecondaryButton({ onClick, children, disabled }: { onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="block w-full border border-line px-5 py-4 text-center font-mono text-sm tracking-[0.08em] text-paper/85 uppercase hover:border-paper/60 disabled:opacity-50"
    >
      {children}
    </button>
  );
}

/** Two-step delete: removes the summary and share card, revokes the grant, clears the session. */
export function DeleteMyData({ onDeleted }: { onDeleted: () => void }) {
  const [step, setStep] = useState<"idle" | "confirm" | "working" | "failed">("idle");

  const remove = async () => {
    setStep("working");
    try {
      const res = await fetch(ROUTES.api.sessionDelete, { method: "POST", credentials: "same-origin" });
      if (!res.ok) throw new Error(String(res.status));
      onDeleted();
    } catch {
      setStep("failed");
    }
  };

  return (
    <section className="border-t border-line pt-6">
      <h2 className="font-mono text-xs tracking-[0.14em] text-muted uppercase">Your data</h2>
      <p className="mt-2 text-sm leading-snug text-paper/70">
        We keep your recap numbers for 7 days and your share card until you delete it. No transactions, no passwords.{" "}
        <Link href={ROUTES.privacy} className="underline underline-offset-2 hover:text-paper">
          Privacy
        </Link>
      </p>
      {step === "idle" && (
        <button type="button" onClick={() => setStep("confirm")} className="mt-4 text-sm font-semibold text-red underline underline-offset-4">
          Delete my data
        </button>
      )}
      {(step === "confirm" || step === "working" || step === "failed") && (
        <div className="mt-4 border border-red/60 p-4">
          <p className="text-sm leading-snug">
            This deletes your recap and share card, disconnects the app from SnapTrade and signs you out. It can&apos;t be undone.
          </p>
          {step === "failed" && <p className="mt-2 text-sm text-red">That didn&apos;t go through. Try again.</p>}
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={remove}
              disabled={step === "working"}
              className="bg-red px-4 py-2.5 text-sm font-bold text-ink disabled:opacity-60"
            >
              {step === "working" ? "Deleting…" : "Yes, delete everything"}
            </button>
            <button type="button" onClick={() => setStep("idle")} disabled={step === "working"} className="px-4 py-2.5 text-sm text-paper/70">
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
