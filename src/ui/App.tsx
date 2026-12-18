import { useEffect, useState } from 'react';
import { seedIfEmpty } from '../data/seed';
import { Icon, type IconName } from './components/Icon';
import { ToastProvider } from './components/Toasts';
import { FALLBACK_SETTINGS, useAppSettings, useOnline, usePersistentCart, useTab, type AppSettings, type Tab } from './hooks';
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

function Shell() {
  const [tab, go] = useTab();
  const appSettings = useAppSettings() ?? FALLBACK_SETTINGS;
  const [cart, updateCart, clearCart] = usePersistentCart();
  const online = useOnline();

  useEffect(() => {
    document.documentElement.style.setProperty('--brand', appSettings.store.brandColor);
    document.title = `${appSettings.store.name} · Cassa`;
  }, [appSettings.store.brandColor, appSettings.store.name]);

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar__brand">
          <span className="topbar__logo">
            <Icon name="star" size={18} />
          </span>
          <span className="topbar__name">{appSettings.store.name}</span>
        </div>
        <div className="topbar__status">
          <span className="pill pill--demo" title="Pagamenti con carta e stampa Bluetooth sono simulati o sperimentali">
            Demo
          </span>
          {!online && (
            <span className="pill pill--warning" title="Contanti, catalogo e storico funzionano anche offline">
              <Icon name="wifiOff" size={14} /> Offline
            </span>
          )}
          <span className="pill" title="Operatore">
            {appSettings.store.operator}
          </span>
        </div>
      </header>

      <nav className="nav" aria-label="Sezioni">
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
