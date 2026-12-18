import type { Sale, SaleStatus } from './models';

// Ciclo di vita di una vendita. Le vendite non si cancellano mai: cambiano solo stato.
//
//   PENDING ──► COMPLETED ──► REFUNDED (storno)
//      │            └───────► CANCELED (annullo)
//      ├──► FAILED   (carta rifiutata, errore)
//      └──► CANCELED (pagamento interrotto)

const TRANSITIONS: Record<SaleStatus, SaleStatus[]> = {
  PENDING: ['COMPLETED', 'FAILED', 'CANCELED'],
  COMPLETED: ['REFUNDED', 'CANCELED'],
  FAILED: [],
  CANCELED: [],
  REFUNDED: [],
};

export function canTransition(from: SaleStatus, to: SaleStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

/** Annullare o stornare una vendita già incassata richiede sempre una motivazione. */
export function requiresReason(from: SaleStatus, to: SaleStatus): boolean {
  return from === 'COMPLETED' && (to === 'REFUNDED' || to === 'CANCELED');
}

export class SaleTransitionError extends Error {}

export function transition(sale: Sale, to: SaleStatus, reason: string | null, now: number): Sale {
  if (!canTransition(sale.status, to)) {
    throw new SaleTransitionError(`Passaggio non consentito: ${sale.status} → ${to}`);
  }
  const cleanReason = reason?.trim() || null;
  if (requiresReason(sale.status, to) && !cleanReason) {
    throw new SaleTransitionError('Serve una motivazione per annullare o stornare una vendita');
  }
  return { ...sale, status: to, statusReason: cleanReason, updatedAt: now };
}

/** Numero progressivo per anno: formatSaleNumber(2026, 7) → "2026-0007". */
export function formatSaleNumber(year: number, counter: number): string {
  if (!Number.isInteger(counter) || counter < 1) throw new Error('Contatore non valido');
  return `${year}-${counter.toString().padStart(4, '0')}`;
}

/** Le vendite che contano nei totali di cassa. */
export function countsInTotals(sale: Pick<Sale, 'status'>): boolean {
  return sale.status === 'COMPLETED';
}
