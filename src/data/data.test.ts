import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { addCustomAmount, addProduct, emptyCart, setNote, setQuantity } from '../domain/cart';
import { salesToCsv } from '../domain/csv';
import { parseEuro } from '../domain/money';
import { summarize } from '../domain/summary';
import { DEFAULT_LAYOUT } from '../receipt/layout';
import { verifyPin } from '../security/pin';
import { exportBackup, importBackup } from './backup';
import { CatalogError, CatalogRepository } from './catalog';
import { PosDatabase } from './db';
import { SalesRepository } from './sales';
import { resetDemo, seedIfEmpty } from './seed';
import { SettingsRepository } from './settings';

let db: PosDatabase;
let n = 0;

beforeEach(async () => {
  db = new PosDatabase(`test-${n++}`);
  await db.open();
});

afterEach(async () => {
  await db.delete();
});

const vin = { id: 'p-vin', name: 'Vin brulè', priceCents: 300 };
const panettone = { id: 'p-pan', name: 'Panettone artigianale', priceCents: 1800 };

describe('vendite nel database', () => {
  it('salva la vendita in sospeso PRIMA del pagamento, con righe e numero', async () => {
    const sales = new SalesRepository(db);
    const cart = setNote(setQuantity(addProduct(addProduct(emptyCart(), panettone), vin), 'p-vin', 2), ' Regalo ');
    const { sale, items } = await sales.createPending({ cart, method: 'CASH', operator: 'Cassa 1', now: new Date(2026, 11, 18).getTime() });

    expect(sale).toMatchObject({ number: '2026-0001', status: 'PENDING', totalCents: 2400, note: 'Regalo' });
    expect(items.map((i) => [i.nameSnapshot, i.quantity, i.lineTotalCents])).toEqual([
      ['Panettone artigianale', 1, 1800],
      ['Vin brulè', 2, 600],
    ]);
    expect((await sales.get(sale.id))?.sale.status).toBe('PENDING');
    expect(await sales.listPending()).toHaveLength(1);
  });

  it('numera in progressione e riparte ogni anno', async () => {
    const sales = new SalesRepository(db);
    const cart = addProduct(emptyCart(), vin);
    const a = await sales.createPending({ cart, method: 'CASH', operator: null, now: new Date(2026, 11, 31).getTime() });
    const b = await sales.createPending({ cart, method: 'CARD', operator: null, now: new Date(2026, 11, 31).getTime() });
    const c = await sales.createPending({ cart, method: 'CASH', operator: null, now: new Date(2027, 0, 1).getTime() });
    expect([a.sale.number, b.sale.number, c.sale.number]).toEqual(['2026-0001', '2026-0002', '2027-0001']);
  });

  it("registra l'esito: riuscito, rifiutato e annullato restano tutti nello storico", async () => {
    const sales = new SalesRepository(db);
    const cart = addProduct(emptyCart(), vin);
    const ok = await sales.createPending({ cart, method: 'CASH', operator: null });
    const ko = await sales.createPending({ cart, method: 'CARD', operator: null });
    const stop = await sales.createPending({ cart, method: 'CARD', operator: null });

    await sales.finalize(ok.sale.id, { outcome: 'SUCCEEDED', paymentIntentId: null, cashGivenCents: 500, changeCents: 200 });
    await sales.finalize(ko.sale.id, { outcome: 'DECLINED', reason: 'Carta rifiutata' });
    await sales.finalize(stop.sale.id, { outcome: 'CANCELED', reason: 'Annullato' });

    const all = await sales.list();
    expect(all).toHaveLength(3);
    expect(Object.fromEntries(all.map((s) => [s.id, s.status]))).toEqual({
      [ok.sale.id]: 'COMPLETED',
      [ko.sale.id]: 'FAILED',
      [stop.sale.id]: 'CANCELED',
    });
    expect((await sales.get(ok.sale.id))?.sale).toMatchObject({ cashGivenCents: 500, changeCents: 200 });
    expect((await sales.get(ko.sale.id))?.sale.statusReason).toBe('Carta rifiutata');
  });

  it('non offre modi per cancellare le vendite, solo cambi di stato', async () => {
    const sales = new SalesRepository(db);
    const { sale } = await sales.createPending({ cart: addProduct(emptyCart(), vin), method: 'CASH', operator: null });
    await sales.finalize(sale.id, { outcome: 'SUCCEEDED', paymentIntentId: null, cashGivenCents: 300, changeCents: 0 });
    await expect(sales.changeStatus(sale.id, 'REFUNDED', '')).rejects.toThrow(/motivazione/);
    await sales.changeStatus(sale.id, 'REFUNDED', 'Reso');
    expect((await sales.get(sale.id))?.sale.status).toBe('REFUNDED');
    expect('delete' in sales).toBe(false);
  });

  it("salva l'email del cliente solo se valida", async () => {
    const sales = new SalesRepository(db);
    const { sale } = await sales.createPending({ cart: addCustomAmount(emptyCart(), 'Offerta', 1000, 'l1'), method: 'CASH', operator: null });
    await expect(sales.setCustomerEmail(sale.id, 'non-una-email')).rejects.toThrow();
    await sales.setCustomerEmail(sale.id, ' mario@example.org ');
    expect((await sales.get(sale.id))?.sale.customerEmail).toBe('mario@example.org');
  });
});

