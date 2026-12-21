import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { emptyCart, parseCart, type Cart } from '../domain/cart';
import { DEFAULT_THEME, type ThemeId } from '../domain/theme';
import { DEFAULT_LAYOUT, DEFAULT_STORE, type ReceiptLayoutConfig, type StoreInfo } from '../receipt/layout';
import { decodeBitmap, type MonoBitmap, type StoredBitmap } from '../receipt/monochrome';
import type { PrinterKind } from '../printer/ReceiptPrinter';
import { settings } from './services';

export type Tab = 'vendita' | 'catalogo' | 'storico' | 'impostazioni';
const TABS: Tab[] = ['vendita', 'catalogo', 'storico', 'impostazioni'];

function readTab(): Tab {
  const hash = window.location.hash.replace(/^#\/?/, '');
  return (TABS as string[]).includes(hash) ? (hash as Tab) : 'vendita';
}

/** Navigazione a schede tramite l'hash dell'indirizzo (funziona anche su GitHub Pages). */
export function useTab(): [Tab, (tab: Tab) => void] {
  const tab = useSyncExternalStore(
    (cb) => {
      window.addEventListener('hashchange', cb);
      return () => window.removeEventListener('hashchange', cb);
    },
    readTab,
  );
  const go = useCallback((t: Tab) => {
    window.location.hash = `/${t}`;
  }, []);
  return [tab, go];
}

const CART_KEY = 'pos-mercatino:carrello';

/** Carrello salvato a ogni modifica: non si perde se si ricarica la pagina o si cambia scheda. */
export function usePersistentCart(): [Cart, (update: (cart: Cart) => Cart) => void, () => void] {
  const [cart, setCart] = useState<Cart>(() => parseCart(localStorage.getItem(CART_KEY)));
  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);
  const update = useCallback((fn: (cart: Cart) => Cart) => setCart((c) => fn(c)), []);
  const clear = useCallback(() => setCart(emptyCart()), []);
  return [cart, update, clear];
}

export interface AppSettings {
  store: StoreInfo;
  layout: ReceiptLayoutConfig;
  logo: MonoBitmap | null;
  storedLogo: StoredBitmap | null;
  printerKind: PrinterKind;
  theme: ThemeId;
}

export function useAppSettings(): AppSettings | undefined {
  return useLiveQuery(async () => {
    const [store, layout, storedLogo, printerKind, theme] = await Promise.all([
      settings.getStore(),
      settings.getLayout(),
      settings.getLogo(),
      settings.getPrinterKind(),
      settings.getTheme(),
    ]);
    let logo: MonoBitmap | null = null;
    try {
      logo = storedLogo ? decodeBitmap(storedLogo) : null;
    } catch {
      logo = null;
    }
    return { store, layout, logo, storedLogo, printerKind, theme };
  });
}

export const FALLBACK_SETTINGS: AppSettings = {
  store: DEFAULT_STORE,
  layout: DEFAULT_LAYOUT,
  logo: null,
  storedLogo: null,
  printerKind: 'browser',
  theme: DEFAULT_THEME,
};

/**
 * Bozza locale salvata con un piccolo ritardo: i campi di testo restano fluidi
 * e il database riceve una scrittura sola quando si smette di digitare.
 */
export function useDraft<T>(source: T | undefined, save: (value: T) => Promise<void>, delay = 400) {
  const [draft, setDraft] = useState<T | undefined>(source);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<T | null>(null);

  // Se i dati cambiano da fuori (es. ripristino di un backup) e non ci sono modifiche in attesa,
  // la bozza si riallinea.
  useEffect(() => {
    if (source !== undefined && pending.current === null) setDraft(source);
  }, [source]);

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (pending.current !== null) {
      void save(pending.current);
      pending.current = null;
    }
  }, [save]);

  useEffect(() => flush, [flush]);

  const update = useCallback(
    (next: T) => {
      setDraft(next);
      pending.current = next;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, delay);
    },
    [delay, flush],
  );

  return [draft, update] as const;
}

export function useOnline(): boolean {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener('online', cb);
      window.addEventListener('offline', cb);
      return () => {
        window.removeEventListener('online', cb);
        window.removeEventListener('offline', cb);
      };
    },
    () => navigator.onLine,
  );
}

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', cb);
      return () => mql.removeEventListener('change', cb);
    },
    () => window.matchMedia(query).matches,
  );
}
