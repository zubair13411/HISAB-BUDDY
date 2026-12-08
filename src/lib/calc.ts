import { PLATFORMS } from '../constants';
import { getDhakaDateParts, normalizePhoneInput } from '../i18n/format';
import type { Platform, ReturnRecord, SaleRecord } from '../types';

export function toPaisa(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100);
}

export function fromPaisa(paisa: number): number {
  return Math.round(paisa) / 100;
}

export function normalizeMatchPhone(phone: string): string {
  const digits = normalizePhoneInput(phone).replace(/[^0-9]/g, '');
  if (digits.startsWith('8801') && digits.length === 13) {
    return `0${digits.slice(3)}`;
  }
  return digits;
}

export function productKey(productName: string): string {
  return productName.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function customerKey(phone: string, customerName: string): string {
  const digits = normalizeMatchPhone(phone);
  if (digits.length >= 7) {
    return `phone:${digits}`;
  }
  return `name:${customerName.trim().replace(/\s+/g, ' ').toLowerCase()}`;
}

export type EffectiveReturnStatus = 'deducted' | 'not_deducted';

export interface EffectiveReturn {
  returnId: string;
  matchedSaleId: string | null;
  deductedRevenue: number;
  deductedProfit: number;
  status: EffectiveReturnStatus;
}

/**
 * Computes live return-to-sale matching and capped deductions without mutating
 * or storing derived state.
 * - Returns are processed chronologically (oldest createdAt first).
 * - One sale can be matched by at most one return.
 * - Deductions are capped at the matched sale's own sellingPrice and profit.
 */
export function effectiveReturns(
  sales: readonly SaleRecord[],
  returns: readonly ReturnRecord[],
): EffectiveReturn[] {
  const salesAsc = [...sales].sort((a, b) => {
    const dt = a.createdAt.getTime() - b.createdAt.getTime();
    return dt !== 0 ? dt : a.id.localeCompare(b.id);
  });
  const saleById = new Map<string, SaleRecord>();
  for (const s of salesAsc) {
    saleById.set(s.id, s);
  }

  const returnsAsc = [...returns].sort((a, b) => {
    const dt = a.createdAt.getTime() - b.createdAt.getTime();
    return dt !== 0 ? dt : a.id.localeCompare(b.id);
  });

  const usedSaleIds = new Set<string>();
  const resultById = new Map<string, EffectiveReturn>();

  for (const ret of returnsAsc) {
    let matched: SaleRecord | null = null;

    // 1) Explicit linkedSaleId takes priority if that sale exists and is unmatched
    if (ret.linkedSaleId) {
      const candidate = saleById.get(ret.linkedSaleId);
      if (candidate && !usedSaleIds.has(candidate.id)) {
        matched = candidate;
      }
    }

    // 2) Otherwise match the oldest unmatched sale with same normalized phone + product name
    if (!matched) {
      const retPhone = normalizeMatchPhone(ret.phone);
      const retProduct = productKey(ret.productName);
      if (retPhone.length > 0 && retProduct.length > 0) {
        for (const s of salesAsc) {
          if (usedSaleIds.has(s.id)) continue;
          if (
            normalizeMatchPhone(s.phone) === retPhone &&
            productKey(s.productName) === retProduct
          ) {
            matched = s;
            break;
          }
        }
      }
    }

    if (!matched) {
      resultById.set(ret.id, {
        returnId: ret.id,
        matchedSaleId: null,
        deductedRevenue: 0,
        deductedProfit: 0,
        status: 'not_deducted',
      });
      continue;
    }

    usedSaleIds.add(matched.id);

    const deductedRevenuePaisa = Math.max(
      0,
      Math.min(toPaisa(ret.productAmount), toPaisa(matched.sellingPrice)),
    );
    const deductedProfitPaisa = Math.min(toPaisa(ret.profitLost), toPaisa(matched.profit));

    resultById.set(ret.id, {
      returnId: ret.id,
      matchedSaleId: matched.id,
      deductedRevenue: fromPaisa(deductedRevenuePaisa),
      deductedProfit: fromPaisa(deductedProfitPaisa),
      status: 'deducted',
    });
  }

  return returns.map((r) => resultById.get(r.id)!);
}

/**
 * Evaluates whether a draft return (new or edited) matches an available sale
 * using the exact live matching logic of `effectiveReturns`.
 */
export function previewReturnMatch(
  sales: readonly SaleRecord[],
  existingReturns: readonly ReturnRecord[],
  draft: {
    id?: string;
    productName: string;
    customerName: string;
    phone: string;
    productAmount: number;
    profitLost: number;
    linkedSaleId?: string;
    createdAt?: Date;
  },
): EffectiveReturn {
  const targetId = draft.id ?? '__draft_return__';
  const draftRecord: ReturnRecord = {
    id: targetId,
    ownerId: '',
    productName: draft.productName,
    customerName: draft.customerName,
    phone: draft.phone,
    productAmount: draft.productAmount,
    profitLost: draft.profitLost,
    reason: '',
    linkedSaleId: draft.linkedSaleId || undefined,
    createdAt: draft.createdAt ?? new Date(),
    updatedAt: new Date(),
    revision: 1,
  };

  const combined = draft.id
    ? existingReturns.map((r) => (r.id === draft.id ? { ...r, ...draftRecord } : r))
    : [...existingReturns, draftRecord];

  const evaluated = effectiveReturns(sales, combined);
  return (
    evaluated.find((e) => e.returnId === targetId) ?? {
      returnId: targetId,
      matchedSaleId: null,
      deductedRevenue: 0,
      deductedProfit: 0,
      status: 'not_deducted',
    }
  );
}

export interface BusinessTotals {
  grossRevenue: number;
  returnedAmount: number;
  netRevenue: number;
  grossProfit: number;
  returnedProfit: number;
  netProfit: number;
  salesCount: number;
  returnsCount: number;
  deductedReturnsCount: number;
  notDeductedReturnsCount: number;
}

export function calculateTotals(
  sales: readonly SaleRecord[],
  returns: readonly ReturnRecord[],
): BusinessTotals {
  let grossRevenuePaisa = 0;
  let grossProfitPaisa = 0;
  for (const s of sales) {
    grossRevenuePaisa += toPaisa(s.sellingPrice);
    grossProfitPaisa += toPaisa(s.profit);
  }

  const effective = effectiveReturns(sales, returns);
  let deductedRevenuePaisa = 0;
  let deductedProfitPaisa = 0;
  let deductedReturnsCount = 0;
  let notDeductedReturnsCount = 0;

  for (const eff of effective) {
    if (eff.status === 'deducted') {
      deductedReturnsCount += 1;
      deductedRevenuePaisa += toPaisa(eff.deductedRevenue);
      deductedProfitPaisa += toPaisa(eff.deductedProfit);
    } else {
      notDeductedReturnsCount += 1;
    }
  }

  return {
    grossRevenue: fromPaisa(grossRevenuePaisa),
    returnedAmount: fromPaisa(deductedRevenuePaisa),
    netRevenue: fromPaisa(grossRevenuePaisa - deductedRevenuePaisa),
    grossProfit: fromPaisa(grossProfitPaisa),
    returnedProfit: fromPaisa(deductedProfitPaisa),
    netProfit: fromPaisa(grossProfitPaisa - deductedProfitPaisa),
    salesCount: sales.length,
    returnsCount: returns.length,
    deductedReturnsCount,
    notDeductedReturnsCount,
  };
}

export function calculateMonthSummary(
  sales: readonly SaleRecord[],
  returns: readonly ReturnRecord[],
  now: Date = new Date(),
): { salesCount: number; netProfit: number } {
  const { year: curYear, month: curMonth } = getDhakaDateParts(now);

  let salesCount = 0;
  let profitPaisa = 0;

  for (const s of sales) {
    const parts = getDhakaDateParts(s.createdAt);
    if (parts.year === curYear && parts.month === curMonth) {
      salesCount += 1;
      profitPaisa += toPaisa(s.profit);
    }
  }

  const effective = effectiveReturns(sales, returns);
  const effById = new Map(effective.map((e) => [e.returnId, e]));

  for (const r of returns) {
    const eff = effById.get(r.id);
    if (!eff || eff.status !== 'deducted') continue;
    const parts = getDhakaDateParts(r.createdAt);
    if (parts.year === curYear && parts.month === curMonth) {
      profitPaisa -= toPaisa(eff.deductedProfit);
    }
  }

  return {
    salesCount,
    netProfit: fromPaisa(profitPaisa),
  };
}

export interface PlatformStat {
  platform: Platform;
  salesCount: number;
  revenue: number;
  profit: number;
}

export function calculatePlatformStats(sales: readonly SaleRecord[]): PlatformStat[] {
  const map = new Map<Platform, { count: number; revPaisa: number; profPaisa: number }>();
  for (const p of PLATFORMS) {
    map.set(p, { count: 0, revPaisa: 0, profPaisa: 0 });
  }

  for (const s of sales) {
    const entry = map.get(s.platform);
    if (!entry) continue;
    entry.count += 1;
    entry.revPaisa += toPaisa(s.sellingPrice);
    entry.profPaisa += toPaisa(s.profit);
  }

  return PLATFORMS.map((platform) => {
    const entry = map.get(platform)!;
    return {
      platform,
      salesCount: entry.count,
      revenue: fromPaisa(entry.revPaisa),
      profit: fromPaisa(entry.profPaisa),
    };
  });
}

export type TimeRange = 'week' | 'month' | 'year';

export interface TimeSeriesPoint {
  key: string;
  date: Date;
  grossRevenue: number;
  returnedAmount: number;
  netRevenue: number;
  netProfit: number;
}

function dhakaDayKey(date: Date): string {
  const { year, month, day } = getDhakaDateParts(date);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function dhakaMonthKey(date: Date): string {
  const { year, month } = getDhakaDateParts(date);
  return `${year}-${String(month).padStart(2, '0')}`;
}

function makeDhakaNoonDate(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day, 6, 0, 0));
}

