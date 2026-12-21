import { assertCents } from '../domain/money';
import type { Category, Product } from '../domain/models';
import { newId, type PosDatabase } from './db';

export class CatalogError extends Error {}

export type ProductDraft = Omit<Product, 'id' | 'createdAt' | 'sortOrder'> & { id?: string; sortOrder?: number };
export type CategoryDraft = Omit<Category, 'id' | 'sortOrder'> & { id?: string; sortOrder?: number };

export class CatalogRepository {
  private readonly db: PosDatabase;

  constructor(db: PosDatabase) {
    this.db = db;
  }

  listCategories(): Promise<Category[]> {
    return this.db.categories.orderBy('sortOrder').toArray();
  }

  listProducts(): Promise<Product[]> {
    return this.db.products.orderBy('sortOrder').toArray();
  }

  /** Solo i prodotti attivi compaiono nella schermata di vendita. */
  async listSellable(): Promise<Product[]> {
    return (await this.listProducts()).filter((p) => p.active);
  }

  async saveCategory(draft: CategoryDraft): Promise<Category> {
    const name = draft.name.trim();
    if (!name) throw new CatalogError('Il nome della categoria è obbligatorio');
    const sortOrder = draft.sortOrder ?? (await this.db.categories.count());
    const category: Category = { id: draft.id ?? newId(), name, color: draft.color, sortOrder };
    await this.db.categories.put(category);
    return category;
  }

  /** Una categoria si elimina solo se è vuota: i prodotti non restano mai orfani. */
  async deleteCategory(id: string): Promise<void> {
    const used = await this.db.products.where('categoryId').equals(id).count();
    if (used > 0) throw new CatalogError('La categoria contiene prodotti: spostali o disattivali prima');
    await this.db.categories.delete(id);
  }

  async saveProduct(draft: ProductDraft, now = Date.now()): Promise<Product> {
    const name = draft.name.trim();
    if (!name) throw new CatalogError('Il nome del prodotto è obbligatorio');
    assertCents(draft.priceCents);
    if (draft.priceCents <= 0) throw new CatalogError('Il prezzo deve essere maggiore di zero');
    const existing = draft.id ? await this.db.products.get(draft.id) : undefined;
    const product: Product = {
      id: existing?.id ?? draft.id ?? newId(),
      categoryId: draft.categoryId,
      name,
      priceCents: draft.priceCents,
      emoji: draft.emoji.trim(),
      active: draft.active,
      sortOrder: draft.sortOrder ?? existing?.sortOrder ?? (await this.db.products.count()),
      createdAt: existing?.createdAt ?? now,
    };
    if (draft.art) product.art = draft.art;
    await this.db.products.put(product);
    return product;
  }

  /** I prodotti non si eliminano: si disattivano (lo storico continua a citarli). */
  async setProductActive(id: string, active: boolean): Promise<void> {
    const updated = await this.db.products.update(id, { active });
    if (!updated) throw new CatalogError('Prodotto non trovato');
  }
}
