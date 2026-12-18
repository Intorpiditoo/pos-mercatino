import { layoutReceipt, type PrintOp } from './lines';
import type { Receipt } from './receipt';

// Renderer testo semplice: usato per l'email (e come riserva se la stampante non va).

function pad(text: string, width: number, align: 'left' | 'center' | 'right'): string {
  if (align === 'left' || text.length >= width) return text.trimEnd();
  const space = width - text.length;
  if (align === 'right') return ' '.repeat(space) + text;
  return (' '.repeat(Math.floor(space / 2)) + text).trimEnd();
}

function opToLines(op: PrintOp, cols: number): string[] {
  switch (op.op) {
    case 'text':
      return [pad(op.text, cols, op.align)];
    case 'rule':
      return ['-'.repeat(cols)];
    case 'blank':
      return [''];
    case 'logo':
    case 'qr':
    case 'feed':
    case 'cut':
      // Immagini e comandi carta non esistono in testo semplice (il link del QR è già una riga di testo).
      return [];
  }
}

export function renderReceiptText(receipt: Receipt): string {
  return layoutReceipt(receipt, { allowDouble: false })
    .flatMap((op) => opToLines(op, receipt.columns))
    .join('\n');
}