export function buildTimeSeries(
  sales: readonly SaleRecord[],
  returns: readonly ReturnRecord[],
  range: TimeRange,
  now: Date = new Date(),
): TimeSeriesPoint[] {
  const todayParts = getDhakaDateParts(now);
  const buckets = new Map<
    string,
    {
      date: Date;
      grossRevPaisa: number;
      retAmtPaisa: number;
      grossProfPaisa: number;
      retProfPaisa: number;
    }
  >();
  const orderedKeys: string[] = [];

  if (range === 'week' || range === 'month') {
    const days = range === 'week' ? 7 : 30;
    const baseNoon = makeDhakaNoonDate(todayParts.year, todayParts.month, todayParts.day);
    for (let i = days - 1; i >= 0; i -= 1) {
      const d = new Date(baseNoon.getTime() - i * 86_400_000);
      const key = dhakaDayKey(d);
      orderedKeys.push(key);
      buckets.set(key, {
        date: d,
        grossRevPaisa: 0,
        retAmtPaisa: 0,
        grossProfPaisa: 0,
        retProfPaisa: 0,
      });
    }
  } else {
    for (let i = 11; i >= 0; i -= 1) {
      const totalMonths = todayParts.year * 12 + (todayParts.month - 1) - i;
      const y = Math.floor(totalMonths / 12);
      const m = (totalMonths % 12) + 1;
      const d = makeDhakaNoonDate(y, m, 15);
      const key = `${y}-${String(m).padStart(2, '0')}`;
      orderedKeys.push(key);
      buckets.set(key, {
        date: d,
        grossRevPaisa: 0,
        retAmtPaisa: 0,
        grossProfPaisa: 0,
        retProfPaisa: 0,
      });
    }
  }

  for (const s of sales) {
    const key = range === 'year' ? dhakaMonthKey(s.createdAt) : dhakaDayKey(s.createdAt);
    const bucket = buckets.get(key);
    if (!bucket) continue;
    bucket.grossRevPaisa += toPaisa(s.sellingPrice);
    bucket.grossProfPaisa += toPaisa(s.profit);
  }

  const effective = effectiveReturns(sales, returns);
  const effById = new Map(effective.map((e) => [e.returnId, e]));

  for (const r of returns) {
    const eff = effById.get(r.id);
    if (!eff || eff.status !== 'deducted') continue;
    const key = range === 'year' ? dhakaMonthKey(r.createdAt) : dhakaDayKey(r.createdAt);
    const bucket = buckets.get(key);
    if (!bucket) continue;
    bucket.retAmtPaisa += toPaisa(eff.deductedRevenue);
    bucket.retProfPaisa += toPaisa(eff.deductedProfit);
  }

  return orderedKeys.map((key) => {
    const b = buckets.get(key)!;
    return {
      key,
      date: b.date,
      grossRevenue: fromPaisa(b.grossRevPaisa),
      returnedAmount: fromPaisa(b.retAmtPaisa),
      netRevenue: fromPaisa(b.grossRevPaisa - b.retAmtPaisa),
      netProfit: fromPaisa(b.grossProfPaisa - b.retProfPaisa),
    };
  });
}

