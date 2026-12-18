import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import type { Receipt } from '../receipt/receipt';
import type { ReceiptPrinter } from '../printer/ReceiptPrinter';
import { ReceiptView } from './components/ReceiptView';

/**
 * Stampa dal browser: impagina lo scontrino a 58/80 mm e apre la finestra di stampa del sistema.
 * Funziona con qualunque stampante installata sul dispositivo, comprese le termiche USB.
 */
export class BrowserPrinter implements ReceiptPrinter {
  readonly kind = 'browser' as const;
  readonly label = 'Stampa dal browser';
  private root: Root | null = null;

  async print(receipt: Receipt): Promise<void> {
    let host = document.getElementById('print-root');
    if (!host) {
      host = document.createElement('div');
      host.id = 'print-root';
      document.body.appendChild(host);
    }
    this.root ??= createRoot(host);
    const root = this.root;
    // La dimensione della pagina non si può impostare con un selettore: si aggiorna la regola @page.
    let pageStyle = document.getElementById('print-page-style');
    if (!pageStyle) {
      pageStyle = document.createElement('style');
      pageStyle.id = 'print-page-style';
      document.head.appendChild(pageStyle);
    }
    pageStyle.textContent = `@page { size: ${receipt.paperWidth}mm auto; margin: 0; }`;
    flushSync(() => root.render(<ReceiptView receipt={receipt} className="receipt--print" />));
    window.print();
  }
}
