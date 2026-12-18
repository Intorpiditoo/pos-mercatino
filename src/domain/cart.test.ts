import { describe, expect, it } from 'vitest';
import {
  addCustomAmount,
  addProduct,
  cartCount,
  cartTotal,
  emptyCart,
  MAX_QUANTITY,
  parseCart,
  removeLine,
  setNote,
  setQuantity,
} from './cart';

const vinBrule = { id: 'p-vin', name: 'Vin brulè', priceCents: 300 };
const panettone = { id: 'p-pan', name: 'Panettone artigianale', priceCents: 1800 };

describe('carrello', () => {
  it('aggiunge prodotti e somma le quantità dello stesso prodotto', () => {
    let cart = addProduct(emptyCart(), vinBrule);
    cart = addProduct(cart, vinBrule);
    cart = addProduct(cart, panettone);
    expect(cart.lines).toHaveLength(2);
    expect(cart.lines[0].quantity).toBe(2);
    expect(cartCount(cart)).toBe(3);
    expect(cartTotal(cart)).toBe(2400);
  });

  it('cambia quantità e rimuove la riga a zero', () => {
    let cart = addProduct(emptyCart(), vinBrule);
    cart = setQuantity(cart, 'p-vin', 5);
    expect(cartTotal(cart)).toBe(1500);
    cart = setQuantity(cart, 'p-vin', 0);
    expect(cart.lines).toHaveLength(0);
  });

  it('limita la quantità massima e rifiuta quantità non intere', () => {
    const cart = setQuantity(addProduct(emptyCart(), vinBrule), 'p-vin', 5000);
    expect(cart.lines[0].quantity).toBe(MAX_QUANTITY);
    expect(() => setQuantity(cart, 'p-vin', 1.5)).toThrow();
  });

  it('gestisce importi liberi (es. offerte)', () => {
    let cart = addCustomAmount(emptyCart(), 'Offerta libera', 1000, 'libero-1');
    cart = addCustomAmount(cart, '', 250, 'libero-2');
    expect(cart.lines.map((l) => l.name)).toEqual(['Offerta libera', 'Importo libero']);
    expect(cart.lines[0].productId).toBeNull();
    expect(cartTotal(cart)).toBe(1250);
    expect(() => addCustomAmount(cart, 'x', 0, 'libero-3')).toThrow();
  });

  it('rimuove righe e conserva la nota', () => {
    let cart = addProduct(addProduct(emptyCart(), vinBrule), panettone);
    cart = setNote(removeLine(cart, 'p-vin'), 'Confezione regalo');
    expect(cart.lines.map((l) => l.key)).toEqual(['p-pan']);
    expect(cart.note).toBe('Confezione regalo');
  });

  it('non modifica il carrello originale (immutabile)', () => {
    const original = addProduct(emptyCart(), vinBrule);
    addProduct(original, vinBrule);
    expect(original.lines[0].quantity).toBe(1);
  });

  it('ripristina un carrello salvato scartando dati corrotti', () => {
    const saved = JSON.stringify({
      lines: [
        { key: 'p-vin', productId: 'p-vin', name: 'Vin brulè', unitCents: 300, quantity: 2 },
        { key: 'rotto', name: 'X', unitCents: 1.5, quantity: 1 },
      ],
      note: 'ok',
    });
    expect(parseCart(saved)).toEqual({
      lines: [{ key: 'p-vin', productId: 'p-vin', name: 'Vin brulè', unitCents: 300, quantity: 2 }],
      note: 'ok',
    });
    expect(parseCart('{non json')).toEqual(emptyCart());
    expect(parseCart(null)).toEqual(emptyCart());
  });
});
