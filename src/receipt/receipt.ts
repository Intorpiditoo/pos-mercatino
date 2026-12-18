import { PAYMENT_METHOD_LABEL, type Sale, type SaleItem } from '../domain/models';
import { columnsFor, NON_FISCAL_NOTICE, type PaperWidth, type ReceiptLayoutConfig, type StoreInfo } from './layout';
import type { MonoBitmap } from './monochrome';

// Un unico modello di ricevuta, costruito da vendita + configurazione.
// Tre renderer lo trasformano: anteprima a schermo (React), testo (email) ed ESC/POS (stampante).

export interface ReceiptRow {
  name: string;
  quantity: number;
  unitCents: number;
  lineCents: number;
}

export type ReceiptBlock =
  | { kind: 'logo'; bitmap: MonoBitmap }
  | { kind: 'header'; name: string; lines: string[] }
  | { kind: 'title'; text: string; notice: typeof NON_FISCAL_NOTICE; copy: boolean }
  | { kind: 'saleInfo'; number: string; dateTime: string; operator: string | null; note: string | null }
  | { kind: 'status'; text: string }
  | { kind: 'items'; rows: ReceiptRow[] }
  | {
      kind: 'totals';
      totalCents: number;
      methodLabel: string;
      cashGivenCents: number | null;
      changeCents: number | null;
      paymentRef: string | null;
      large: boolean;
    }
  | { kind: 'message'; text: string }
  | { kind: 'qr'; url: string }
  | { kind: 'footer'; text: string };

export interface Receipt {
  paperWidth: PaperWidth;
  columns: number;
  blocks: ReceiptBlock[];
  feedLines: number;
  cut: boolean;
}

export interface ReceiptInput {
  sale: Sale;
  items: SaleItem[];
  store: StoreInfo;
  layout: ReceiptLayoutConfig;
  logo: MonoBitmap | null;
  /** Ristampa: la ricevuta riporta "COPIA". */
  copy?: boolean;
}

const STATUS_NOTICE: Partial<Record<Sale['status'], string>> = {
  PENDING: 'PAGAMENTO IN SOSPESO',
  FAILED: 'PAGAMENTO NON RIUSCITO',
  CANCELED: 'VENDITA ANNULLATA',
  REFUNDED: 'VENDITA STORNATA',
};

export function formatDateTime(timestamp: number): string {
  const d = new Date(timestamp);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function buildReceipt({ sale, items, store, layout, logo, copy = false }: ReceiptInput): Receipt {
  const blocks: ReceiptBlock[] = [];

  // 1. Logo
  if (layout.logo.enabled && logo) blocks.push({ kind: 'logo', bitmap: logo });

  // 2. Intestazione: il nome c'è sempre, gli altri campi solo se attivi e compilati.
  const headerLines = [
    layout.header.showAddress ? store.address : '',
    layout.header.showWebsite ? store.website : '',
    layout.header.showContacts ? store.contacts : '',
  ]
    .map((l) => l.trim())
    .filter(Boolean);
  blocks.push({ kind: 'header', name: store.name.trim() || 'Associazione', lines: headerLines });

  // 3. Titolo + dicitura non fiscale (non disattivabile)
  blocks.push({ kind: 'title', text: layout.title.text, notice: NON_FISCAL_NOTICE, copy });

  // 4. Dati vendita
  blocks.push({
    kind: 'saleInfo',
    number: sale.number,
    dateTime: formatDateTime(sale.createdAt),
    operator: layout.saleInfo.showOperator ? sale.operator : null,
    note: sale.note?.trim() || null,
  });

  const notice = STATUS_NOTICE[sale.status];
  if (notice) blocks.push({ kind: 'status', text: notice });

  // 5. Righe (struttura fissa)
  blocks.push({
    kind: 'items',
    rows: [...items]
      .sort((a, b) => a.position - b.position)
      .map((i) => ({
        name: i.nameSnapshot,
        quantity: i.quantity,
        unitCents: i.unitPriceCentsSnapshot,
        lineCents: i.lineTotalCents,
      })),
  });

  // 6. Totali (struttura fissa)
  blocks.push({
    kind: 'totals',
    totalCents: sale.totalCents,
    methodLabel: sale.paymentMethod === 'CARD' ? `${PAYMENT_METHOD_LABEL.CARD} (contactless)` : PAYMENT_METHOD_LABEL.CASH,
    cashGivenCents: sale.paymentMethod === 'CASH' ? sale.cashGivenCents : null,
    changeCents: sale.paymentMethod === 'CASH' ? sale.changeCents : null,
    paymentRef: sale.paymentMethod === 'CARD' ? sale.paymentIntentId : null,
    large: layout.largeTotal,
  });

  // 7-9. Blocchi facoltativi
  if (layout.message.enabled && layout.message.text.trim()) blocks.push({ kind: 'message', text: layout.message.text.trim() });
  if (layout.qr.enabled && layout.qr.url.trim()) blocks.push({ kind: 'qr', url: layout.qr.url.trim() });
  if (layout.footer.enabled && layout.footer.text.trim()) blocks.push({ kind: 'footer', text: layout.footer.text.trim() });

  return {
    paperWidth: layout.paperWidth,
    columns: columnsFor(layout.paperWidth),
    blocks,
    feedLines: layout.feedLines,
    cut: layout.cut,
  };
}

/** Vendita di esempio per l'anteprima nelle Impostazioni. */
export function sampleSale(now: number): { sale: Sale; items: SaleItem[] } {
  const sale: Sale = {
    id: 'anteprima',
    number: `${new Date(now).getFullYear()}-0042`,
    createdAt: now,
    updatedAt: now,
    totalCents: 2400,
    paymentMethod: 'CASH',
    status: 'COMPLETED',
    statusReason: null,
    cashGivenCents: 5000,
    changeCents: 2600,
    paymentIntentId: null,
    customerEmail: null,
    note: null,
    operator: 'Cassa 1',
  };
  const item = (position: number, name: string, unit: number, quantity: number): SaleItem => ({
    id: `anteprima-${position}`,
    saleId: sale.id,
    productId: null,
    nameSnapshot: name,
    unitPriceCentsSnapshot: unit,
    quantity,
    lineTotalCents: unit * quantity,
    position,
  });
  return { sale, items: [item(0, 'Panettone artigianale', 1800, 1), item(1, 'Vin brulè', 300, 2)] };
}
