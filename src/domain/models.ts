// Modello dati (INSTRUCTION.md §4). Gli importi sono sempre centesimi interi.

export interface Category {
  id: string;
  name: string;
  sortOrder: number;
  /** Colore della tessera in vendita, es. "#1f6f43". */
  color: string;
}

export interface Product {
  id: string;
  categoryId: string | null;
  name: string;
  priceCents: number;
  /** Emoji facoltativa mostrata sulla tessera al posto delle iniziali. */
  emoji: string;
  /** Disegno scelto a mano. Se manca, il disegno si ricava dal nome; "none" = usa emoji o iniziali. */
  art?: string;
  /** I prodotti non si cancellano: si disattivano e spariscono dalla vendita. */
  active: boolean;
  sortOrder: number;
  createdAt: number;
}

export type PaymentMethod = 'CASH' | 'CARD';

export type SaleStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'CANCELED' | 'REFUNDED';

export interface Sale {
  id: string;
  /** Progressivo leggibile, es. "2026-0001". */
  number: string;
  createdAt: number;
  updatedAt: number;
  totalCents: number;
  paymentMethod: PaymentMethod;
  status: SaleStatus;
  /** Motivo dell'ultimo cambio di stato (obbligatorio per annulli e storni). */
  statusReason: string | null;
  cashGivenCents: number | null;
  changeCents: number | null;
  /** Riferimento del pagamento con carta (nella app nativa: lo Stripe PaymentIntent). */
  paymentIntentId: string | null;
  customerEmail: string | null;
  note: string | null;
  operator: string | null;
}

/** Riga di vendita: nome e prezzo sono copiati (snapshot), così il catalogo può cambiare senza toccare lo storico. */
export interface SaleItem {
  id: string;
  saleId: string;
  productId: string | null;
  nameSnapshot: string;
  unitPriceCentsSnapshot: number;
  quantity: number;
  lineTotalCents: number;
  position: number;
}

export interface SaleWithItems {
  sale: Sale;
  items: SaleItem[];
}

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  CASH: 'Contanti',
  CARD: 'Carta',
};

export const SALE_STATUS_LABEL: Record<SaleStatus, string> = {
  PENDING: 'In sospeso',
  COMPLETED: 'Completata',
  FAILED: 'Non riuscita',
  CANCELED: 'Annullata',
  REFUNDED: 'Stornata',
};
