import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import {
  addCustomAmount,
  addProduct,
  cartCount,
  cartTotal,
  lineTotal,
  setNote,
  setQuantity,
  type Cart,
} from '../../domain/cart';
import { categoryColor, NEUTRAL_COLOR } from '../../art/colors';
import { resolveArt } from '../../art/drawings';
import { formatAmount, formatEuro } from '../../domain/money';
import type { Category, Product } from '../../domain/models';
import { useApp } from '../appContext';
import { Artwork } from '../art/Artwork';
import { categoryStyle } from '../art/categoryStyle';
import { CartScarf, type ScarfUnit } from '../art/Knit';
import { QuantityPostmark } from '../art/Postmark';
import { Confirm } from '../components/Confirm';
import { Icon } from '../components/Icon';
import { Keypad } from '../components/Keypad';
import { Modal } from '../components/Modal';
import { ScreenHeader } from '../components/ScreenHeader';
import type { AppSettings } from '../hooks';
import { catalog } from '../services';
import { CheckoutDialog } from './CheckoutDialog';

interface Props {
  appSettings: AppSettings;
  cart: Cart;
  updateCart: (fn: (cart: Cart) => Cart) => void;
  clearCart: () => void;
}

export function SaleScreen({ appSettings, cart, updateCart, clearCart }: Props) {
  const { theme } = useApp();
  const categories = useLiveQuery(() => catalog.listCategories(), []);
  const products = useLiveQuery(() => catalog.listSellable(), []);
  const [category, setCategory] = useState<string>('ALL');
  const [query, setQuery] = useState('');
  const [checkout, setCheckout] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const categoryById = useMemo(() => new Map((categories ?? []).map((c) => [c.id, c])), [categories]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (products ?? []).filter(
      (p) => (category === 'ALL' || p.categoryId === category) && (!q || p.name.toLowerCase().includes(q)),
    );
  }, [products, category, query]);

  const quantities = useMemo(() => new Map(cart.lines.map((l) => [l.key, l.quantity])), [cart]);
  const total = cartTotal(cart);
  const count = cartCount(cart);

  const productById = useMemo(() => new Map((products ?? []).map((p) => [p.id, p])), [products]);

  /** Categoria di una riga del carrello: gli importi liberi non ne hanno. */
  const categoryOf = useMemo(() => {
    return (productId: string | null) => categoryById.get(productById.get(productId ?? '')?.categoryId ?? '');
  }, [productById, categoryById]);

  // Una voce per ogni articolo, nell'ordine del carrello: sono le strisce della sciarpa.
  const scarf = useMemo<ScarfUnit[]>(() => {
    if (theme !== 'maglione') return [];
    return cart.lines.flatMap((line) => {
      const c = categoryOf(line.productId);
      // Il colore dice la categoria, il motivo cambia da un prodotto all'altro.
      const pattern = (c?.sortOrder ?? 3) + (productById.get(line.productId ?? '')?.sortOrder ?? 0);
      const unit = { color: categoryColor(theme, c?.color ?? NEUTRAL_COLOR), pattern };
      return Array.from({ length: line.quantity }, () => unit);
    });
  }, [cart.lines, categoryOf, productById, theme]);

  return (
    <div className="sale">
      <section className="sale__products" aria-label="Prodotti">
        <ScreenHeader title={appSettings.store.name}>
          <label className="search">
            <Icon name="search" size={20} />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cerca prodotto" aria-label="Cerca prodotto" />
          </label>
        </ScreenHeader>
        <div className="chip-row chip-row--scroll" role="tablist" aria-label="Categorie">
          <button type="button" role="tab" aria-selected={category === 'ALL'} className={`chip${category === 'ALL' ? ' is-active' : ''}`} onClick={() => setCategory('ALL')}>
            Tutti
          </button>
          {(categories ?? []).map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={category === c.id}
              className={`chip${category === c.id ? ' is-active' : ''}`}
              style={categoryStyle(theme, c.color)}
              onClick={() => setCategory(c.id)}
            >
              <span className="dot" /> {c.name}
            </button>
          ))}
        </div>
        <div className="grid">
          {visible.map((p) => (
            <ProductTile
              key={p.id}
              product={p}
              category={p.categoryId ? categoryById.get(p.categoryId) : undefined}
              quantity={quantities.get(p.id) ?? 0}
              onAdd={() => updateCart((c) => addProduct(c, p))}
            />
          ))}
          <button type="button" className="tile tile--custom" onClick={() => setCustomOpen(true)}>
            <span className="tile__art">
              {theme === 'maglione' ? <Artwork art={{ kind: 'initials', text: '+' }} /> : <Icon name="plus" size={28} />}
            </span>
            <span className="tile__name">Importo libero</span>
            <span className="tile__price">offerte e altro</span>
          </button>
          {products && visible.length === 0 && (
            <p className="empty">Nessun prodotto trovato. Aggiungili dalla sezione Catalogo.</p>
          )}
        </div>
      </section>

      <aside className={`sale__cart${cartOpen ? ' is-open' : ''}`} aria-label="Carrello">
        <header className="cart__header">
          <button type="button" className="icon-button cart__close" onClick={() => setCartOpen(false)} aria-label="Chiudi carrello">
            <Icon name="back" />
          </button>
          <h2>
            Carrello <span className="muted">· {count} {count === 1 ? 'articolo' : 'articoli'}</span>
          </h2>
          {cart.lines.length > 0 && (
            <button type="button" className="link-button" onClick={() => setConfirmClear(true)}>
              Svuota
            </button>
          )}
        </header>

        {cart.lines.length === 0 ? (
          <div className="cart__empty">
            <Icon name="sale" size={40} />
            <p>Tocca un prodotto per aggiungerlo.</p>
          </div>
        ) : (
          <div className="cart__body">
            <ul className="cart__lines">
              {cart.lines.map((line) => (
                <li key={line.key} className="cart-line" style={categoryStyle(theme, categoryOf(line.productId)?.color)}>
                  <div className="cart-line__info">
                    <span className="cart-line__name">{line.name}</span>
                    <span className="muted">{formatEuro(line.unitCents)}</span>
                  </div>
                  <div className="stepper">
                    <button type="button" onClick={() => updateCart((c) => setQuantity(c, line.key, line.quantity - 1))} aria-label={`Togli un ${line.name}`}>
                      <Icon name={line.quantity === 1 ? 'trash' : 'minus'} size={18} />
                    </button>
                    <span aria-label="Quantità">{line.quantity}</span>
                    <button type="button" onClick={() => updateCart((c) => setQuantity(c, line.key, line.quantity + 1))} aria-label={`Aggiungi un ${line.name}`}>
                      <Icon name="plus" size={18} />
                    </button>
                  </div>
                  <span className="cart-line__total">{formatEuro(lineTotal(line))}</span>
                </li>
              ))}
            </ul>
            <CartScarf units={scarf} />
          </div>
        )}

        <footer className="cart__footer">
          <label className="field field--compact">
            <span>Nota (facoltativa)</span>
            <input value={cart.note} onChange={(e) => updateCart((c) => setNote(c, e.target.value))} placeholder="es. confezione regalo" maxLength={120} />
          </label>
          <div className="cart__total">
            <span>Totale</span>
            <strong>{formatEuro(total)}</strong>
          </div>
          <button type="button" className="button button--primary button--xl" disabled={cart.lines.length === 0} onClick={() => setCheckout(true)}>
            Incassa {formatEuro(total)}
          </button>
        </footer>
      </aside>

      <button type="button" className="cart-bar" onClick={() => setCartOpen(true)} disabled={cart.lines.length === 0}>
        <span>
          <Icon name="sale" /> {count} {count === 1 ? 'articolo' : 'articoli'}
        </span>
        <strong>{formatEuro(total)}</strong>
        <span className="cart-bar__cta">Vedi carrello</span>
      </button>

      {checkout && (
        <CheckoutDialog
          cart={cart}
          appSettings={appSettings}
          scarf={scarf}
          onPaid={() => {
            clearCart();
            setCartOpen(false);
          }}
          onClose={() => setCheckout(false)}
        />
      )}
      {customOpen && (
        <CustomAmountDialog
          onAdd={(name, cents) => {
            updateCart((c) => addCustomAmount(c, name, cents, `libero-${Date.now()}`));
            setCustomOpen(false);
          }}
          onClose={() => setCustomOpen(false)}
        />
      )}
      {confirmClear && (
        <Confirm
          title="Svuotare il carrello?"
          confirmLabel="Svuota"
          danger
          onCancel={() => setConfirmClear(false)}
          onConfirm={() => {
            clearCart();
            setConfirmClear(false);
          }}
        >
          <p>Tutti gli articoli verranno tolti. Nessuna vendita viene registrata.</p>
        </Confirm>
      )}
    </div>
  );
}

