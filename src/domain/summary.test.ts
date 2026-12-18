import { describe, expect, it } from 'vitest';
import { makeSale } from './fixtures.test-helpers';
import { dayKey, filterSales, groupByDay, NO_FILTER, summarize } from './summary';

const day1 = (h: number) => new Date(2026, 11, 17, h, 0).getTime();
const day2 = (h: number) => new Date(2026, 11, 18, h, 0).getTime();

const sales = [
  makeSale({ id: 'a', createdAt: day1(10), totalCents: 2400, paymentMethod: 'CASH' }),
  makeSale({ id: 'b', createdAt: day1(11), totalCents: 600, paymentMethod: 'CARD' }),
  makeSale({ id: 'c', createdAt: day1(12), totalCents: 900, paymentMethod: 'CARD', status: 'FAILED' }),
  makeSale({ id: 'd', createdAt: day2(9), totalCents: 1800, paymentMethod: 'CARD' }),
  makeSale({ id: 'e', createdAt: day2(16), totalCents: 300, paymentMethod: 'CASH', status: 'REFUNDED' }),
  makeSale({ id: 'f', createdAt: day2(17), totalCents: 350, paymentMethod: 'CASH' }),
];

describe('riepiloghi', () => {
  it('somma solo le vendite completate, separando contanti e carta', () => {
    expect(summarize(sales)).toEqual({
      totalCents: 2400 + 600 + 1800 + 350,
      cashCents: 2400 + 350,
      cardCents: 600 + 1800,
      completedCount: 4,
      otherCount: 2,
    });
  });

  it('raggruppa per giorno dal più recente', () => {
    const groups = groupByDay(sales);
    expect(groups.map((g) => g.day)).toEqual(['2026-12-18', '2026-12-17']);
    expect(groups[0].sales.map((s) => s.id)).toEqual(['f', 'e', 'd']);
    expect(groups[0].summary.totalCents).toBe(2150);
    expect(groups[1].summary.cardCents).toBe(600);
  });

  it('filtra per metodo, stato e intervallo di date', () => {
    expect(filterSales(sales, NO_FILTER)).toHaveLength(6);
    expect(filterSales(sales, { ...NO_FILTER, method: 'CARD' }).map((s) => s.id)).toEqual(['b', 'c', 'd']);
    expect(filterSales(sales, { ...NO_FILTER, status: 'FAILED' }).map((s) => s.id)).toEqual(['c']);
    expect(filterSales(sales, { ...NO_FILTER, from: '2026-12-18' }).map((s) => s.id)).toEqual(['d', 'e', 'f']);
    expect(filterSales(sales, { ...NO_FILTER, to: '2026-12-17' }).map((s) => s.id)).toEqual(['a', 'b', 'c']);
  });

  it('usa il giorno locale', () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59).getTime())).toBe('2026-01-05');
  });
});
