import type { AllocationSection, CashBalance, HoldingsSection, InstrumentKind, Position } from "@/lib/contracts";
import { lookupBroadEtf } from "@/lib/moments";
import { fiat } from "./records";

export interface MergedHolding {
  key: string;
  symbol: string;
  kind: InstrumentKind;
  /** Value in the dominant currency; null when it is in another currency or unknown. */
  value: number | null;
}

export interface HoldingsView {
  merged: MergedHolding[];
  /** Positive cash in the dominant currency. */
  cash: number;
  /** Sum of known dominant-currency position values plus cash. */
  total: number;
  otherCurrencyPositions: number;
}

function positionValue(p: Position): number | null {
  if (p.marketValue != null && Number.isFinite(p.marketValue)) return p.marketValue;
  if (p.price != null && Number.isFinite(p.price * p.units)) {
    const multiplier = p.instrument.option?.multiplier ?? 1;
    return p.price * p.units * multiplier;
  }
  return null;
}

function holdingKey(p: Position): string {
  const o = p.instrument.option;
  const base = `${p.instrument.kind}:${p.instrument.symbol.toUpperCase()}`;
  return o ? `${base}:${o.optionType}:${o.strike}:${o.expiration}` : base;
}

/**
 * Merges positions across accounts and values them in the dominant currency
 * only. Positions in other currencies (or crypto-priced) are counted but
 * left out of weights: summing them would be a currency conversion.
 */
export function viewHoldings(positions: Position[], cash: CashBalance[], currency: string | null): HoldingsView {
  const byKey = new Map<string, MergedHolding & { other: boolean }>();
  for (const p of positions) {
    if (!p.instrument?.symbol || !Number.isFinite(p.units) || p.units === 0) continue;
    const key = holdingKey(p);
    const value = positionValue(p);
    const inCurrency = currency != null && fiat(p.currency) === currency;
    const usable = inCurrency && value != null && value > 0 ? value : null;
    const existing = byKey.get(key);
    if (existing) {
      if (usable != null) existing.value = (existing.value ?? 0) + usable;
      if (!inCurrency) existing.other = true;
    } else {
      byKey.set(key, {
        key,
        symbol: p.instrument.symbol.toUpperCase(),
        kind: p.instrument.kind,
        value: usable,
        other: !inCurrency,
      });
    }
  }
  const merged = [...byKey.values()];
  const cashTotal = cash
    .filter((c) => currency != null && fiat(c.currency) === currency && Number.isFinite(c.amount) && c.amount > 0)
    .reduce((sum, c) => sum + c.amount, 0);
  const total = merged.reduce((sum, h) => sum + (h.value ?? 0), 0) + cashTotal;
  return {
    merged: merged.map((h) => ({ key: h.key, symbol: h.symbol, kind: h.kind, value: h.value })),
    cash: cashTotal,
    total,
    otherCurrencyPositions: merged.filter((h) => h.other && h.value == null).length,
  };
}

const pct = (part: number, total: number) => Math.round((part / total) * 100);

function byValueThenSymbol(a: MergedHolding, b: MergedHolding): number {
  return (b.value ?? 0) - (a.value ?? 0) || (a.symbol < b.symbol ? -1 : a.symbol > b.symbol ? 1 : 0);
}

export function holdingsSection(view: HoldingsView): HoldingsSection | null {
  if (view.merged.length === 0) return null;
  const valued = view.merged.filter((h) => h.value != null).sort(byValueThenSymbol);
  const canWeigh = view.total > 0;
  const top = canWeigh
    ? valued.slice(0, 5).map((h) => ({ symbol: h.symbol, kind: h.kind, weightPct: pct(h.value!, view.total) }))
    : [];
  const section: HoldingsSection = {
    positions: view.merged.length,
    top,
    biggest: top[0] ? { symbol: top[0].symbol, weightPct: top[0].weightPct } : null,
    cashPct: canWeigh ? pct(view.cash, view.total) : null,
  };
  if (view.otherCurrencyPositions > 0) section.otherCurrencyPositions = view.otherCurrencyPositions;
  return section;
}

/** Cash as a percent of dominant-currency holdings value, or null when nothing can be weighed. */
export function cashShare(view: HoldingsView): number | null {
  return view.total > 0 ? (view.cash / view.total) * 100 : null;
}

/** Largest-remainder rounding so the slices add up to 100. */
function roundTo100(parts: { kind: AllocationSection["slices"][number]["kind"]; value: number }[], total: number) {
  const raw = parts.map((p) => ({ ...p, exact: (p.value / total) * 100 }));
  const floors = raw.map((r) => ({ kind: r.kind, weightPct: Math.floor(r.exact), rem: r.exact - Math.floor(r.exact) }));
  let left = 100 - floors.reduce((s, f) => s + f.weightPct, 0);
  const order = floors.map((_, i) => i).sort((a, b) => floors[b].rem - floors[a].rem || a - b);
  for (const i of order) {
    if (left <= 0) break;
    floors[i].weightPct += 1;
    left -= 1;
  }
  return floors.filter((f) => f.weightPct > 0).map(({ kind, weightPct }) => ({ kind, weightPct }));
}

export function allocationSection(view: HoldingsView): AllocationSection | null {
  if (view.total <= 0) return null;
  const byKind = new Map<InstrumentKind, number>();
  for (const h of view.merged) {
    if (h.value != null) byKind.set(h.kind, (byKind.get(h.kind) ?? 0) + h.value);
  }
  const parts: { kind: InstrumentKind | "cash"; value: number }[] = [...byKind.entries()].map(([kind, value]) => ({ kind, value }));
  parts.sort((a, b) => b.value - a.value || (a.kind < b.kind ? -1 : 1));
  if (view.cash > 0) parts.push({ kind: "cash", value: view.cash });
  const slices = roundTo100(parts, view.total);
  return slices.length > 0 ? { slices } : null;
}

/**
 * "One ticker, about N companies": the biggest holding is a broad ETF from
 * the verified table and no other table ETF is held.
 */
export function lookthroughSection(view: HoldingsView, holdings: HoldingsSection | null): { symbol: string; companies: number } | null {
  if (!holdings?.biggest) return null;
  const tableEtfs = new Set(view.merged.map((h) => h.symbol).filter((s) => lookupBroadEtf(s)));
  if (tableEtfs.size !== 1) return null;
  const row = lookupBroadEtf(holdings.biggest.symbol);
  return row ? { symbol: row.symbol, companies: row.companies } : null;
}