export interface RankedItem {
  key: string;
  name: string;
  salesCount: number;
  netProfit: number;
}

export type RankSort = 'profit' | 'count';

export function rankCustomers(
  sales: readonly SaleRecord[],
  returns: readonly ReturnRecord[],
  sortBy: RankSort,
  limitCount = 10,
): RankedItem[] {
  const map = new Map<
    string,
    { name: string; latestTime: number; salesCount: number; profitPaisa: number }
  >();
  const saleById = new Map(sales.map((s) => [s.id, s]));

  for (const s of sales) {
    const key = customerKey(s.phone, s.customerName);
    const ts = s.createdAt.getTime();
    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        name: s.customerName.trim(),
        latestTime: ts,
        salesCount: 1,
        profitPaisa: toPaisa(s.profit),
      });
    } else {
      existing.salesCount += 1;
      existing.profitPaisa += toPaisa(s.profit);
      if (ts >= existing.latestTime) {
        existing.latestTime = ts;
        existing.name = s.customerName.trim();
      }
    }
  }

  const effective = effectiveReturns(sales, returns);
  for (const eff of effective) {
    if (eff.status !== 'deducted' || !eff.matchedSaleId) continue;
    const matchedSale = saleById.get(eff.matchedSaleId);
    if (!matchedSale) continue;
    const key = customerKey(matchedSale.phone, matchedSale.customerName);
    const existing = map.get(key);
    if (existing) {
      existing.profitPaisa -= toPaisa(eff.deductedProfit);
    }
  }

  return Array.from(map.entries())
    .map(([key, val]) => ({
      key,
      name: val.name,
      salesCount: val.salesCount,
      netProfit: fromPaisa(val.profitPaisa),
    }))
    .sort((a, b) => {
      if (sortBy === 'count') {
        if (b.salesCount !== a.salesCount) return b.salesCount - a.salesCount;
        return b.netProfit - a.netProfit;
      }
      if (b.netProfit !== a.netProfit) return b.netProfit - a.netProfit;
      return b.salesCount - a.salesCount;
    })
    .slice(0, limitCount);
}

