import type { RecapStats, Roast } from "@/lib/contracts";
import { buildRoastInput, type RoastInput } from "./input";
import { templateLine } from "./templates";
import { validateRoast } from "./validate";

export const ROAST_MODEL = "claude-haiku-5-5";
export const ROAST_TIMEOUT_MS = 4000;

const SYSTEM = `You write the roast on the last slide of a person's 2026 brokerage recap: one or two short, teasing lines about their trading behaviour, in plain English.

Tease behaviour only: how often they traded, when (busy months, the worst day on Nov 5, the best day on Nov 23, listing days), loyalty to a ticker, quick flips, options habits, sitting still.

Rules:
- Under 200 characters. One or two sentences. No hashtags, emoji, quotes or formatting.
- Use only facts in the JSON you are given. Any number you use must appear in it exactly; you may also write small numbers as words.
- Every claim has to be true as stated. A count keeps the meaning of the field it came from: never round it up to "all", "every" or "always", and never swap what they did (bought, sold, sat out).
- The worst days: worstDays.bought, .sold and .satOut are how many of those days they did each. Say "all" or "the worst days" with no count only when that count equals the number of days. "The worst day" alone means Nov 5 (worstDayNov5).
- Name a month only if it appears in the JSON. Never name a weekday.
- Never mention money amounts, gains, losses, returns, performance or whether anything was a good idea.
- No advice, no predictions, no talk of the future.
- No names of people, companies, brokerages or apps. Tickers in capitals and month names are fine.
- Be playful, not mean. The archetype is already decided; write a roast that fits it.

Reply with the roast only.`;

/** Sends the roast input to the model and returns its raw text. */
export type RoastCompleter = (input: RoastInput, signal: AbortSignal) => Promise<string>;

function anthropicCompleter(apiKey: string, timeoutMs: number): RoastCompleter {
  return async (input, signal) => {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const client = new Anthropic({ apiKey, maxRetries: 0, timeout: timeoutMs });
    const response = await client.messages.create(
      {
        model: ROAST_MODEL,
        max_tokens: 200,
        // Short output with a hard latency budget: no thinking, lowest effort.
        thinking: { type: "disabled" },
        output_config: { effort: "low" },
        system: SYSTEM,
        messages: [{ role: "user", content: JSON.stringify(input) }],
      },
      { signal },
    );
    if (response.stop_reason !== "end_turn") throw new Error(`stop_reason ${response.stop_reason}`);
    return response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join(" ");
  };
}

function template(stats: RecapStats): Roast {
  return { text: templateLine(stats), source: "template" };
}

/**
 * The roast engine with its model call injected. Resolves within
 * `timeoutMs` (plus a tick) even if the completer ignores the abort signal,
 * and never rejects.
 */
export async function roastWith(
  stats: RecapStats,
  complete: RoastCompleter | null,
  timeoutMs: number = ROAST_TIMEOUT_MS,
): Promise<Roast> {
  let fallback: Roast;
  try {
    fallback = template(stats);
  } catch {
    fallback = { text: "A year in the market, and you were there for it.", source: "template" };
  }
  if (!complete) return fallback;

  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const input = buildRoastInput(stats);
    const timeout = new Promise<null>((resolve) => {
      timer = setTimeout(() => {
        controller.abort();
        resolve(null);
      }, timeoutMs);
    });
    const attempt = complete(input, controller.signal).catch(() => null);
    const raw = await Promise.race([attempt, timeout]);
    if (raw == null) return fallback;
    const check = validateRoast(raw, input);
    return check.ok ? { text: check.text, source: "model" } : fallback;
  } catch {
    return fallback;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * SEAM (owned by the growth area). Always resolves within `timeoutMs` and
 * never throws: on any failure it returns the archetype's template line.
 * The model sees counts, percentages, months, tickers and the archetype only.
 * Without `ANTHROPIC_API_KEY` it returns the template straight away.
 */
export async function generateRoast(stats: RecapStats, opts?: { timeoutMs?: number }): Promise<Roast> {
  const timeoutMs = opts?.timeoutMs ?? ROAST_TIMEOUT_MS;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  return roastWith(stats, apiKey ? anthropicCompleter(apiKey, timeoutMs) : null, timeoutMs);
}
