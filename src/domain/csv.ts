import { formatAmount } from './money';
import { PAYMENT_METHOD_LABEL, SALE_STATUS_LABEL, type SaleWithItems } from './models';

// Export CSV per la rendicontazione: separatore ";" e virgola decimale,
// così Excel in italiano lo apre già diviso in colonne.

export const CSV_HEADER = [
  'id',
  'numero',
  'data',
  'ora',
  'metodo',
  'stato',
  'totale',
  'contanti_ricevuti',
  'resto',
  'riferimento_pagamento',
  'operatore',
  'motivazione',
  'righe',
];

function escapeField(value: string): string {
  if (/[";\r\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function saleToCsvRow({ sale, items }: SaleWithItems): string[] {
  const d = new Date(sale.createdAt);
  const righe = [...items]
    .sort((a, b) => a.position - b.position)
    .map((i) => `${i.quantity}x ${i.nameSnapshot} (${formatAmount(i.unitPriceCentsSnapshot)})`)
    .join(' | ');
  return [
    sale.id,
    sale.number,
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    `${pad(d.getHours())}:${pad(d.getMinutes())}`,
    PAYMENT_METHOD_LABEL[sale.paymentMethod],
    SALE_STATUS_LABEL[sale.status],
    formatAmount(sale.totalCents),
    sale.cashGivenCents === null ? '' : formatAmount(sale.cashGivenCents),
    sale.changeCents === null ? '' : formatAmount(sale.changeCents),
    sale.paymentIntentId ?? '',
    sale.operator ?? '',
    sale.statusReason ?? '',
    righe,
  ];
}

/** CSV completo, con BOM UTF-8 per far leggere bene accenti e "€" a Excel. */
export function salesToCsv(rows: SaleWithItems[]): string {
  const lines = [CSV_HEADER, ...rows.map(saleToCsvRow)].map((fields) => fields.map(escapeField).join(';'));
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}
