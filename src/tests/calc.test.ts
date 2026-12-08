import { describe, expect, it } from 'vitest';
import {
  buildTimeSeries,
  calculateMonthSummary,
  calculatePlatformStats,
  calculateTotals,
  effectiveReturns,
  previewReturnMatch,
  rankCustomers,
  rankProducts,
} from '../lib/calc';
import type { ReturnRecord, SaleRecord } from '../types';

function makeSale(overrides: Partial<SaleRecord>): SaleRecord {
  return {
    id: 's1',
    ownerId: 'u1',
    platform: 'facebook',
    customerName: 'Rahim Uddin',
    phone: '01711111111',
    address: 'Mirpur 10, Dhaka',
    productName: 'Cotton Panjabi',
    sellingPrice: 1500,
    profit: 450,
    createdAt: new Date('2026-05-10T08:00:00Z'),
    updatedAt: new Date('2026-05-10T08:00:00Z'),
    revision: 1,
    ...overrides,
  };
}

function makeReturn(overrides: Partial<ReturnRecord>): ReturnRecord {
  return {
    id: 'r1',
    ownerId: 'u1',
    productName: 'Cotton Panjabi',
    customerName: 'Rahim Uddin',
    phone: '01711111111',
    productAmount: 500,
    profitLost: 150,
    reason: 'Wrong size delivered',
    createdAt: new Date('2026-05-10T10:00:00Z'),
    updatedAt: new Date('2026-05-10T10:00:00Z'),
    revision: 1,
    ...overrides,
  };
}

