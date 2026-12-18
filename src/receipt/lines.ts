import { formatEuro } from '../domain/money';
import type { MonoBitmap } from './monochrome';
import type { Receipt, ReceiptBlock } from './receipt';

// Impaginazione a caratteri fissi: trasforma il modello Receipt in righe già
// divise e allineate alla larghezza della carta. Anteprima, testo ed ESC/POS
// partono tutti da qui, così quello che si vede a schermo è quello che si stampa.

export type Align = 'left' | 'center' | 'right';

export type PrintOp =
  | { op: 'text'; text: string; align: Align; bold: boolean; double: boolean }
  | { op: 'rule' }
  | { op: 'blank' }
  | { op: 'logo'; bitmap: MonoBitmap }
  | { op: 'qr'; url: string }
  | { op: 'feed'; lines: number }
  | { op: 'cut' };

/** A capo per parole; le parole più lunghe della riga vengono spezzate. Il rientro iniziale resta. */
export function wrap(text: string, width: number): string[] {
  const indent = /^ */.exec(text)?.[0] ?? '';
  if (indent && indent.length < width) {
    return wrap(text.slice(indent.length), width - indent.length).map((l) => indent + l);
  }
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (let word of words) {
    while (word.length > width) {
      if (current) {
        lines.push(current);
        current = '';
      }
      lines.push(word.slice(0, width));
      word = word.slice(width);
    }
    if (!word) continue;
    if (!current) current = word;
    else if (current.length + 1 + word.length <= width) current += ' ' + word;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [''];
}

/** Testo a sinistra e importo a destra sulla stessa riga; se non c'è spazio il testo va a capo. */
export function twoColumns(left: string, right: string, width: number): string[] {
  if (right.length >= width) return [...wrap(left, width), right.slice(0, width)];
  const leftLines = wrap(left, width);
  const last = leftLines[leftLines.length - 1];
  if (last.length + 1 + right.length <= width) {
    leftLines[leftLines.length - 1] = last + ' '.repeat(width - last.length - right.length) + right;
    return leftLines;
  }
  return [...leftLines, ' '.repeat(width - right.length) + right];
}

const text = (t: string, align: Align = 'left', bold = false, double = false): PrintOp => ({
  op: 'text',
  text: t,
  align,
  bold,
  double,
});

function blockOps(block: ReceiptBlock, cols: number, allowDouble: boolean): PrintOp[] {
  switch (block.kind) {
    case 'logo':
      return [{ op: 'logo', bitmap: block.bitmap }];
    case 'header':
      return [
        ...wrap(block.name, cols).map((l) => text(l, 'center', true)),
        ...block.lines.flatMap((line) => wrap(line, cols).map((l) => text(l, 'center'))),
      ];
    case 'title': {
      const ops: PrintOp[] = [{ op: 'rule' }];
      const titleWidth = allowDouble ? Math.floor(cols / 2) : cols;
      ops.push(...wrap(block.text.toUpperCase(), titleWidth).map((l) => text(l, 'center', true, allowDouble)));
      ops.push(text(block.notice, 'center'));
      if (block.copy) ops.push(text('*** COPIA ***', 'center', true));
      ops.push({ op: 'rule' });
      return ops;
    }
    case 'saleInfo': {
      const ops = twoColumns(`N. ${block.number}`, block.dateTime, cols).map((l) => text(l));
      if (block.operator) ops.push(...wrap(`Operatore: ${block.operator}`, cols).map((l) => text(l)));
      if (block.note) ops.push(...wrap(`Nota: ${block.note}`, cols).map((l) => text(l)));
      return ops;
    }
    case 'status':
      return [text(`*** ${block.text} ***`, 'center', true)];
    case 'items': {
      const ops: PrintOp[] = [{ op: 'rule' }];
      for (const row of block.rows) {
        if (row.quantity === 1) {
          ops.push(...twoColumns(row.name, formatEuro(row.lineCents), cols).map((l) => text(l)));
        } else {
          ops.push(...wrap(row.name, cols).map((l) => text(l)));
          ops.push(...twoColumns(`  ${row.quantity} x ${formatEuro(row.unitCents)}`, formatEuro(row.lineCents), cols).map((l) => text(l)));
        }
      }
      ops.push({ op: 'rule' });
      return ops;
    }
    case 'totals': {
      const large = block.large && allowDouble;
      const totalWidth = large ? Math.floor(cols / 2) : cols;
      const ops = twoColumns('TOTALE', formatEuro(block.totalCents), totalWidth).map((l) => text(l, 'left', true, large));
      ops.push(...twoColumns('Pagamento', block.methodLabel, cols).map((l) => text(l)));
      if (block.cashGivenCents !== null) {
        ops.push(...twoColumns('Contanti ricevuti', formatEuro(block.cashGivenCents), cols).map((l) => text(l)));
      }
      if (block.changeCents !== null) {
        ops.push(...twoColumns('Resto', formatEuro(block.changeCents), cols).map((l) => text(l)));
      }
      if (block.paymentRef) ops.push(...wrap(`Rif. ${block.paymentRef}`, cols).map((l) => text(l)));
      return ops;
    }
    case 'message':
      return [{ op: 'blank' }, ...wrap(block.text, cols).map((l) => text(l, 'center'))];
    case 'qr':
      return [{ op: 'blank' }, { op: 'qr', url: block.url }, ...wrap(block.url, cols).map((l) => text(l, 'center'))];
    case 'footer':
      return [{ op: 'blank' }, ...wrap(block.text, cols).map((l) => text(l, 'center'))];
  }
}

/**
 * @param allowDouble false per il testo semplice (email), dove non esistono caratteri doppi:
 *   titolo e totale vengono impaginati a larghezza normale.
 */
export function layoutReceipt(receipt: Receipt, { allowDouble = true } = {}): PrintOp[] {
  const ops = receipt.blocks.flatMap((b) => blockOps(b, receipt.columns, allowDouble));
  if (receipt.feedLines > 0) ops.push({ op: 'feed', lines: receipt.feedLines });
  if (receipt.cut) ops.push({ op: 'cut' });
  return ops;
}
