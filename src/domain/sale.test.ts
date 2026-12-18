import { describe, expect, it } from 'vitest';
import type { Sale } from './models';
import { canTransition, countsInTotals, formatSaleNumber, transition } from './sale';

const base: Sale = {
  id: 's1',
  number: '2026-0001',
  createdAt: 0,
  updatedAt: 0,
  totalCents: 600,
  paymentMethod: 'CARD',
  status: 'PENDING',
  statusReason: null,
  cashGivenCents: null,
  changeCents: null,
  paymentIntentId: null,
  customerEmail: null,
  note: null,
  operator: null,
};

describe('stati della vendita', () => {
  it('ammette solo i passaggi previsti', () => {
    expect(canTransition('PENDING', 'COMPLETED')).toBe(true);
    expect(canTransition('PENDING', 'FAILED')).toBe(true);
    expect(canTransition('COMPLETED', 'REFUNDED')).toBe(true);
    expect(canTransition('FAILED', 'COMPLETED')).toBe(false);
    expect(canTransition('REFUNDED', 'COMPLETED')).toBe(false);
    expect(canTransition('COMPLETED', 'PENDING')).toBe(false);
  });

  it('richiede una motivazione per storni e annulli di vendite incassate', () => {
    const done = transition(base, 'COMPLETED', null, 1);
    expect(() => transition(done, 'REFUNDED', '  ', 2)).toThrow(/motivazione/);
    const refunded = transition(done, 'REFUNDED', 'Prodotto difettoso', 2);
    expect(refunded.status).toBe('REFUNDED');
    expect(refunded.statusReason).toBe('Prodotto difettoso');
    expect(refunded.updatedAt).toBe(2);
  });

  it('non permette di tornare indietro', () => {
    const failed = transition(base, 'FAILED', 'Carta rifiutata', 1);
    expect(() => transition(failed, 'COMPLETED', null, 2)).toThrow(/non consentito/);
  });

  it('conta nei totali solo le vendite completate', () => {
    expect(countsInTotals({ status: 'COMPLETED' })).toBe(true);
    for (const status of ['PENDING', 'FAILED', 'CANCELED', 'REFUNDED'] as const) {
      expect(countsInTotals({ status })).toBe(false);
    }
  });

  it('numera per anno con quattro cifre', () => {
    expect(formatSaleNumber(2026, 1)).toBe('2026-0001');
    expect(formatSaleNumber(2026, 123)).toBe('2026-0123');
    expect(formatSaleNumber(2027, 10000)).toBe('2027-10000');
    expect(() => formatSaleNumber(2026, 0)).toThrow();
  });
});
