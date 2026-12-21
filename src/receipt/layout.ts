// Schema semi-bloccato dello scontrino (INSTRUCTION.md §6).
// I blocchi hanno un ordine fisso: si possono solo accendere/spegnere e compilare.
// La dicitura "Documento non fiscale" non è configurabile e c'è sempre.

export const NON_FISCAL_NOTICE = 'Documento non fiscale';

export type PaperWidth = 58 | 80;

export interface ReceiptLayoutConfig {
  version: 1;
  paperWidth: PaperWidth;
  logo: { enabled: boolean };
  header: { showAddress: boolean; showWebsite: boolean; showContacts: boolean };
  title: { text: string };
  saleInfo: { showOperator: boolean };
  message: { enabled: boolean; text: string };
  qr: { enabled: boolean; url: string };
  footer: { enabled: boolean; text: string };
  /** Totale in caratteri doppi. */
  largeTotal: boolean;
  /** Righe vuote alla fine, per staccare lo scontrino. */
  feedLines: number;
  /** Taglio carta, se la stampante ha la taglierina. */
  cut: boolean;
}

/** Dati dell'associazione che finiscono nell'intestazione. */
export interface StoreInfo {
  name: string;
  address: string;
  website: string;
  contacts: string;
  operator: string;
  /** Colore principale dell'interfaccia. */
  brandColor: string;
}

export const DEFAULT_LAYOUT: ReceiptLayoutConfig = {
  version: 1,
  paperWidth: 58,
  logo: { enabled: true },
  header: { showAddress: true, showWebsite: true, showContacts: false },
  title: { text: 'Ricevuta' },
  saleInfo: { showOperator: true },
  message: { enabled: true, text: "Grazie! Il ricavato sostiene le attività dell'associazione." },
  qr: { enabled: true, url: 'https://example.org/dona' },
  footer: { enabled: true, text: 'Buone feste!' },
  largeTotal: true,
  feedLines: 3,
  cut: false,
};

export const DEFAULT_STORE: StoreInfo = {
  name: 'Associazione Stella di Natale',
  address: 'Piazza della Fiera 1, 00000 Città',
  website: 'www.example.org',
  contacts: 'info@example.org',
  operator: 'Cassa 1',
  brandColor: '#007a5a',
};

/** Caratteri per riga: 58 mm ≈ 32 caratteri, 80 mm ≈ 48. */
export function columnsFor(width: PaperWidth): number {
  return width === 80 ? 48 : 32;
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function text(value: unknown, fallback: string, max = 200): string {
  return typeof value === 'string' ? value.slice(0, max) : fallback;
}

type Loose = Record<string, unknown> | undefined;

/**
 * Legge una configurazione salvata (JSON) e la porta sempre in uno stato valido:
 * campi mancanti o sbagliati tornano ai default, i valori numerici vengono limitati.
 */
export function parseLayout(json: string | null | undefined): ReceiptLayoutConfig {
  if (!json) return structuredClone(DEFAULT_LAYOUT);
  let raw: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(json);
    if (typeof parsed !== 'object' || parsed === null) return structuredClone(DEFAULT_LAYOUT);
    raw = parsed as Record<string, unknown>;
  } catch {
    return structuredClone(DEFAULT_LAYOUT);
  }
  const d = DEFAULT_LAYOUT;
  const logo = raw.logo as Loose;
  const header = raw.header as Loose;
  const title = raw.title as Loose;
  const saleInfo = raw.saleInfo as Loose;
  const message = raw.message as Loose;
  const qr = raw.qr as Loose;
  const footer = raw.footer as Loose;
  const feed = typeof raw.feedLines === 'number' && Number.isFinite(raw.feedLines) ? Math.round(raw.feedLines) : d.feedLines;

  return {
    version: 1,
    paperWidth: raw.paperWidth === 80 ? 80 : 58,
    logo: { enabled: bool(logo?.enabled, d.logo.enabled) },
    header: {
      showAddress: bool(header?.showAddress, d.header.showAddress),
      showWebsite: bool(header?.showWebsite, d.header.showWebsite),
      showContacts: bool(header?.showContacts, d.header.showContacts),
    },
    title: { text: text(title?.text, d.title.text, 40).trim() || d.title.text },
    saleInfo: { showOperator: bool(saleInfo?.showOperator, d.saleInfo.showOperator) },
    message: { enabled: bool(message?.enabled, d.message.enabled), text: text(message?.text, d.message.text) },
    qr: { enabled: bool(qr?.enabled, d.qr.enabled), url: text(qr?.url, d.qr.url, 300) },
    footer: { enabled: bool(footer?.enabled, d.footer.enabled), text: text(footer?.text, d.footer.text) },
    largeTotal: bool(raw.largeTotal, d.largeTotal),
    feedLines: Math.min(8, Math.max(0, feed)),
    cut: bool(raw.cut, d.cut),
  };
}

export function serializeLayout(config: ReceiptLayoutConfig): string {
  return JSON.stringify(config);
}

/** Elenco dei 9 blocchi, nell'ordine fisso, per la schermata Impostazioni. */
export const RECEIPT_BLOCKS = [
  { n: 1, name: 'Logo', locked: false },
  { n: 2, name: 'Intestazione', locked: false },
  { n: 3, name: 'Titolo e dicitura non fiscale', locked: true },
  { n: 4, name: 'Dati vendita', locked: false },
  { n: 5, name: 'Righe articoli', locked: true },
  { n: 6, name: 'Totali e pagamento', locked: true },
  { n: 7, name: 'Messaggio', locked: false },
  { n: 8, name: 'QR code', locked: false },
  { n: 9, name: 'Piè di pagina', locked: false },
] as const;
