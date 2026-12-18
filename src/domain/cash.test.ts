import { describe, expect, it } from 'vitest';
import { computeChange, quickCashAmounts } from './cash';

describe('contanti', () => {
  it('calcola il resto', () => {
    expect(computeChange(2400, 5000)).toBe(2600);
    expect(computeChange(2400, 2400)).toBe(0);
    expect(computeChange(2400, 2000)).toBeNull();
  });

  it('propone importo esatto e banconote che coprono il totale', () => {
    expect(quickCashAmounts(2400)).toEqual([2400, 5000, 10000]);
    expect(quickCashAmounts(350)).toEqual([350, 500, 1000, 2000]);
    expect(quickCashAmounts(1000)).toEqual([1000, 2000, 5000, 10000]);
    expect(quickCashAmounts(12345)).toEqual([12345, 15000]);
  });
});
