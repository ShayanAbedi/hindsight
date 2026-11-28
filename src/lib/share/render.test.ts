import { describe, expect, it } from "vitest";
import { SHARE_IMAGE_DIMENSIONS, type RecapSummary, type ShareCardDraft, type ShareImageSize } from "@/lib/contracts";
import { SAMPLE_HOLDER, SAMPLE_TRADER } from "@/lib/contracts/fixtures";
import { appAddress, formatMoney } from "./format";
import { toShareCard } from "./project";
import { layoutFor, renderShareImage } from "./render";

const SIZES = Object.keys(SHARE_IMAGE_DIMENSIONS) as ShareImageSize[];

/** Width and height from a PNG's IHDR chunk. */
async function pngSize(response: Response) {
  const bytes = new Uint8Array(await response.arrayBuffer());
  expect([...bytes.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const view = new DataView(bytes.buffer);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

const LONG_ROAST =
  "Two hundred and twelve trades, forty-one of them in November alone, most of them in the same three tickers, " +
  "and a fastest flip of one day. You did not have a strategy so much as a reflex, and the reflex had a brokerage app.";

const FULL_PORT: RecapSummary = {
  ...SAMPLE_TRADER,
  archetype: { id: "full-port", name: "Full Port: GOOGL", ticker: "GOOGL" },
};
const FULL_PORT_LONG: RecapSummary = {
  ...SAMPLE_TRADER,
  archetype: { id: "full-port", name: "Full Port: BRK.B-WARRANT", ticker: "BRK.B-WARRANT" },
  roast: { text: LONG_ROAST, source: "model" },
};
const LATE_START: RecapSummary = {
  ...SAMPLE_TRADER,
  coverage: { start: "2026-08-03", end: "2026-12-01", fullYear: false, showSince: true },
};

const CASES: [string, ShareCardDraft][] = [
  ["trader", toShareCard(SAMPLE_TRADER, { showDollars: false })],
  ["trader with dollars", toShareCard(SAMPLE_TRADER, { showDollars: true })],
  ["holder", toShareCard(SAMPLE_HOLDER, { showDollars: false })],
  ["holder with dollars", toShareCard(SAMPLE_HOLDER, { showDollars: true })],
  ["long roast", toShareCard({ ...SAMPLE_TRADER, roast: { text: LONG_ROAST, source: "model" } }, { showDollars: true })],
  ["Full Port", toShareCard(FULL_PORT, { showDollars: false })],
  ["long Full Port ticker and roast", toShareCard(FULL_PORT_LONG, { showDollars: true })],
  ["late start", toShareCard(LATE_START, { showDollars: false })],
];

describe("renderShareImage", () => {
  for (const size of SIZES) {
    describe(size, () => {
      it.each(CASES)("renders the %s card at its exact size", async (_, card) => {
        const response = renderShareImage(card, size);
        expect(response.headers.get("content-type")).toBe("image/png");
        expect(await pngSize(response)).toEqual(SHARE_IMAGE_DIMENSIONS[size]);
      }, 20_000);
    });
  }

  it("passes response headers through", () => {
    const response = renderShareImage(CASES[0][1], "og", { headers: { "cache-control": "no-store" } });
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});

describe("layoutFor", () => {
  it.each(SIZES)("keeps every fitted line of the %s layout inside its box", (size) => {
    for (const [, card] of CASES) {
      const layout = layoutFor(card, size);
      for (const block of [layout.name, layout.ticker, layout.roast]) {
        if (!block) continue;
        expect(block.lines.length).toBeLessThanOrEqual(block.maxLines);
        for (const width of block.widths) expect(width).toBeLessThanOrEqual(block.maxWidth);
      }
    }
  });

  it("puts a Full Port ticker on its own mono line", () => {
    const layout = layoutFor(toShareCard(FULL_PORT, { showDollars: false }), "story");
    expect(layout.name.lines.join(" ")).toBe("FULL PORT");
    expect(layout.ticker?.lines).toEqual(["GOOGL"]);
  });

  it("prints only the figures it was given", () => {
    const off = layoutFor(toShareCard(SAMPLE_TRADER, { showDollars: false }), "story");
    expect(off.dollars).toEqual([]);
    const on = layoutFor(toShareCard(SAMPLE_TRADER, { showDollars: true }), "story");
    expect(on.dollars).toEqual([
      { label: "BIGGEST BUY", value: "NVDA $12,480" },
      { label: "DIVIDENDS", value: "$184" },
    ]);
  });

  it("labels counts with the coverage stamp when it applies", () => {
    expect(layoutFor(toShareCard(SAMPLE_TRADER, { showDollars: false }), "story").stat).toEqual({
      value: "212",
      label: "TRADES IN 2026",
    });
    expect(layoutFor(toShareCard(LATE_START, { showDollars: false }), "story").stat?.label).toBe("TRADES SINCE AUG 3");
    expect(layoutFor(toShareCard(SAMPLE_HOLDER, { showDollars: false }), "story").stat).toEqual({
      value: "1",
      label: "POSITION",
    });
  });
});

describe("format", () => {
  it("formats money in whole units with the currency", () => {
    expect(formatMoney(12480, "USD")).toBe("$12,480");
    expect(formatMoney(184.32, "USD")).toBe("$184");
    expect(formatMoney(1500.5, "CAD")).toBe("1,501 CAD");
  });

  it("prints the app's address without a scheme", () => {
    expect(appAddress("https://recap.example.com")).toBe("recap.example.com");
    expect(appAddress("http://localhost:3000")).toBe("localhost:3000");
  });
});
