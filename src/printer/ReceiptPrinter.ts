import type { Receipt } from '../receipt/receipt';

// Ogni stampante sta dietro questa interfaccia: la UI chiama print() e gestisce gli errori,
// senza sapere se la ricevuta va al browser, a una stampante Bluetooth o a un finto per i test.

export type PrinterKind = 'browser' | 'bluetooth';

export type PrinterErrorCode = 'NOT_SUPPORTED' | 'NOT_CONNECTED' | 'CONNECTION_FAILED' | 'WRITE_FAILED' | 'CANCELED';

export class PrinterError extends Error {
  readonly code: PrinterErrorCode;

  constructor(code: PrinterErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

export interface ReceiptPrinter {
  readonly kind: PrinterKind;
  readonly label: string;
  print(receipt: Receipt): Promise<void>;
}