describe('calc.ts — Return Deduction Rule & Calculations', () => {
  it('1) deducts 0 everywhere when a return has no matching saved sale', () => {
    const now = new Date('2026-05-10T12:00:00Z');
    const sales = [
      makeSale({
        id: 's1',
        customerName: 'Rahim Uddin',
        phone: '01711111111',
        productName: 'Cotton Panjabi',
        sellingPrice: 1500,
        profit: 450,
        createdAt: new Date('2026-05-10T04:00:00Z'),
      }),
    ];
    const unmatched = makeReturn({
      id: 'r-unmatched',
      customerName: 'Walk-in Buyer',
      phone: '01999999999',
      productName: 'Different Item',
      productAmount: 1000,
      profitLost: 300,
      createdAt: new Date('2026-05-10T09:00:00Z'),
    });

    const eff = effectiveReturns(sales, [unmatched]);
    expect(eff).toEqual([
      {
        returnId: 'r-unmatched',
        matchedSaleId: null,
        deductedRevenue: 0,
        deductedProfit: 0,
        status: 'not_deducted',
      },
    ]);

    const totals = calculateTotals(sales, [unmatched]);
    expect(totals.grossRevenue).toBe(1500);
    expect(totals.returnedAmount).toBe(0);
    expect(totals.netRevenue).toBe(1500);
    expect(totals.grossProfit).toBe(450);
    expect(totals.returnedProfit).toBe(0);
    expect(totals.netProfit).toBe(450);
    expect(totals.returnsCount).toBe(1);
    expect(totals.deductedReturnsCount).toBe(0);
    expect(totals.notDeductedReturnsCount).toBe(1);

    const month = calculateMonthSummary(sales, [unmatched], now);
    expect(month.netProfit).toBe(450);

    const series = buildTimeSeries(sales, [unmatched], 'week', now);
    expect(series[6].returnedAmount).toBe(0);
    expect(series[6].netRevenue).toBe(1500);
    expect(series[6].netProfit).toBe(450);

    expect(rankCustomers(sales, [unmatched], 'profit')[0].netProfit).toBe(450);
    expect(rankProducts(sales, [unmatched], 'profit')[0].netProfit).toBe(450);
  });

  it('2) matches phone + product ignoring Bangla/English digits, spaces, case, and +8801 vs 01', () => {
    const sales = [
      makeSale({
        id: 's1',
        phone: '+8801711111111',
        productName: '  Cotton   Panjabi ',
        sellingPrice: 1500,
        profit: 450,
      }),
    ];
    const returns = [
      makeReturn({
        id: 'r1',
        phone: '০১৭১১-১১১১১১',
        productName: 'cotton panjabi',
        productAmount: 500,
        profitLost: 150,
      }),
    ];

    const eff = effectiveReturns(sales, returns);
    expect(eff[0]).toEqual({
      returnId: 'r1',
      matchedSaleId: 's1',
      deductedRevenue: 500,
      deductedProfit: 150,
      status: 'deducted',
    });

    const totals = calculateTotals(sales, returns);
    expect(totals.netRevenue).toBe(1000);
    expect(totals.netProfit).toBe(300);
  });

  it('3) handles duplicate sales & multiple returns one-to-one chronologically', () => {
    const sales = [
      makeSale({
        id: 's-old',
        phone: '01711111111',
        productName: 'Cotton Panjabi',
        sellingPrice: 1200,
        profit: 300,
        createdAt: new Date('2026-05-01T08:00:00Z'),
      }),
      makeSale({
        id: 's-new',
        phone: '01711111111',
        productName: 'Cotton Panjabi',
        sellingPrice: 1400,
        profit: 400,
        createdAt: new Date('2026-05-02T08:00:00Z'),
      }),
    ];
    const returns = [
      makeReturn({
        id: 'r3',
        productAmount: 1400,
        profitLost: 400,
        createdAt: new Date('2026-05-05T10:00:00Z'),
      }),
      makeReturn({
        id: 'r1',
        productAmount: 1200,
        profitLost: 300,
        createdAt: new Date('2026-05-03T10:00:00Z'),
      }),
      makeReturn({
        id: 'r2',
        productAmount: 1400,
        profitLost: 400,
        createdAt: new Date('2026-05-04T10:00:00Z'),
      }),
    ];

    const eff = effectiveReturns(sales, returns);
    const byId = new Map(eff.map((e) => [e.returnId, e]));

    expect(byId.get('r1')?.matchedSaleId).toBe('s-old');
    expect(byId.get('r1')?.status).toBe('deducted');

    expect(byId.get('r2')?.matchedSaleId).toBe('s-new');
    expect(byId.get('r2')?.status).toBe('deducted');

    expect(byId.get('r3')?.matchedSaleId).toBeNull();
    expect(byId.get('r3')?.status).toBe('not_deducted');
    expect(byId.get('r3')?.deductedRevenue).toBe(0);
    expect(byId.get('r3')?.deductedProfit).toBe(0);

    const totals = calculateTotals(sales, returns);
    expect(totals.deductedReturnsCount).toBe(2);
    expect(totals.notDeductedReturnsCount).toBe(1);
    expect(totals.netRevenue).toBe(0);
    expect(totals.netProfit).toBe(0);
  });

  it('4) caps deductedRevenue and deductedProfit at the matched sale sellingPrice and profit', () => {
    const sales = [
      makeSale({
        id: 's1',
        sellingPrice: 1000,
        profit: 250,
      }),
    ];
    const returns = [
      makeReturn({
        id: 'r1',
        productAmount: 1800,
        profitLost: 600,
      }),
    ];

    const eff = effectiveReturns(sales, returns);
    expect(eff[0]).toEqual({
      returnId: 'r1',
      matchedSaleId: 's1',
      deductedRevenue: 1000,
      deductedProfit: 250,
      status: 'deducted',
    });

    const totals = calculateTotals(sales, returns);
    expect(totals.netRevenue).toBe(0);
    expect(totals.netProfit).toBe(0);
  });

  it('5) re-evaluates live when an unmatched return is edited or linked to a sale', () => {
    const sales = [
      makeSale({
        id: 's1',
        phone: '01711111111',
        productName: 'Cotton Panjabi',
        sellingPrice: 1500,
        profit: 450,
      }),
    ];
    const initialReturn = makeReturn({
      id: 'r1',
      phone: '01888888888',
      productName: 'Typo Product',
      productAmount: 1500,
      profitLost: 450,
    });

    expect(calculateTotals(sales, [initialReturn]).notDeductedReturnsCount).toBe(1);
    expect(calculateTotals(sales, [initialReturn]).netRevenue).toBe(1500);

    // Live preview after editing via linkedSaleId or fixing phone+product
    const previewViaLink = previewReturnMatch(sales, [initialReturn], {
      ...initialReturn,
      linkedSaleId: 's1',
    });
    expect(previewViaLink.status).toBe('deducted');
    expect(previewViaLink.matchedSaleId).toBe('s1');

    const editedReturn: ReturnRecord = {
      ...initialReturn,
      phone: '01711111111',
      productName: 'cotton panjabi',
    };
    const afterTotals = calculateTotals(sales, [editedReturn]);
    expect(afterTotals.deductedReturnsCount).toBe(1);
    expect(afterTotals.notDeductedReturnsCount).toBe(0);
    expect(afterTotals.netRevenue).toBe(0);
    expect(afterTotals.netProfit).toBe(0);
  });

  it('calculates totals accurately with 2 sales, 1 matching return, and 1 unmatched return without float drift', () => {
    const sales = [
      makeSale({
        id: 's1',
        customerName: 'Rahim Uddin',
        phone: '01711111111',
        productName: 'Cotton Panjabi',
        sellingPrice: 1200.1,
        profit: 300.05,
      }),
      makeSale({
        id: 's2',
        customerName: 'Karim',
        phone: '01822222222',
        productName: 'Linen Shirt',
        sellingPrice: 800.2,
        profit: 200.15,
      }),
    ];
    const returns = [
      makeReturn({
        id: 'r1',
        customerName: 'Rahim Uddin',
        phone: '01711111111',
        productName: 'Cotton Panjabi',
        productAmount: 500.05,
        profitLost: 100.1,
      }),
      makeReturn({
        id: 'r2',
        customerName: 'Unknown',
        phone: '01955555555',
        productName: 'Unrecorded Hat',
        productAmount: 999,
        profitLost: 333,
      }),
    ];

    const totals = calculateTotals(sales, returns);
    expect(totals.grossRevenue).toBe(2000.3);
    expect(totals.returnedAmount).toBe(500.05);
    expect(totals.netRevenue).toBe(1500.25);
    expect(totals.grossProfit).toBe(500.2);
    expect(totals.returnedProfit).toBe(100.1);
    expect(totals.netProfit).toBe(400.1);
    expect(totals.salesCount).toBe(2);
    expect(totals.returnsCount).toBe(2);
    expect(totals.deductedReturnsCount).toBe(1);
    expect(totals.notDeductedReturnsCount).toBe(1);
  });

  it('supports negative profit (loss) in sales and deducts matched month returns in Asia/Dhaka', () => {
    const now = new Date('2026-05-15T12:00:00Z');
    const sales = [
      makeSale({ id: 's1', profit: 500, createdAt: new Date('2026-05-01T10:00:00Z') }),
      makeSale({ id: 's2', profit: -120, createdAt: new Date('2026-05-05T10:00:00Z') }),
      makeSale({ id: 's3', profit: 900, createdAt: new Date('2026-04-20T10:00:00Z') }),
    ];
    const returns = [
      makeReturn({ id: 'r1', profitLost: 80, createdAt: new Date('2026-05-08T10:00:00Z') }),
    ];

    const month = calculateMonthSummary(sales, returns, now);
    expect(month.salesCount).toBe(2);
    expect(month.netProfit).toBe(300);
  });

  it('computes platform gross stats across all 5 platforms', () => {
    const sales = [
      makeSale({ id: 's1', platform: 'tiktok', sellingPrice: 1000, profit: 250 }),
      makeSale({ id: 's2', platform: 'tiktok', sellingPrice: 500, profit: 100 }),
      makeSale({ id: 's3', platform: 'whatsapp', sellingPrice: 700, profit: 200 }),
    ];
    const stats = calculatePlatformStats(sales);
    expect(stats).toHaveLength(5);
    expect(stats.find((p) => p.platform === 'tiktok')).toEqual({
      platform: 'tiktok',
      salesCount: 2,
      revenue: 1500,
      profit: 350,
    });
    expect(stats.find((p) => p.platform === 'instagram')?.salesCount).toBe(0);
  });

  it('builds week/month/year time series deducting matched returns on return date', () => {
    const now = new Date('2026-05-10T10:00:00Z');
    const sales = [
      makeSale({
        id: 's1',
        sellingPrice: 1000,
        profit: 300,
        createdAt: new Date('2026-05-10T04:00:00Z'),
      }),
    ];
    const returns = [
      makeReturn({
        id: 'r1',
        productAmount: 400,
        profitLost: 100,
        createdAt: new Date('2026-05-09T10:00:00Z'),
      }),
    ];

    const week = buildTimeSeries(sales, returns, 'week', now);
    expect(week).toHaveLength(7);
    expect(week[5].returnedAmount).toBe(400);
    expect(week[5].netRevenue).toBe(-400);
    expect(week[6].grossRevenue).toBe(1000);
    expect(week[6].netProfit).toBe(300);

    const month = buildTimeSeries(sales, returns, 'month', now);
    expect(month).toHaveLength(30);

    const year = buildTimeSeries(sales, returns, 'year', now);
    expect(year).toHaveLength(12);
    expect(year[11].netRevenue).toBe(600);
    expect(year[11].netProfit).toBe(200);
  });

  it('ranks best customers and best products subtracting only matched returns and keeping latest spelling', () => {
    const sales = [
      makeSale({
        id: 's1',
        customerName: 'Karim',
        phone: '+8801711111111',
        productName: 'Silk  Saree',
        profit: 500,
        createdAt: new Date('2026-05-01T10:00:00Z'),
      }),
      makeSale({
        id: 's2',
        customerName: 'Karim Mia',
        phone: '01711111111',
        productName: 'silk saree',
        profit: 300,
        createdAt: new Date('2026-05-02T10:00:00Z'),
      }),
      makeSale({
        id: 's3',
        customerName: 'Nadia',
        phone: '01822222222',
        productName: 'Linen Kurti',
        profit: 900,
        createdAt: new Date('2026-05-03T10:00:00Z'),
      }),
    ];
    const returns = [
      makeReturn({
        id: 'r1',
        customerName: 'Nadia',
        phone: '01822222222',
        productName: 'Linen Kurti',
        profitLost: 400,
        createdAt: new Date('2026-05-04T10:00:00Z'),
      }),
      makeReturn({
        id: 'r2',
        customerName: 'Karim',
        phone: '01711111111',
        productName: 'Unrelated Scarf',
        profitLost: 200,
        createdAt: new Date('2026-05-05T10:00:00Z'),
      }),
    ];

    const topCustomersByProfit = rankCustomers(sales, returns, 'profit');
    expect(topCustomersByProfit[0].name).toBe('Karim Mia');
    expect(topCustomersByProfit[0].salesCount).toBe(2);
    expect(topCustomersByProfit[0].netProfit).toBe(800);
    expect(topCustomersByProfit[1].netProfit).toBe(500);

    const topProductsByProfit = rankProducts(sales, returns, 'profit');
    expect(topProductsByProfit[0].name).toBe('silk saree');
    expect(topProductsByProfit[0].salesCount).toBe(2);
    expect(topProductsByProfit[0].netProfit).toBe(800);
  });
});
