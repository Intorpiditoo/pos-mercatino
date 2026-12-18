import { assertCents } from './money';
import type { Product } from './models';

// Logica del carrello: funzioni pure, nessun effetto collaterale, facili da testare.

export interface CartLine {
  /** Chiave della riga: l'id del prodotto, oppure "libero-…" per un importo libero. */
  key: string;
  productId: string | null;
  name: string;
  unitCents: number;
  quantity: number;
}

export interface Cart {
  lines: CartLine[];
  note: string;
}

export const MAX_QUANTITY = 999;

export const emptyCart = (): Cart => ({ lines: [], note: '' });

export function addProduct(cart: Cart, product: Pick<Product, 'id' | 'name' | 'priceCents'>): Cart {
  const existing = cart.lines.find((l) => l.key === product.id);
  if (existing) {
    return setQuantity(cart, product.id, existing.quantity + 1);
  }
  assertCents(product.priceCents);
  const line: CartLine = {
    key: product.id,
    productId: product.id,
    name: product.name,
    unitCents: product.priceCents,
    quantity: 1,
  };
  return { ...cart, lines: [...cart.lines, line] };
}

/** Voce senza prodotto in catalogo, es. "Offerta libera". */
export function addCustomAmount(cart: Cart, name: string, cents: number, key: string): Cart {
  assertCents(cents);
  if (cents <= 0) throw new Error("L'importo deve essere maggiore di zero");
  const line: CartLine = {
    key,
    productId: null,
    name: name.trim() || 'Importo libero',
    unitCents: cents,
    quantity: 1,
  };
  return { ...cart, lines: [...cart.lines, line] };
}

/** Quantità 0 o meno = rimozione della riga. */
export function setQuantity(cart: Cart, key: string, quantity: number): Cart {
  if (!Number.isInteger(quantity)) throw new Error('Quantità non valida');
  if (quantity <= 0) return removeLine(cart, key);
  const q = Math.min(quantity, MAX_QUANTITY);
  return { ...cart, lines: cart.lines.map((l) => (l.key === key ? { ...l, quantity: q } : l)) };
}

export function removeLine(cart: Cart, key: string): Cart {
  return { ...cart, lines: cart.lines.filter((l) => l.key !== key) };
}

export function setNote(cart: Cart, note: string): Cart {
  return { ...cart, note };
}

export function lineTotal(line: CartLine): number {
  return line.unitCents * line.quantity;
}

export function cartTotal(cart: Cart): number {
  return cart.lines.reduce((sum, l) => sum + lineTotal(l), 0);
}

export function cartCount(cart: Cart): number {
  return cart.lines.reduce((sum, l) => sum + l.quantity, 0);
}

export function isEmpty(cart: Cart): boolean {
  return cart.lines.length === 0;
}

/** Ripristino sicuro del carrello salvato (es. dopo un riavvio): scarta dati malformati. */
export function parseCart(json: string | null): Cart {
  if (!json) return emptyCart();
  try {
    const raw = JSON.parse(json) as Partial<Cart>;
    const lines = Array.isArray(raw.lines) ? raw.lines : [];
    const valid = lines.filter(
      (l): l is CartLine =>
        typeof l?.key === 'string' &&
        typeof l.name === 'string' &&
        Number.isInteger(l.unitCents) &&
        Number.isInteger(l.quantity) &&
        l.quantity > 0,
    );
    return { lines: valid, note: typeof raw.note === 'string' ? raw.note : '' };
  } catch {
    return emptyCart();
  }
}
