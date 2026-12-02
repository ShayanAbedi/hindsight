"use client";

import { useId, useState, type FormEvent } from "react";
import { ROUTES } from "@/lib/contracts";
import { cardIdFromInput } from "@/lib/share/versus";

/** "Already have yours? Paste your link": goes straight to the head to head. */
export function PasteLink({ challenger }: { challenger: string }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const id = useId();

  function submit(event: FormEvent) {
    event.preventDefault();
    const mine = cardIdFromInput(value);
    if (!mine) return setError("That doesn't look like a card link. It's the one you get from Copy link at the end of your recap.");
    if (mine === challenger) return setError("That's the card you're up against. Paste your own.");
    window.location.assign(ROUTES.vsResult(challenger, mine));
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2" noValidate>
      <label htmlFor={id} className="font-mono text-[0.66rem] tracking-[0.09em] text-muted uppercase">
        Already have yours? Paste your link
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="…/s/your-card"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="min-w-0 flex-1 border border-line bg-panel px-3 py-2.5 font-mono text-[0.85rem] placeholder:text-muted/70 focus:border-paper focus:outline-none"
        />
        <button type="submit" className="shrink-0 border border-paper px-4 py-2.5 text-[0.9rem] font-semibold hover:bg-paper hover:text-ink">
          Compare
        </button>
      </div>
      <p id={`${id}-error`} role="alert" className="min-h-4 text-[0.82rem] leading-snug text-paper">
        {error}
      </p>
    </form>
  );
}
