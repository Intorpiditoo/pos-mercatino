import Dexie, { type EntityTable } from 'dexie';
import type { Category, Product, Sale, SaleItem } from '../domain/models';

// Database locale nel browser (IndexedDB tramite Dexie): è l'equivalente di Room nell'app Android.
// Funziona offline e i dati restano sul dispositivo.

export interface SettingRow {
  key: string;
  value: unknown;
}

export class PosDatabase extends Dexie {
  declare categories: EntityTable<Category, 'id'>;
  declare products: EntityTable<Product, 'id'>;
  declare sales: EntityTable<Sale, 'id'>;
  declare saleItems: EntityTable<SaleItem, 'id'>;
  declare settings: EntityTable<SettingRow, 'key'>;

  constructor(name = 'pos-mercatino') {
    super(name);
    this.version(1).stores({
      categories: 'id, sortOrder',
      products: 'id, categoryId, sortOrder',
      sales: 'id, &number, createdAt, status, paymentMethod',
      saleItems: 'id, saleId',
      settings: 'key',
    });
  }
}

export function newId(): string {
  return crypto.randomUUID();
}
