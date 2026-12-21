import { describe, expect, it } from 'vitest';
import { DRAWINGS } from './drawings';
import { CHARTS, CHART_WIDTH, fieldCells, FIELD_COLS, FIELD_ROWS, GLYPHS, scarfColumns, stripeRows } from './stitches';

describe('schemi a punti maglia', () => {
  it('ogni disegno ha il suo schema, regolare e dentro il campo', () => {
    for (const { id } of DRAWINGS) {
      const chart = CHARTS[id];
      expect(chart, id).toBeDefined();
      expect(chart.length, id).toBeLessThanOrEqual(FIELD_ROWS - 2);
      for (const row of chart) expect([id, row.length]).toEqual([id, CHART_WIDTH]);
      expect(chart.join(''), id).toMatch(/^[.#ow]+$/);
    }
  });

  it('i caratteri hanno tutti 7 righe della stessa larghezza', () => {
    for (const [ch, rows] of Object.entries(GLYPHS)) {
      expect([ch, rows.length]).toEqual([ch, 7]);
      expect(new Set(rows.map((r) => r.length)).size, ch).toBe(1);
    }
  });

  it('il campo mantiene le dimensioni con qualsiasi quantità', () => {
    for (const q of [0, 1, 9, 10, 99, 100, 999]) {
      const cells = fieldCells({ kind: 'drawing', id: 'pandoro' }, q);
      expect(cells).toHaveLength(FIELD_ROWS);
      for (const row of cells) expect(row).toHaveLength(FIELD_COLS);
    }
  });

  it('la quantità si vede per intero anche a tre cifre', () => {
    const ink = (q: number) => fieldCells({ kind: 'drawing', id: 'pandoro' }, q).flat().join('');
    expect(ink(100)).not.toBe(ink(999));
    expect(ink(101)).not.toBe(ink(100));
  });
});

describe('sciarpa del carrello', () => {
  it('le strisce si assottigliano ma la sciarpa non supera mai 36 righe', () => {
    for (let n = 1; n <= 300; n++) {
      const rows = stripeRows(n);
      expect(rows.length).toBeLessThanOrEqual(36);
      expect(rows.reduce((a, r) => a + r.rows, 0)).toBeLessThanOrEqual(36);
    }
  });

  it('una striscia per articolo finché ci stanno', () => {
    expect(stripeRows(1)).toEqual([{ unit: 0, rows: 5 }]);
    expect(stripeRows(5)).toHaveLength(5);
    expect(stripeRows(20)).toHaveLength(20);
  });
});

describe('sciarpa della giornata', () => {
  it('la larghezza segue l’importo e ogni vendita resta visibile', () => {
    const cols = scarfColumns([1000, 3000, 200], 96);
    expect(cols[1]).toBeGreaterThan(cols[0]);
    expect(Math.min(...cols)).toBeGreaterThanOrEqual(2);
  });

  it('riempie la larghezza disponibile, spazi compresi', () => {
    const cols = scarfColumns([1800, 600, 600, 200, 4500], 96);
    expect(cols.reduce((a, b) => a + b, 0) + cols.length - 1).toBe(96);
  });

  it('regge giornate vuote o con tantissime vendite', () => {
    expect(scarfColumns([], 96)).toEqual([]);
    const many = scarfColumns(Array.from({ length: 80 }, () => 300), 96);
    expect(many).toHaveLength(80);
    expect(Math.min(...many)).toBeGreaterThanOrEqual(2);
  });
});
