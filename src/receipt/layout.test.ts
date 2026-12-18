import { describe, expect, it } from 'vitest';
import { columnsFor, DEFAULT_LAYOUT, parseLayout, serializeLayout } from './layout';

describe('configurazione del layout', () => {
  it('serializza e rilegge senza perdite', () => {
    const custom = {
      ...DEFAULT_LAYOUT,
      paperWidth: 80 as const,
      qr: { enabled: false, url: 'https://example.org' },
      feedLines: 5,
    };
    expect(parseLayout(serializeLayout(custom))).toEqual(custom);
  });

  it('usa i default se il JSON manca o è rotto', () => {
    expect(parseLayout(null)).toEqual(DEFAULT_LAYOUT);
    expect(parseLayout('{rotto')).toEqual(DEFAULT_LAYOUT);
    expect(parseLayout('42')).toEqual(DEFAULT_LAYOUT);
  });

  it('corregge valori fuori schema', () => {
    const cfg = parseLayout(
      JSON.stringify({ paperWidth: 110, feedLines: 99, title: { text: '   ' }, logo: { enabled: 'sì' }, nonFiscal: false }),
    );
    expect(cfg.paperWidth).toBe(58);
    expect(cfg.feedLines).toBe(8);
    expect(cfg.title.text).toBe('Ricevuta');
    expect(cfg.logo.enabled).toBe(DEFAULT_LAYOUT.logo.enabled);
    // Non esiste un modo per spegnere la dicitura non fiscale: il campo viene ignorato.
    expect(cfg).not.toHaveProperty('nonFiscal');
  });

  it('calcola i caratteri per riga', () => {
    expect(columnsFor(58)).toBe(32);
    expect(columnsFor(80)).toBe(48);
  });
});