function ProductTile({ product, category, quantity, onAdd }: { product: Product; category?: Category; quantity: number; onAdd: () => void }) {
  const { theme } = useApp();
  const art = useMemo(() => resolveArt(product), [product]);
  return (
    <button
      type="button"
      className={`tile${quantity > 0 ? ' is-in-cart' : ''}`}
      style={categoryStyle(theme, category?.color)}
      onClick={onAdd}
      aria-label={`${product.name}, ${formatEuro(product.priceCents)}${quantity ? `, ${quantity} nel carrello` : ''}`}
    >
      <span className="tile__art">
        <Artwork art={art} quantity={quantity} />
      </span>
      <span className="tile__name">{product.name}</span>
      <span className="tile__price">
        {formatAmount(product.priceCents)} <small>€</small>
      </span>
      {quantity > 0 && theme === 'classico' && <span className="tile__badge">{quantity}</span>}
      {quantity > 0 && theme === 'francobolli' && <QuantityPostmark key={quantity} quantity={quantity} />}
    </button>
  );
}

function CustomAmountDialog({ onAdd, onClose }: { onAdd: (name: string, cents: number) => void; onClose: () => void }) {
  const [name, setName] = useState('Offerta libera');
  const [cents, setCents] = useState(0);
  return (
    <Modal title="Importo libero" onClose={onClose}>
      <div className="stack">
        <label className="field">
          <span>Descrizione</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
        </label>
        <p className="amount-display">{formatEuro(cents)}</p>
        <Keypad value={cents} onChange={setCents} />
        <button type="button" className="button button--primary button--xl" disabled={cents <= 0} onClick={() => onAdd(name, cents)}>
          <Icon name="plus" /> Aggiungi al carrello
        </button>
      </div>
    </Modal>
  );
}
