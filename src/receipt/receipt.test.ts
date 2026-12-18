import { describe, expect, it } from 'vitest';
import { DEFAULT_LAYOUT, DEFAULT_STORE, NON_FISCAL_NOTICE, type ReceiptLayoutConfig } from './layout';
import { renderReceiptEscPos } from './escpos';
import { layoutReceipt, twoColumns, wrap } from './lines';
import { toMonochrome } from './monochrome';
import { buildReceipt, sampleSale, type Receipt } from './receipt';
import { renderReceiptText } from './textRenderer';

const now = new Date(2026, 11, 18, 15, 42).getTime();
const { sale, items } = sampleSale(now);

function build(layout: ReceiptLayoutConfig = DEFAULT_LAYOUT, extra: Partial<Parameters<typeof buildReceipt>[0]> = {}): Receipt {
  return buildReceipt({ sale, items, store: DEFAULT_STORE, layout, logo: null, ...extra });
}

const allOff: ReceiptLayoutConfig = {
  ...DEFAULT_LAYOUT,
  logo: { enabled: false },
  header: { showAddress: false, showWebsite: false, showContacts: false },
  saleInfo: { showOperator: false },
  message: { ...DEFAULT_LAYOUT.message, enabled: false },
  qr: { ...DEFAULT_LAYOUT.qr, enabled: false },
  footer: { ...DEFAULT_LAYOUT.footer, enabled: false },
};

describe('a capo e colonne', () => {
  it('va a capo per parole e spezza le parole troppo lunghe', () => {
    expect(wrap('Biscotti di pan di zenzero in sacchetto regalo', 16)).toEqual([
      'Biscotti di pan',
      'di zenzero in',
      'sacchetto regalo',
    ]);
    expect(wrap('abcdefghij', 4)).toEqual(['abcd', 'efgh', 'ij']);
  });

  it('allinea gli importi a destra', () => {
    expect(twoColumns('Vin brulè', '6,00 €', 32)).toEqual(['Vin brulè                 6,00 €']);
    expect(twoColumns('Presepe artigianale in legno di ulivo', '45,00 €', 32)).toEqual([
      'Presepe artigianale in legno di',
      'ulivo                    45,00 €',
    ]);
  });
});

describe('modello ricevuta', () => {
  it('contiene sempre la dicitura non fiscale, anche con tutti i blocchi spenti', () => {
    for (const layout of [DEFAULT_LAYOUT, allOff]) {
      const r = build(layout);
      expect(r.blocks.find((b) => b.kind === 'title')).toMatchObject({ notice: NON_FISCAL_NOTICE });
      expect(renderReceiptText(r)).toContain('Documento non fiscale');
    }
  });

  it('i blocchi spenti non compaiono', () => {
    const kinds = build(allOff).blocks.map((b) => b.kind);
    expect(kinds).toEqual(['header', 'title', 'saleInfo', 'items', 'totals']);
    const text = renderReceiptText(build(allOff));
    expect(text).not.toContain(DEFAULT_STORE.address);
    expect(text).not.toContain('Operatore');
    expect(text).not.toContain('Grazie');
    expect(text).not.toContain('example.org/dona');
  });

  it('mantiene l\'ordine fisso dei 9 blocchi', () => {
    const logo = toMonochrome(new Uint8Array(8 * 2 * 4), 8, 2, { dither: false });
    const kinds = build(DEFAULT_LAYOUT, { logo }).blocks.map((b) => b.kind);
    expect(kinds).toEqual(['logo', 'header', 'title', 'saleInfo', 'items', 'totals', 'message', 'qr', 'footer']);
  });

  it('i totali coincidono con la vendita', () => {
    const r = build();
    const totals = r.blocks.find((b) => b.kind === 'totals');
    const rows = r.blocks.find((b) => b.kind === 'items');
    expect(totals).toMatchObject({ totalCents: sale.totalCents, cashGivenCents: 5000, changeCents: 2600 });
    expect(rows?.kind === 'items' && rows.rows.reduce((s, x) => s + x.lineCents, 0)).toBe(sale.totalCents);
  });

  it('segna le ristampe come copia e le vendite stornate', () => {
    const text = renderReceiptText(
      buildReceipt({ sale: { ...sale, status: 'REFUNDED' }, items, store: DEFAULT_STORE, layout: DEFAULT_LAYOUT, logo: null, copy: true }),
    );
    expect(text).toContain('*** COPIA ***');
    expect(text).toContain('*** VENDITA STORNATA ***');
  });
});

