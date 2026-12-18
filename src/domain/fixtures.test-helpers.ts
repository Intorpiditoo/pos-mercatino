import type { Sale, SaleItem, SaleWithItems } from './models';

/** Crea una vendita di prova con valori di default sensati. */
export function makeSale(partial: Partial<Sale> & Pick<Sale, 'id'>): Sale {
  return {
    number: '2026-0001',
    createdAt: new Date(2026, 11, 18, 10, 0).getTime(),
    updatedAt: new Date(2026, 11, 18, 10, 0).getTime(),
    totalCents: 0,
    paymentMethod: 'CASH',
    status: 'COMPLETED',
    statusReason: null,
    cashGivenCents: null,
    changeCents: null,
    paymentIntentId: null,
    customerEmail: null,
    note: null,
    operator: null,
    ...partial,
  };
}

export function makeItem(saleId: string, position: number, name: string, unit: number, qty: number): SaleItem {
  return {
    id: `${saleId}-${position}`,
    saleId,
    productId: null,
    nameSnapshot: name,
    unitPriceCentsSnapshot: unit,
    quantity: qty,
    lineTotalCents: unit * qty,
    position,
  };
}

export function withItems(sale: Sale, items: SaleItem[]): SaleWithItems {
  return { sale, items };
}