export function rankProducts(
  sales: readonly SaleRecord[],
  returns: readonly ReturnRecord[],
  sortBy: RankSort,
  limitCount = 10,
): RankedItem[] {
  const map = new Map<
    string,
    { name: string; latestTime: number; salesCount: number; profitPaisa: number }
  >();
  const saleById = new Map(sales.map((s) => [s.id, s]));

  for (const s of sales) {
    const key = productKey(s.productName);
    const ts = s.createdAt.getTime();
    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        name: s.productName.trim().replace(/\s+/g, ' '),
        latestTime: ts,
        salesCount: 1,
        profitPaisa: toPaisa(s.profit),
      });
    } else {
      existing.salesCount += 1;
      existing.profitPaisa += toPaisa(s.profit);
      if (ts >= existing.latestTime) {
        existing.latestTime = ts;
        existing.name = s.productName.trim().replace(/\s+/g, ' ');
      }
    }
  }

  const effective = effectiveReturns(sales, returns);
  for (const eff of effective) {
    if (eff.status !== 'deducted' || !eff.matchedSaleId) continue;
    const matchedSale = saleById.get(eff.matchedSaleId);
    if (!matchedSale) continue;
    const key = productKey(matchedSale.productName);
    const existing = map.get(key);
    if (existing) {
      existing.profitPaisa -= toPaisa(eff.deductedProfit);
    }
  }

  return Array.from(map.entries())
    .map(([key, val]) => ({
      key,
      name: val.name,
      salesCount: val.salesCount,
      netProfit: fromPaisa(val.profitPaisa),
    }))
    .sort((a, b) => {
      if (sortBy === 'count') {
        if (b.salesCount !== a.salesCount) return b.salesCount - a.salesCount;
        return b.netProfit - a.netProfit;
      }
      if (b.netProfit !== a.netProfit) return b.netProfit - a.netProfit;
      return b.salesCount - a.salesCount;
    })
    .slice(0, limitCount);
}