describe('renderer testo (email)', () => {
  it('produce lo scontrino a 32 colonne', () => {
    const text = renderReceiptText(build());
    expect(text).toBe(
      [
        ' Associazione Stella di Natale',
        '  Piazza della Fiera 1, 00000',
        '             Città',
        '        www.example.org',
        '--------------------------------',
        '            RICEVUTA',
        '     Documento non fiscale',
        '--------------------------------',
        'N. 2026-0042    18/12/2026 15:42',
        'Operatore: Cassa 1',
        '--------------------------------',
        'Panettone artigianale    18,00 €',
        'Vin brulè',
        '  2 x 3,00 €              6,00 €',
        '--------------------------------',
        'TOTALE                   24,00 €',
        'Pagamento               Contanti',
        'Contanti ricevuti        50,00 €',
        'Resto                    26,00 €',
        '',
        'Grazie! Il ricavato sostiene le',
        "  attività dell'associazione.",
        '',
        '    https://example.org/dona',
        '',
        '          Buone feste!',
      ].join('\n'),
    );
  });

  it('nessuna riga supera la larghezza della carta', () => {
    const long = { ...sale, note: 'Confezione regalo con biglietto di auguri per la nonna' };
    for (const paperWidth of [58, 80] as const) {
      const r = buildReceipt({ sale: long, items, store: DEFAULT_STORE, layout: { ...DEFAULT_LAYOUT, paperWidth }, logo: null });
      for (const line of renderReceiptText(r).split('\n')) expect(line.length).toBeLessThanOrEqual(r.columns);
    }
  });

  it('con i caratteri doppi titolo e totale stanno in mezza riga', () => {
    for (const op of layoutReceipt(build())) {
      if (op.op === 'text' && op.double) expect(op.text.length).toBeLessThanOrEqual(16);
    }
  });

  it('per la carta mostra il riferimento del pagamento', () => {
    const card = { ...sale, paymentMethod: 'CARD' as const, cashGivenCents: null, changeCents: null, paymentIntentId: 'pi_demo_123' };
    const text = renderReceiptText(buildReceipt({ sale: card, items, store: DEFAULT_STORE, layout: DEFAULT_LAYOUT, logo: null }));
    expect(text).toContain('Carta (contactless)');
    expect(text).toContain('Rif. pi_demo_123');
    expect(text).not.toContain('Resto');
  });
});

describe('renderer ESC/POS', () => {
  it('inizializza, sceglie la code page e chiude con avanzamento carta', () => {
    const bytes = renderReceiptEscPos(build());
    expect([...bytes.slice(0, 5)]).toEqual([0x1b, 0x40, 0x1b, 0x74, 19]);
    const feedAt = bytes.findLastIndex((_, i) => bytes[i] === 0x1b && bytes[i + 1] === 0x64);
    expect(bytes[feedAt + 2]).toBe(DEFAULT_LAYOUT.feedLines);
  });

  it('contiene il QR solo se attivo e il taglio solo se richiesto', () => {
    const has = (bytes: Uint8Array, seq: number[]) =>
      bytes.some((_, i) => seq.every((v, j) => bytes[i + j] === v));
    const qrPrint = [0x1d, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x51, 0x30];
    const cut = [0x1d, 0x56, 0x42, 0x00];
    expect(has(renderReceiptEscPos(build()), qrPrint)).toBe(true);
    expect(has(renderReceiptEscPos(build(allOff)), qrPrint)).toBe(false);
    expect(has(renderReceiptEscPos(build()), cut)).toBe(false);
    expect(has(renderReceiptEscPos(build({ ...DEFAULT_LAYOUT, cut: true })), cut)).toBe(true);
  });
});
