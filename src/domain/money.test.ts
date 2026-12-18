import { describe, expect, it } from 'vitest';
import { formatAmount, formatEuro, parseEuro } from './money';

describe('formatEuro', () => {
  it('formatta i centesimi alla italiana', () => {
    expect(formatEuro(0)).toBe('0,00 €');
    expect(formatEuro(5)).toBe('0,05 €');
    expect(formatEuro(350)).toBe('3,50 €');
    expect(formatEuro(123456)).toBe('1.234,56 €');
    expect(formatEuro(-2600)).toBe('-26,00 €');
    expect(formatAmount(1800)).toBe('18,00');
  });

  it('rifiuta importi non interi', () => {
    expect(() => formatEuro(3.5)).toThrow();
  });
});

describe('parseEuro', () => {
  it.each([
    ['3', 300],
    ['3,5', 350],
    ['3,50', 350],
    ['3.50', 350],
    ['0,05', 5],
    ['1.234,56', 123456],
    ['1.234', 123400],
    ['€ 12', 1200],
    [' 20 ', 2000],
  ])('"%s" → %i centesimi', (input, cents) => {
    expect(parseEuro(input)).toBe(cents);
  });

  it.each(['', 'abc', '3,555', '-2', '1,2,3', '3.5.0'])('"%s" non è valido', (input) => {
    expect(parseEuro(input)).toBeNull();
  });

  it('non introduce errori di arrotondamento', () => {
    // Con i numeri decimali 0,1 + 0,2 non fa 0,3: con i centesimi sì.
    expect((parseEuro('0,10') ?? 0) + (parseEuro('0,20') ?? 0)).toBe(30);
    expect(parseEuro('19,99')).toBe(1999);
  });
});
