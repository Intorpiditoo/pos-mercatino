import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { inkOn, readableOnWhite } from '../art/colors';
import { seedIfEmpty } from '../data/seed';
import { AppContext } from './appContext';
import { FlatDrawing } from './art/FlatDrawing';
import { KnitDefs, KnitField } from './art/Knit';
import { Icon, type IconName } from './components/Icon';
import { ToastProvider } from './components/Toasts';
import { useAppSettings, usePersistentCart, useTab, type AppSettings, type Tab } from './hooks';
import { imageToLogo } from './logo';
import { CatalogScreen } from './screens/CatalogScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { SaleScreen } from './screens/SaleScreen';
import { DEMO_LOGO_URL, PinGate, SettingsScreen } from './screens/SettingsScreen';
import { db } from './services';

const NAV: Array<{ tab: Tab; label: string; icon: IconName }> = [
  { tab: 'vendita', label: 'Vendita', icon: 'sale' },
  { tab: 'catalogo', label: 'Catalogo', icon: 'catalog' },
  { tab: 'storico', label: 'Storico', icon: 'history' },
  { tab: 'impostazioni', label: 'Impostazioni', icon: 'settings' },
];

// Primo avvio: catalogo e storico di esempio, con il logo demo già convertito per la stampa.
// La promessa è unica anche se React monta il componente due volte (StrictMode in sviluppo).
let startup: Promise<void> | null = null;
function initialize(): Promise<void> {
  startup ??= (async () => {
    const seeded = await db.settings.get('seeded');
    if (!seeded?.value) {
      const logo = await imageToLogo(DEMO_LOGO_URL).catch(() => null);
      await seedIfEmpty(db, { logo });
    }
  })();
  return startup;
}

export function App() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    initialize()
      .then(() => setReady(true))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  if (error) {
    return (
      <div className="splash">
        <Icon name="alert" size={40} />
        <p>Impossibile aprire il database locale: {error}</p>
        <p className="muted">Il browser potrebbe essere in navigazione privata o con lo spazio pieno.</p>
      </div>
    );
  }
  if (!ready) return <div className="splash">Caricamento…</div>;
  return (
    <ToastProvider>
      <Shell />
    </ToastProvider>
  );
}

/** Applica tema e colore dell'app alla pagina, prima che venga disegnata. */
function useDocumentTheme({ theme, store }: AppSettings) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    const brand = { '--brand': store.brandColor, '--brand-ink': inkOn(store.brandColor), '--brand-text': readableOnWhite(store.brandColor) };
    for (const [name, value] of Object.entries(brand)) {
      // Il colore scelto dall'associazione vale nel tema classico; gli altri hanno la loro tavolozza.
      if (theme === 'classico') root.style.setProperty(name, value);
      else root.style.removeProperty(name);
    }
    const bar = getComputedStyle(root).getPropertyValue('--rail').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bar);
  }, [theme, store.brandColor]);

  useEffect(() => {
    document.title = `${store.name} · Cassa`;
  }, [store.name]);
}

function Shell() {
  // Si aspetta la lettura delle impostazioni: così il tema giusto c'è già al primo disegno.
  const appSettings = useAppSettings();
  if (!appSettings) return <div className="splash">Caricamento…</div>;
  return <Register appSettings={appSettings} />;
}

function Register({ appSettings }: { appSettings: AppSettings }) {
  const [tab, go] = useTab();
  const [cart, updateCart, clearCart] = usePersistentCart();
  const { theme, store } = appSettings;
  const context = useMemo(() => ({ theme, operator: store.operator }), [theme, store.operator]);
  useDocumentTheme(appSettings);

  return (
    <AppContext value={context}>
      <div className="app">
        {theme === 'maglione' && <KnitDefs />}
        <nav className="nav" aria-label="Sezioni">
          <span className="nav__mark" aria-hidden="true">
            {theme === 'maglione' ? <KnitField art={{ kind: 'drawing', id: 'stella' }} /> : <FlatDrawing id="stella" />}
          </span>
          {NAV.map((n) => (
            <a
              key={n.tab}
              href={`#/${n.tab}`}
              className={`nav__item${tab === n.tab ? ' is-active' : ''}`}
              aria-current={tab === n.tab ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                go(n.tab);
              }}
            >
              <Icon name={n.icon} />
              <span>{n.label}</span>
              {n.tab === 'vendita' && cart.lines.length > 0 && tab !== 'vendita' && <span className="nav__badge">{cart.lines.length}</span>}
            </a>
          ))}
        </nav>

        <main className="main">
          {tab === 'vendita' && <SaleScreen appSettings={appSettings} cart={cart} updateCart={updateCart} clearCart={clearCart} />}
          {tab === 'catalogo' && <CatalogScreen />}
          {tab === 'storico' && <HistoryScreen appSettings={appSettings} />}
          {tab === 'impostazioni' && <ProtectedSettings appSettings={appSettings} />}
        </main>
      </div>
    </AppContext>
  );
}

/** Le Impostazioni chiedono il PIN a ogni ingresso: uscendo dalla scheda il componente si smonta e si richiude. */
function ProtectedSettings({ appSettings }: { appSettings: AppSettings }) {
  const [unlocked, setUnlocked] = useState(false);
  return unlocked ? (
    <SettingsScreen appSettings={appSettings} onLock={() => setUnlocked(false)} />
  ) : (
    <PinGate onUnlock={() => setUnlocked(true)} />
  );
}
