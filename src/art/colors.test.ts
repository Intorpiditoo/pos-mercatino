import { describe, expect, it } from 'vitest';
import { CATEGORY_COLORS, categoryColor, contrast, inkOn, readableOnWhite } from './colors';

describe('colori', () => {
  it('calcola il contrasto WCAG', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 1);
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
  });

  it('sceglie sempre un testo leggibile sul colore dell’app', () => {
    for (const c of ['#007a5a', '#ffd400', '#ffffff', '#000000', '#1f6f43', '#e85d8a']) {
      expect(contrast(inkOn(c), c)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('scurisce i colori chiari quando diventano testo su bianco', () => {
    expect(readableOnWhite('#007a5a')).toBe('#007a5a');
    for (const c of ['#ffd400', '#ffffff', '#8fc9f0']) expect(contrast(readableOnWhite(c), '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });

  it('traduce i colori delle categorie per ogni tema e lascia stare gli altri', () => {
    expect(categoryColor('classico', '#b45309')).toBe('#b45309');
    expect(categoryColor('maglione', '#b45309')).not.toBe('#b45309');
    expect(categoryColor('francobolli', '#b91c1c')).not.toBe('#b91c1c');
    expect(categoryColor('maglione', '#123456')).toBe('#123456');
  });

  it('sui francobolli il testo bianco si legge sempre, anche con colori personalizzati', () => {
    for (const c of [...CATEGORY_COLORS, '#ffd400', '#ffffff', '#123456']) {
      expect(contrast(categoryColor('francobolli', c), '#ffffff')).toBeGreaterThanOrEqual(4.5);
    }
  });
});
