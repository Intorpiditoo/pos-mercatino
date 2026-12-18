import type { SaleWithItems } from '../domain/models';
import type { PrinterKind, ReceiptPrinter } from '../printer/ReceiptPrinter';
import { buildReceipt, type Receipt } from '../receipt/receipt';
import { renderReceiptText } from '../receipt/textRenderer';
import type { AppSettings } from './hooks';
import { bluetoothPrinter, browserPrinter } from './services';

export function receiptFor(data: SaleWithItems, s: AppSettings, copy = false): Receipt {
  return buildReceipt({ sale: data.sale, items: data.items, store: s.store, layout: s.layout, logo: s.logo, copy });
}

export function printerFor(kind: PrinterKind): ReceiptPrinter {
  return kind === 'bluetooth' ? bluetoothPrinter : browserPrinter;
}

/**
 * Email tramite l'app di posta del dispositivo (equivalente dell'intent di sistema su Android):
 * nessun server e nessuna credenziale nell'app.
 */
export function mailtoLink(receipt: Receipt, saleNumber: string, storeName: string, to: string | null): string {
  const subject = `Ricevuta ${saleNumber} - ${storeName}`;
  const body = renderReceiptText(receipt);
  return `mailto:${encodeURIComponent(to ?? '')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