describe('catalogo', () => {
  it('valida i prodotti e li disattiva invece di cancellarli', async () => {
    const catalog = new CatalogRepository(db);
    const cat = await catalog.saveCategory({ name: 'Dolci', color: '#b45309' });
    await expect(catalog.saveProduct({ name: ' ', priceCents: 100, categoryId: cat.id, emoji: '', active: true })).rejects.toThrow(CatalogError);
    await expect(catalog.saveProduct({ name: 'Torrone', priceCents: 0, categoryId: cat.id, emoji: '', active: true })).rejects.toThrow(CatalogError);
    const p = await catalog.saveProduct({ name: 'Torrone', priceCents: 600, categoryId: cat.id, emoji: '', active: true });
    await catalog.setProductActive(p.id, false);
    expect(await catalog.listSellable()).toEqual([]);
    expect(await catalog.listProducts()).toHaveLength(1);
    await expect(catalog.deleteCategory(cat.id)).rejects.toThrow(/contiene prodotti/);
  });

  it('modificare il prezzo non cambia le vendite passate (snapshot)', async () => {
    const catalog = new CatalogRepository(db);
    const sales = new SalesRepository(db);
    const p = await catalog.saveProduct({ name: 'Vin brulè', priceCents: 300, categoryId: null, emoji: '', active: true });
    const { sale } = await sales.createPending({ cart: addProduct(emptyCart(), p), method: 'CASH', operator: null });
    await catalog.saveProduct({ ...p, priceCents: 400, name: 'Vin brulè grande' });
    const saved = await sales.get(sale.id);
    expect(saved?.items[0]).toMatchObject({ nameSnapshot: 'Vin brulè', unitPriceCentsSnapshot: 300 });
    expect((await catalog.listProducts())[0].createdAt).toBe(p.createdAt);
  });
});

describe('dati demo, impostazioni e backup', () => {
  it('carica il catalogo, il PIN demo e uno storico coerente', async () => {
    const now = new Date(2026, 11, 18, 12, 0).getTime();
    expect(await seedIfEmpty(db, { now })).toBe(true);
    expect(await seedIfEmpty(db, { now })).toBe(false);

    const settings = new SettingsRepository(db);
    const pin = await settings.getPin();
    expect(pin && (await verifyPin('1234', pin))).toBe(true);
    expect(await settings.getLayout()).toEqual(DEFAULT_LAYOUT);

    const sales = new SalesRepository(db);
    const all = await sales.list();
    expect(all.length).toBeGreaterThan(15);
    expect(all.every((s) => s.status !== 'PENDING')).toBe(true);
    expect(all.some((s) => s.status === 'FAILED')).toBe(true);
    // Il CSV di tutto lo storico torna con i totali calcolati.
    const csv = salesToCsv(await sales.listWithItems(all));
    const completedTotal = csv
      .trim()
      .split('\r\n')
      .slice(1)
      .map((line) => line.split(';'))
      .filter((f) => f[5] === 'Completata')
      .reduce((sum, f) => sum + (parseEuro(f[6]) ?? NaN), 0);
    expect(completedTotal).toBe(summarize(all).totalCents);
  });

  it('ricorda il tema scelto, anche nel backup, e parte dal classico', async () => {
    const settings = new SettingsRepository(db);
    expect(await settings.getTheme()).toBe('classico');
    await settings.saveTheme('maglione');
    expect(await settings.getTheme()).toBe('maglione');

    const backup = JSON.stringify(await exportBackup(db));
    await settings.saveTheme('classico');
    await importBackup(db, backup);
    expect(await settings.getTheme()).toBe('maglione');

    await db.settings.put({ key: 'theme', value: 'sconosciuto' });
    expect(await settings.getTheme()).toBe('classico');
  });

  it('salva il disegno scelto per un prodotto e lo mantiene nelle modifiche', async () => {
    const catalog = new CatalogRepository(db);
    const draft = { name: 'Sapone', priceCents: 500, categoryId: null, emoji: '', active: true };
    const p = await catalog.saveProduct({ ...draft, art: 'regalo' });
    expect(p.art).toBe('regalo');
    await catalog.setProductActive(p.id, false);
    expect((await catalog.listProducts())[0].art).toBe('regalo');
    expect((await catalog.saveProduct({ ...draft, id: p.id })).art).toBeUndefined();
  });

  it('esporta e ripristina tutto il database', async () => {
    await seedIfEmpty(db, { now: new Date(2026, 11, 18).getTime() });
    const backup = await exportBackup(db);
    const count = await db.sales.count();

    await resetDemo(db, { withHistory: false });
    expect(await db.sales.count()).toBe(0);

    await importBackup(db, JSON.stringify(backup));
    expect(await db.sales.count()).toBe(count);
    await expect(importBackup(db, '{"app":"altro"}')).rejects.toThrow(/non è un backup/);
    expect(await db.sales.count()).toBe(count);
  });
});

describe('avvio', () => {
  it('due inizializzazioni contemporanee non duplicano i dati demo', async () => {
    const now = new Date(2026, 11, 18, 12, 0).getTime();
    const results = await Promise.all([seedIfEmpty(db, { now }), seedIfEmpty(db, { now })]);
    expect(results.filter(Boolean)).toHaveLength(1);
    const all = await new SalesRepository(db).list();
    expect(new Set(all.map((s) => s.createdAt)).size).toBe(all.length);
  });
});
