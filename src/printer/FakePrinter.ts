import { renderReceiptEscPos } from '../receipt/escpos';
import type { Receipt } from '../receipt/receipt';
import { PrinterError, type ReceiptPrinter } from './ReceiptPrinter';

/** Stampante finta per i test: registra i byte ESC/POS che avrebbe inviato. */
export class FakePrinter implements ReceiptPrinter {
  readonly kind = 'bluetooth' as const;
  readonly label = 'Stampante di prova';
  readonly jobs: Uint8Array[] = [];
  failNext: PrinterError | null = null;

  async print(receipt: Receipt): Promise<void> {
    if (this.failNext) {
      const error = this.failNext;
      this.failNext = null;
      throw error;
    }
    this.jobs.push(renderReceiptEscPos(receipt));
  }
}
