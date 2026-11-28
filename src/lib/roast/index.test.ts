import { afterEach, describe, expect, it, vi } from "vitest";
import { ARCHETYPE_ORDER, type RecapStats } from "@/lib/contracts";
import { SAMPLE_HOLDER, SAMPLE_TRADER } from "@/lib/contracts/fixtures";
import { generateRoast, roastWith } from "./index";
import { templateLine } from "./templates";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const { roast: _r, ...trader } = SAMPLE_TRADER;
const stats = trader as RecapStats;
const TEMPLATE = { text: templateLine(stats), source: "template" };

const create = vi.fn();
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = { create };
  },
}));

afterEach(() => {
  vi.unstubAllEnvs();
  create.mockReset();
});

describe("generateRoast", () => {
  it("returns the template straight away without an API key, and never calls the SDK", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    await expect(generateRoast(stats)).resolves.toEqual(TEMPLATE);
    expect(create).not.toHaveBeenCalled();
  });

  it("falls back to the template on timeout and aborts the request", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-test");
    let signal: AbortSignal | undefined;
    create.mockImplementation((_body, options: { signal: AbortSignal }) => {
      signal = options.signal;
      return new Promise(() => {}); // hangs and ignores the signal
    });
    const started = Date.now();
    await expect(generateRoast(stats, { timeoutMs: 50 })).resolves.toEqual(TEMPLATE);
    expect(Date.now() - started).toBeLessThan(1000);
    expect(signal?.aborted).toBe(true);
  });

  it("uses a valid model roast, sending only the safe input to Haiku", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-test");
    const text = "212 trades and 68 of them were NVDA. That is not a portfolio, that is a fan club.";
    create.mockResolvedValue({ stop_reason: "end_turn", content: [{ type: "text", text }] });
    await expect(generateRoast(stats)).resolves.toEqual({ text, source: "model" });
    const [body] = create.mock.calls[0];
    expect(body.model).toBe("claude-haiku-5-5");
    expect(body.messages[0].content).not.toContain("12480");
    expect(body.messages[0].content).not.toContain("184.32");
  });

  it("falls back when the model output fails validation", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-test");
    create.mockResolvedValue({ stop_reason: "end_turn", content: [{ type: "text", text: "You should sell NVDA now." }] });
    await expect(generateRoast(stats)).resolves.toEqual(TEMPLATE);
  });

  it("falls back on an API error or a refusal", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-test");
    create.mockRejectedValueOnce(new Error("529 overloaded"));
    await expect(generateRoast(stats)).resolves.toEqual(TEMPLATE);
    create.mockResolvedValueOnce({ stop_reason: "refusal", content: [] });
    await expect(generateRoast(stats)).resolves.toEqual(TEMPLATE);
  });
});

describe("templates", () => {
  it("has a line for all fourteen archetypes, with the ticker applied for full-port", async () => {
    const holder = { ...SAMPLE_HOLDER } as RecapStats;
    expect(ARCHETYPE_ORDER).toHaveLength(14);
    for (const id of ARCHETYPE_ORDER) {
      const ticker = id === "full-port" ? "NVDA" : null;
      const roast = await roastWith({ ...holder, archetype: { id, name: id, ticker } }, null);
      expect(roast.source).toBe("template");
      expect(roast.text.length).toBeGreaterThan(20);
      expect(roast.text).not.toContain("{ticker}");
      if (ticker) expect(roast.text).toContain("NVDA");
    }
  });
});
