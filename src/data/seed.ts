import { addCustomAmount, addProduct, emptyCart, setQuantity, type Cart } from '../domain/cart';
import type { Category, Product } from '../domain/models';
import { DEFAULT_LAYOUT, DEFAULT_STORE } from '../receipt/layout';
import type { StoredBitmap } from '../receipt/monochrome';
import { createPinRecord, DEMO_PIN } from '../security/pin';
import type { PosDatabase } from './db';
import { SalesRepository } from './sales';
import { SettingsRepository } from './settings';

// Dati di esempio: un catalogo da mercatino e qualche vendita dei giorni scorsi,
// così la demo si può provare subito (Fase 2: "seed di dati demo").

const CATEGORIES: Category[] = [
  { id: 'cat-dolci', name: 'Dolci', sortOrder: 0, color: '#b45309' },
  { id: 'cat-bevande', name: 'Bevande calde', sortOrder: 1, color: '#b91c1c' },
  { id: 'cat-addobbi', name: 'Addobbi', sortOrder: 2, color: '#15803d' },
  { id: 'cat-artigianato', name: 'Artigianato', sortOrder: 3, color: '#1d4ed8' },
  { id: 'cat-lotteria', name: 'Lotteria', sortOrder: 4, color: '#7c3aed' },
];

const PRODUCTS: Array<[string, string, number, string]> = [
  ['cat-dolci', 'Panettone artigianale', 1800, ''],
  ['cat-dolci', 'Pandoro', 1500, '⭐'],
  ['cat-dolci', 'Biscotti di pan di zenzero', 500, '🍪'],
  ['cat-dolci', 'Torrone morbido', 600, ''],
  ['cat-dolci', 'Cantucci (sacchetto)', 450, ''],
  ['cat-bevande', 'Vin brulè', 300, '🍷'],
  ['cat-bevande', 'Cioccolata calda', 350, '☕'],
  ['cat-bevande', 'Tè speziato', 250, '🍵'],
  ['cat-addobbi', 'Pallina in vetro dipinta', 800, ''],
  ['cat-addobbi', 'Ghirlanda per la porta', 2500, '🎄'],
  ['cat-addobbi', 'Stella in feltro', 600, '🌟'],
  ['cat-addobbi', 'Candela profumata', 900, '🕯️'],
  ['cat-artigianato', 'Presepe in legno', 4500, ''],
  ['cat-artigianato', 'Sciarpa fatta a mano', 2000, '🧣'],
  ['cat-artigianato', "Calendario dell'Avvento", 1200, '📅'],
  ['cat-lotteria', 'Biglietto lotteria', 200, '🎟️'],
  ['cat-lotteria', 'Blocchetto 5 biglietti', 800, ''],
];

function buildProducts(now: number): Product[] {
  return PRODUCTS.map(([categoryId, name, priceCents, emoji], i) => ({
    id: `prod-${i + 1}`,
    categoryId,
    name,
    priceCents,
    emoji,
    active: true,
    sortOrder: i,
    createdAt: now,
  }));
}

/** Generatore pseudo-casuale con seme fisso: la storia demo è sempre uguale. */
function random(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

async function seedHistory(db: PosDatabase, products: Product[], now: number) {
  const sales = new SalesRepository(db);
  const rnd = random(2026);
  const today = new Date(now);
  const days = [2, 1]; // l'altro ieri e ieri: oggi lo storico parte con le vendite fatte in demo
  for (const daysAgo of days) {
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - daysAgo, 15, 0).getTime();
    const count = 9 + Math.floor(rnd() * 5);
    let at = start;
    for (let i = 0; i < count; i++) {
      // Orari sempre crescenti, così numero progressivo e ora vanno d'accordo.
      at += Math.floor(((5 * 3600_000) / count) * (0.5 + rnd()));
      let cart: Cart = emptyCart();
      const lines = 1 + Math.floor(rnd() * 3);
      for (let l = 0; l < lines; l++) {
        const p = products[Math.floor(rnd() * products.length)];
        cart = addProduct(cart, p);
        if (rnd() < 0.3) cart = setQuantity(cart, p.id, 2 + Math.floor(rnd() * 2));
      }
      if (rnd() < 0.12) cart = addCustomAmount(cart, 'Offerta libera', 500 * (1 + Math.floor(rnd() * 4)), `libero-${daysAgo}-${i}`);
      const method = rnd() < 0.45 ? 'CARD' : 'CASH';
      const { sale } = await sales.createPending({ cart, method, operator: DEFAULT_STORE.operator, now: at });
      const roll = rnd();
      if (method === 'CARD' && roll < 0.12) {
        await sales.finalize(sale.id, { outcome: 'DECLINED', reason: 'Carta rifiutata (simulazione)' }, at + 20_000);
        continue;
      }
      if (method === 'CASH') {
        const given = Math.ceil(sale.totalCents / 1000) * 1000 + (rnd() < 0.5 ? 0 : 1000);
        await sales.finalize(sale.id, { outcome: 'SUCCEEDED', paymentIntentId: null, cashGivenCents: given, changeCents: given - sale.totalCents }, at + 30_000);
      } else {
        const id = 'pi_demo_' + Math.floor(rnd() * 1e12).toString(16).padStart(10, '0');
        await sales.finalize(sale.id, { outcome: 'SUCCEEDED', paymentIntentId: id, cashGivenCents: null, changeCents: null }, at + 25_000);
      }
      if (roll > 0.95) await sales.changeStatus(sale.id, 'REFUNDED', 'Prodotto rovinato, rimborsato', at + 3600_000);
    }
  }
}

export interface SeedOptions {
  now?: number;
  logo?: StoredBitmap | null;
  withHistory?: boolean;
}

/** Riempie un database vuoto con i dati demo. Non fa nulla se è già stato inizializzato. */
export async function seedIfEmpty(db: PosDatabase, options: SeedOptions = {}): Promise<boolean> {
  const settings = new SettingsRepository(db);
  // Controllo e prenotazione nella stessa transazione: due avvii contemporanei non duplicano i dati.
  const first = await db.transaction('rw', db.settings, async () => {
    if ((await db.settings.get('seeded'))?.value) return false;
    await db.settings.put({ key: 'seeded', value: true });
    return true;
  });
  if (!first) return false;
  const now = options.now ?? Date.now();
  const products = buildProducts(now);
  // crypto.subtle è asincrono e non appartiene a IndexedDB: va calcolato prima della transazione,
  // altrimenti Dexie la chiude in anticipo.
  const pin = await createPinRecord(DEMO_PIN);
  await db.transaction('rw', db.categories, db.products, db.settings, async () => {
    await db.categories.bulkPut(CATEGORIES);
    await db.products.bulkPut(products);
    await settings.saveStore(DEFAULT_STORE);
    await settings.saveLayout(DEFAULT_LAYOUT);
    await settings.saveLogo(options.logo ?? null);
    await settings.savePin(pin);
  });
  if (options.withHistory ?? true) await seedHistory(db, products, now);
  return true;
}

/** Cancella tutto e ricarica i dati demo (dalle Impostazioni, con conferma). */
export async function resetDemo(db: PosDatabase, options: SeedOptions = {}): Promise<void> {
  await db.transaction('rw', [db.categories, db.products, db.sales, db.saleItems, db.settings], async () => {
    await Promise.all([db.categories.clear(), db.products.clear(), db.sales.clear(), db.saleItems.clear(), db.settings.clear()]);
  });
  await seedIfEmpty(db, options);
}
