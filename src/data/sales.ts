import { cartTotal, type Cart } from '../domain/cart';
import type { PaymentMethod, Sale, SaleItem, SaleStatus, SaleWithItems } from '../domain/models';
import { formatSaleNumber, transition } from '../domain/sale';
import type { PaymentResult } from '../payment/PaymentProcessor';
import { newId, type PosDatabase } from './db';

export class SaleError extends Error {}

export interface NewSaleInput {
  cart: Cart;
  method: PaymentMethod;
  operator: string | null;
  now?: number;
}

export class SalesRepository {
  private readonly db: PosDatabase;

  constructor(db: PosDatabase) {
    this.db = db;
  }

  /**
   * Scrive la vendita PRIMA del pagamento (stato PENDING), con righe e numero progressivo,
   * in un'unica transazione: se l'app si chiude durante il pagamento, il tentativo resta tracciato.
   */
  async createPending({ cart, method, operator, now = Date.now() }: NewSaleInput): Promise<SaleWithItems> {
    if (cart.lines.length === 0) throw new SaleError('Il carrello è vuoto');
    const total = cartTotal(cart);
    if (total <= 0) throw new SaleError('Il totale deve essere maggiore di zero');

    return this.db.transaction('rw', this.db.sales, this.db.saleItems, this.db.settings, async () => {
      const year = new Date(now).getFullYear();
      const counterKey = `saleCounter:${year}`;
      const counter = ((await this.db.settings.get(counterKey))?.value as number | undefined) ?? 0;
      const next = counter + 1;
      await this.db.settings.put({ key: counterKey, value: next });

      const sale: Sale = {
        id: newId(),
        number: formatSaleNumber(year, next),
        createdAt: now,
        updatedAt: now,
        totalCents: total,
        paymentMethod: method,
        status: 'PENDING',
        statusReason: null,
        cashGivenCents: null,
        changeCents: null,
        paymentIntentId: null,
        customerEmail: null,
        note: cart.note.trim() || null,
        operator: operator?.trim() || null,
      };
      const items: SaleItem[] = cart.lines.map((line, position) => ({
        id: newId(),
        saleId: sale.id,
        productId: line.productId,
        nameSnapshot: line.name,
        unitPriceCentsSnapshot: line.unitCents,
        quantity: line.quantity,
        lineTotalCents: line.unitCents * line.quantity,
        position,
      }));
      await this.db.sales.add(sale);
      await this.db.saleItems.bulkAdd(items);
      return { sale, items };
    });
  }

  /** Registra l'esito del pagamento sulla vendita in sospeso. */
  async finalize(saleId: string, result: PaymentResult, now = Date.now()): Promise<Sale> {
    return this.db.transaction('rw', this.db.sales, async () => {
      const sale = await this.require(saleId);
      let next: Sale;
      if (result.outcome === 'SUCCEEDED') {
        next = {
          ...transition(sale, 'COMPLETED', null, now),
          cashGivenCents: result.cashGivenCents,
          changeCents: result.changeCents,
          paymentIntentId: result.paymentIntentId,
        };
      } else {
        next = transition(sale, result.outcome === 'DECLINED' ? 'FAILED' : 'CANCELED', result.reason, now);
      }
      await this.db.sales.put(next);
      return next;
    });
  }

  /** Annullo, storno o chiusura di una vendita rimasta in sospeso: solo cambi di stato. */
  async changeStatus(saleId: string, to: SaleStatus, reason: string | null, now = Date.now()): Promise<Sale> {
    return this.db.transaction('rw', this.db.sales, async () => {
      const next = transition(await this.require(saleId), to, reason, now);
      await this.db.sales.put(next);
      return next;
    });
  }

  /** L'email del cliente si salva solo se inserita (GDPR: dato facoltativo). */
  async setCustomerEmail(saleId: string, email: string | null): Promise<void> {
    const clean = email?.trim() || null;
    if (clean && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) throw new SaleError('Indirizzo email non valido');
    await this.db.sales.update(saleId, { customerEmail: clean });
  }

  async get(saleId: string): Promise<SaleWithItems | null> {
    const sale = await this.db.sales.get(saleId);
    if (!sale) return null;
    const items = await this.db.saleItems.where('saleId').equals(saleId).sortBy('position');
    return { sale, items };
  }

  /** Tutte le vendite, dalla più recente. */
  async list(): Promise<Sale[]> {
    return this.db.sales.orderBy('createdAt').reverse().toArray();
  }

  async listWithItems(sales: Sale[]): Promise<SaleWithItems[]> {
    const items = await this.db.saleItems.where('saleId').anyOf(sales.map((s) => s.id)).toArray();
    const bySale = new Map<string, SaleItem[]>();
    for (const item of items) bySale.set(item.saleId, [...(bySale.get(item.saleId) ?? []), item]);
    return sales.map((sale) => ({ sale, items: (bySale.get(sale.id) ?? []).sort((a, b) => a.position - b.position) }));
  }

  async listPending(): Promise<Sale[]> {
    return this.db.sales.where('status').equals('PENDING').toArray();
  }

  private async require(saleId: string): Promise<Sale> {
    const sale = await this.db.sales.get(saleId);
    if (!sale) throw new SaleError('Vendita non trovata');
    return sale;
  }
}
