import { describe, expect, it } from 'vitest';
import { CSV_HEADER, salesToCsv } from './csv';
import { makeItem, makeSale, withItems } from './fixtures.test-helpers';
import { parseEuro } from './money';
import { summarize } from './summary';

const rows = [
  withItems(
    makeSale({ id: 'a', number: '2026-0001', totalCents: 2400, cashGivenCents: 5000, changeCents: 2600 }),
    [makeItem('a', 0, 'Panettone artigianale', 1800, 1), makeItem('a', 1, 'Vin brulè', 300, 2)],
  ),
  withItems(
    makeSale({ id: 'b', number: '2026-0002', totalCents: 600, paymentMethod: 'CARD', paymentIntentId: 'pi_demo_1' }),
    [makeItem('b', 0, 'Biscotti "della nonna"; sacchetto', 600, 1)],
  ),
  withItems(
    makeSale({ id: 'c', number: '2026-0003', totalCents: 900, paymentMethod: 'CARD', status: 'FAILED', statusReason: 'Carta rifiutata' }),
    [makeItem('c', 0, 'Candela profumata', 900, 1)],
  ),
];

/** Parser CSV minimale per verificare il risultato (gestisce virgolette e ";"). */
function parse(csv: string): string[][] {
  const out: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const text = csv.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ';') { row.push(field); field = ''; }
    else if (ch === '\r') continue;
    else if (ch === '\n') { row.push(field); out.push(row); row = []; field = ''; }
    else field += ch;
  }
  return out;
}

describe('export CSV', () => {
  const csv = salesToCsv(rows);
  const table = parse(csv);

  it('ha BOM, intestazione e una riga per vendita', () => {
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(table[0]).toEqual(CSV_HEADER);
    expect(table).toHaveLength(4);
    expect(table[1].slice(1, 7)).toEqual(['2026-0001', '2026-12-18', '10:00', 'Contanti', 'Completata', '24,00']);
    expect(table[1][12]).toBe('1x Panettone artigianale (18,00) | 2x Vin brulè (3,00)');
  });

  it('protegge virgolette e punto e virgola nei nomi', () => {
    expect(table[2][12]).toBe('1x Biscotti "della nonna"; sacchetto (6,00)');
  });

  it('i totali del CSV coincidono con quelli a schermo', () => {
    const totalIdx = CSV_HEADER.indexOf('totale');
    const statusIdx = CSV_HEADER.indexOf('stato');
    const fromCsv = table
      .slice(1)
      .filter((r) => r[statusIdx] === 'Completata')
      .reduce((sum, r) => sum + (parseEuro(r[totalIdx]) ?? NaN), 0);
    expect(fromCsv).toBe(summarize(rows.map((r) => r.sale)).totalCents);
  });
});
