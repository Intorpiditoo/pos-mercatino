import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState, type ReactNode } from 'react';
import { CATEGORY_COLORS, categoryColor } from '../../art/colors';
import { DRAWINGS, NO_DRAWING, resolveArt } from '../../art/drawings';
import { CatalogError } from '../../data/catalog';
import { formatAmount, formatEuro, parseEuro } from '../../domain/money';
import type { Category, Product } from '../../domain/models';
import { useApp } from '../appContext';
import { Artwork } from '../art/Artwork';
import { categoryStyle } from '../art/categoryStyle';
import { Confirm } from '../components/Confirm';
import { Icon } from '../components/Icon';
import { Modal } from '../components/Modal';
import { ScreenHeader } from '../components/ScreenHeader';
import { useToast } from '../components/toast';
import { catalog } from '../services';

export function CatalogScreen() {
  const { theme } = useApp();
  const categories = useLiveQuery(() => catalog.listCategories(), []);
  const products = useLiveQuery(() => catalog.listProducts(), []);
  const [view, setView] = useState<'products' | 'categories'>('products');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('ALL');
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const toast = useToast();

  const categoryById = useMemo(() => new Map((categories ?? []).map((c) => [c.id, c])), [categories]);
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of products ?? []) if (p.categoryId) m.set(p.categoryId, (m.get(p.categoryId) ?? 0) + 1);
    return m;
  }, [products]);

  const visible = (products ?? []).filter(
    (p) =>
      (category === 'ALL' || p.categoryId === category) && p.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="page">
      <ScreenHeader title="Catalogo">
        <div className="segmented" role="tablist">
          <button type="button" role="tab" aria-selected={view === 'products'} className={view === 'products' ? 'is-active' : ''} onClick={() => setView('products')}>
            Prodotti
          </button>
          <button type="button" role="tab" aria-selected={view === 'categories'} className={view === 'categories' ? 'is-active' : ''} onClick={() => setView('categories')}>
            Categorie
          </button>
        </div>
        {view === 'products' ? (
          <button type="button" className="button button--primary" onClick={() => setEditing('new')}>
            <Icon name="plus" /> Nuovo prodotto
          </button>
        ) : (
          <button type="button" className="button button--primary" onClick={() => setEditingCategory('new')}>
            <Icon name="plus" /> Nuova categoria
          </button>
        )}
      </ScreenHeader>

      {view === 'products' ? (
        <>
          <div className="toolbar">
            <label className="search">
              <Icon name="search" size={20} />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cerca nel catalogo" aria-label="Cerca nel catalogo" />
            </label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filtra per categoria">
              <option value="ALL">Tutte le categorie</option>
              {(categories ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <ul className="list list--cards">
            {visible.map((p) => {
              const cat = p.categoryId ? categoryById.get(p.categoryId) : undefined;
              return (
                <li key={p.id} className={`list-row${p.active ? '' : ' is-inactive'}`}>
                  <span className="thumb" style={categoryStyle(theme, cat?.color)}>
                    <Artwork art={resolveArt(p)} />
                  </span>
                  <div className="list-row__main">
                    <strong>{p.name}</strong>
                    <span className="muted">
                      {cat?.name ?? 'Senza categoria'}
                      {!p.active && ' · disattivato'}
                    </span>
                  </div>
                  <span className="list-row__amount">{formatEuro(p.priceCents)}</span>
                  <label className="switch" title={p.active ? 'In vendita' : 'Non in vendita'}>
                    <input
                      type="checkbox"
                      checked={p.active}
                      onChange={(e) => catalog.setProductActive(p.id, e.target.checked)}
                      aria-label={`${p.name} in vendita`}
                    />
                    <span />
                  </label>
                  <button type="button" className="icon-button" onClick={() => setEditing(p)} aria-label={`Modifica ${p.name}`}>
                    <Icon name="edit" size={18} />
                  </button>
                </li>
              );
            })}
            {products && visible.length === 0 && <li className="empty">Nessun prodotto.</li>}
          </ul>
          <p className="hint">I prodotti non si eliminano: disattivandoli spariscono dalla vendita ma restano nello storico.</p>
        </>
      ) : (
        <ul className="list list--cards">
          {(categories ?? []).map((c) => (
            <li key={c.id} className="list-row">
              <span className="swatch" style={{ background: categoryColor(theme, c.color) }} />
              <div className="list-row__main">
                <strong>{c.name}</strong>
                <span className="muted">{counts.get(c.id) ?? 0} prodotti</span>
              </div>
              <button type="button" className="icon-button" onClick={() => setEditingCategory(c)} aria-label={`Modifica ${c.name}`}>
                <Icon name="edit" size={18} />
              </button>
              <button type="button" className="icon-button" onClick={() => setDeleting(c)} aria-label={`Elimina ${c.name}`}>
                <Icon name="trash" size={18} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <ProductEditor
          product={editing === 'new' ? null : editing}
          categories={categories ?? []}
          onClose={() => setEditing(null)}
          onSaved={(name) => {
            setEditing(null);
            toast(`«${name}» salvato`, 'success');
          }}
        />
      )}
      {editingCategory && (
        <CategoryEditor category={editingCategory === 'new' ? null : editingCategory} onClose={() => setEditingCategory(null)} />
      )}
      {deleting && (
        <Confirm
          title="Eliminare la categoria?"
          confirmLabel="Elimina"
          danger
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            try {
              await catalog.deleteCategory(deleting.id);
              toast('Categoria eliminata', 'success');
            } catch (e) {
              toast(e instanceof Error ? e.message : 'Impossibile eliminare', 'error');
            }
            setDeleting(null);
          }}
        >
          <p>
            «{deleting.name}» verrà eliminata. Si possono eliminare solo le categorie senza prodotti.
          </p>
        </Confirm>
      )}
    </div>
  );
}

function ProductEditor({
  product,
  categories,
  onClose,
  onSaved,
}: {
  product: Product | null;
  categories: Category[];
  onClose: () => void;
  onSaved: (name: string) => void;
}) {
  const [name, setName] = useState(product?.name ?? '');
  const [price, setPrice] = useState(product ? formatAmount(product.priceCents) : '');
  const [categoryId, setCategoryId] = useState<string>(product?.categoryId ?? categories[0]?.id ?? '');
  const [emoji, setEmoji] = useState(product?.emoji ?? '');
  const [art, setArt] = useState<string | undefined>(product?.art);
  const { theme } = useApp();
  const [active, setActive] = useState(product?.active ?? true);
  const [error, setError] = useState<string | null>(null);
  const cents = parseEuro(price);

  async function save() {
    setError(null);
    if (cents === null) {
      setError('Prezzo non valido: usa il formato 3,50');
      return;
    }
    try {
      const saved = await catalog.saveProduct({
        id: product?.id,
        name,
        priceCents: cents,
        categoryId: categoryId || null,
        emoji,
        art,
        active,
      });
      onSaved(saved.name);
    } catch (e) {
      setError(e instanceof CatalogError || e instanceof Error ? e.message : 'Errore');
    }
  }

  return (
    <Modal
      title={product ? 'Modifica prodotto' : 'Nuovo prodotto'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="button button--ghost" onClick={onClose}>
            Annulla
          </button>
          <button type="button" className="button button--primary" onClick={save}>
            Salva
          </button>
        </>
      }
    >
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <label className="field">
          <span>Nome</span>
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
        </label>
        <div className="field-row">
          <label className="field">
            <span>Prezzo (€)</span>
            <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="3,50" aria-invalid={price !== '' && cents === null} />
          </label>
          <label className="field field--small">
            <span>Emoji</span>
            <input
              value={emoji}
              onChange={(e) => {
                setEmoji(e.target.value);
                // Chi scrive un'emoji la vuole vedere: prende il posto del disegno.
                if (e.target.value) setArt(NO_DRAWING);
              }}
              maxLength={4}
              placeholder="🎁"
            />
          </label>
        </div>
        <label className="field">
          <span>Categoria</span>
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">Senza categoria</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="art-picker" style={categoryStyle(theme, categories.find((c) => c.id === categoryId)?.color)}>
          <legend>Disegno</legend>
          <div className="art-picker__options">
            <ArtOption label="Automatico, dal nome" caption="Auto" checked={art === undefined} onSelect={() => setArt(undefined)}>
              <Artwork art={resolveArt({ name, emoji })} />
            </ArtOption>
            <ArtOption label="Emoji o iniziali" caption="Emoji" checked={art === NO_DRAWING} onSelect={() => setArt(NO_DRAWING)}>
              <Artwork art={resolveArt({ name, emoji, art: NO_DRAWING })} />
            </ArtOption>
            {DRAWINGS.map((d) => (
              <ArtOption key={d.id} label={d.label} checked={art === d.id} onSelect={() => setArt(d.id)}>
                <Artwork art={{ kind: 'drawing', id: d.id }} />
              </ArtOption>
            ))}
          </div>
        </fieldset>
        <label className="check">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> In vendita
        </label>
        {cents !== null && <p className="hint">Prezzo salvato: {cents} centesimi ({formatEuro(cents)}).</p>}
        {error && <p className="error-text">{error}</p>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

function ArtOption({ label, caption, checked, onSelect, children }: { label: string; caption?: string; checked: boolean; onSelect: () => void; children: ReactNode }) {
  return (
    <label className={`art-option${checked ? ' is-active' : ''}`} title={label}>
      <input type="radio" name="disegno" checked={checked} onChange={onSelect} aria-label={label} />
      {children}
      {caption && <small>{caption}</small>}
    </label>
  );
}

function CategoryEditor({ category, onClose }: { category: Category | null; onClose: () => void }) {
  const [name, setName] = useState(category?.name ?? '');
  const [color, setColor] = useState(category?.color ?? CATEGORY_COLORS[0]);
  const { theme } = useApp();
  const [error, setError] = useState<string | null>(null);

  async function save() {
    try {
      await catalog.saveCategory({ id: category?.id, name, color, sortOrder: category?.sortOrder });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Errore');
    }
  }

  return (
    <Modal
      title={category ? 'Modifica categoria' : 'Nuova categoria'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="button button--ghost" onClick={onClose}>
            Annulla
          </button>
          <button type="button" className="button button--primary" onClick={save}>
            Salva
          </button>
        </>
      }
    >
      <div className="stack">
        <label className="field">
          <span>Nome</span>
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={30} />
        </label>
        <div className="field">
          <span>Colore</span>
          <div className="swatches">
            {CATEGORY_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={`swatch swatch--button${c === color ? ' is-active' : ''}`}
                style={{ background: categoryColor(theme, c) }}
                onClick={() => setColor(c)}
                aria-label={`Colore ${c}`}
                aria-pressed={c === color}
              />
            ))}
          </div>
        </div>
        {error && <p className="error-text">{error}</p>}
      </div>
    </Modal>
  );
}
