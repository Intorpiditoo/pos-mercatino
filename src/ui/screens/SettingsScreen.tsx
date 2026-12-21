import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { exportBackup, importBackup } from '../../data/backup';
import { resetDemo } from '../../data/seed';
import { THEMES, type ThemeId } from '../../domain/theme';
import { isWebBluetoothAvailable } from '../../printer/BluetoothPrinter';
import { PrinterError, type PrinterKind } from '../../printer/ReceiptPrinter';
import { NON_FISCAL_NOTICE, RECEIPT_BLOCKS, type ReceiptLayoutConfig, type StoreInfo } from '../../receipt/layout';
import { decodeBitmap } from '../../receipt/monochrome';
import { buildReceipt, sampleSale } from '../../receipt/receipt';
import { createPinRecord, isValidPin, verifyPin } from '../../security/pin';
import { Artwork } from '../art/Artwork';
import { categoryStyle } from '../art/categoryStyle';
import { KnitDefs } from '../art/Knit';
import { Confirm } from '../components/Confirm';
import { Icon } from '../components/Icon';
import { ReceiptView } from '../components/ReceiptView';
import { ScreenHeader } from '../components/ScreenHeader';
import { useToast } from '../components/toast';
import { useDraft, type AppSettings } from '../hooks';
import { imageToLogo } from '../logo';
import { printerFor } from '../receiptActions';
import { bluetoothPrinter, db, sales, settings } from '../services';
import { downloadFile, exportCsv } from '../files';

const saveStore = (s: StoreInfo) => settings.saveStore(s);
const saveLayout = (l: ReceiptLayoutConfig) => settings.saveLayout(l);

export const DEMO_LOGO_URL = `${import.meta.env.BASE_URL}logo-demo.svg`;

// ───────────────────────── PIN ─────────────────────────

export function PinGate({ onUnlock }: { onUnlock: () => void }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  async function tryPin(value: string) {
    const record = await settings.getPin();
    if (record && (await verifyPin(value, record))) onUnlock();
    else {
      setError(true);
      setPin('');
    }
  }

  function press(digit: string) {
    const next = (pin + digit).slice(0, 6);
    setError(false);
    setPin(next);
    if (next.length >= 4) void verifyIfComplete(next);
  }

  // Il PIN può avere 4-6 cifre: si prova appena se ne digitano 4 e a ogni cifra successiva.
  async function verifyIfComplete(value: string) {
    const record = await settings.getPin();
    if (record && (await verifyPin(value, record))) onUnlock();
    else if (value.length === 6) {
      setError(true);
      setPin('');
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') setPin((p) => p.slice(0, -1));
      else if (e.key === 'Enter' && pin.length >= 4) void tryPin(pin);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="pin">
      <span className="pin__icon">
        <Icon name="lock" size={28} />
      </span>
      <h1>Impostazioni protette</h1>
      <p className="muted">Inserisci il PIN per modificare scontrino, stampante e dati.</p>
      <div className={`pin__dots${error ? ' is-error' : ''}`} aria-label={`${pin.length} cifre inserite`}>
        {Array.from({ length: Math.max(4, pin.length) }, (_, i) => (
          <span key={i} className={i < pin.length ? 'is-filled' : ''} />
        ))}
      </div>
      {error && <p className="error-text">PIN errato, riprova.</p>}
      <div className="keypad keypad--pin">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} type="button" className="keypad__key" onClick={() => press(d)}>
            {d}
          </button>
        ))}
        <button type="button" className="keypad__key keypad__key--muted" onClick={() => setPin('')} aria-label="Cancella PIN">
          C
        </button>
        <button type="button" className="keypad__key" onClick={() => press('0')}>
          0
        </button>
        <button type="button" className="keypad__key keypad__key--muted" onClick={() => setPin((p) => p.slice(0, -1))} aria-label="Cancella ultima cifra">
          <Icon name="back" />
        </button>
      </div>
      <p className="hint">PIN della demo: 1234</p>
    </div>
  );
}

// ───────────────────────── Impostazioni ─────────────────────────

export function SettingsScreen({ appSettings, onLock }: { appSettings: AppSettings; onLock: () => void }) {
  const [store, setStore] = useDraft(appSettings.store, saveStore);
  const [layout, setLayout] = useDraft(appSettings.layout, saveLayout);
  const [now] = useState(Date.now);

  if (!store || !layout) return null;

  const updateStore = (patch: Partial<StoreInfo>) => setStore({ ...store, ...patch });
  const updateLayout = (patch: Partial<ReceiptLayoutConfig>) => setLayout({ ...layout, ...patch });

  const sample = sampleSale(now);
  const preview = buildReceipt({
    sale: { ...sample.sale, operator: store.operator },
    items: sample.items,
    store,
    layout,
    logo: appSettings.logo,
  });

  return (
    <div className="page page--settings">
      <ScreenHeader title="Impostazioni">
        <button type="button" className="button button--secondary" onClick={onLock}>
          <Icon name="lock" /> Blocca
        </button>
      </ScreenHeader>
      <nav className="anchor-nav" aria-label="Sezioni">
        {['Aspetto', 'Associazione', 'Scontrino', 'Logo', 'Stampante', 'Sicurezza', 'Dati'].map((s) => (
          <a key={s} href={`#/impostazioni`} onClick={(e) => {
            e.preventDefault();
            document.getElementById(`sez-${s.toLowerCase()}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}>
            {s}
          </a>
        ))}
      </nav>

      <div className="settings">
        <div className="settings__forms">
          <AppearanceSection theme={appSettings.theme} brandColor={store.brandColor} onBrandColor={(brandColor) => updateStore({ brandColor })} />

          <section id="sez-associazione" className="card">
            <h2>Associazione</h2>
            <div className="field-grid">
              <TextField label="Nome" value={store.name} onChange={(name) => updateStore({ name })} />
              <TextField label="Indirizzo" value={store.address} onChange={(address) => updateStore({ address })} />
              <TextField label="Sito web" value={store.website} onChange={(website) => updateStore({ website })} />
              <TextField label="Contatti" value={store.contacts} onChange={(contacts) => updateStore({ contacts })} />
              <TextField label="Operatore / cassa" value={store.operator} onChange={(operator) => updateStore({ operator })} />
            </div>
          </section>

          <section id="sez-scontrino" className="card">
            <h2>Scontrino</h2>
            <p className="hint">
              I blocchi hanno un ordine fisso: si possono accendere, spegnere e compilare. «{NON_FISCAL_NOTICE}» è sempre
              presente.
            </p>
            <ol className="blocks">
              {RECEIPT_BLOCKS.map((b) => (
                <li key={b.n} className={`block${b.locked ? ' is-locked' : ''}`}>
                  <span className="block__n">{b.n}</span>
                  <div className="block__body">
                    <strong>
                      {b.name} {b.locked && <Icon name="lock" size={14} />}
                    </strong>
                    <BlockFields n={b.n} layout={layout} update={updateLayout} hasLogo={appSettings.logo !== null} />
                  </div>
                </li>
              ))}
            </ol>
            <div className="field-grid">
              <label className="field">
                <span>Larghezza carta</span>
                <select value={layout.paperWidth} onChange={(e) => updateLayout({ paperWidth: Number(e.target.value) === 80 ? 80 : 58 })}>
                  <option value={58}>58 mm (32 caratteri)</option>
                  <option value={80}>80 mm (48 caratteri)</option>
                </select>
              </label>
              <label className="field">
                <span>Righe vuote finali</span>
                <input type="number" min={0} max={8} value={layout.feedLines} onChange={(e) => updateLayout({ feedLines: Math.max(0, Math.min(8, Number(e.target.value) || 0)) })} />
              </label>
              <Toggle label="Totale in caratteri grandi" checked={layout.largeTotal} onChange={(largeTotal) => updateLayout({ largeTotal })} />
              <Toggle label="Taglio carta (se la stampante ha la taglierina)" checked={layout.cut} onChange={(cut) => updateLayout({ cut })} />
            </div>
          </section>

          <LogoSection appSettings={appSettings} />
          <PrinterSection appSettings={appSettings} previewReceipt={preview} />
          <SecuritySection />
          <DataSection />
        </div>

        <aside className="settings__preview" aria-label="Anteprima scontrino">
          <h2>Anteprima</h2>
          <ReceiptView receipt={preview} />
        </aside>
      </div>
    </div>
  );
}

function AppearanceSection({ theme, brandColor, onBrandColor }: { theme: ThemeId; brandColor: string; onBrandColor: (color: string) => void }) {
  return (
    <section id="sez-aspetto" className="card">
      <h2>Aspetto</h2>
      {theme !== 'maglione' && <KnitDefs />}
      <div className="theme-cards">
        {THEMES.map((t) => (
          <label key={t.id} className={`theme-card${t.id === theme ? ' is-active' : ''}`}>
            <input type="radio" name="tema" checked={t.id === theme} onChange={() => settings.saveTheme(t.id)} />
            <ThemePreview id={t.id} brandColor={brandColor} />
            <strong>{t.name}</strong>
            <span className="muted">{t.description}</span>
          </label>
        ))}
      </div>
      {theme === 'classico' ? (
        <label className="field field--color">
          <span>Colore dell&apos;app</span>
          <input type="color" value={brandColor} onChange={(e) => onBrandColor(e.target.value)} />
        </label>
      ) : (
        <p className="hint">Questo tema ha i suoi colori. Il colore dell&apos;app si sceglie nel tema Classico.</p>
      )}
    </section>
  );
}

const PREVIEW_PRODUCTS = [
  { drawing: 'panettone', color: '#b45309' },
  { drawing: 'brule', color: '#b91c1c' },
  { drawing: 'stella', color: '#15803d' },
  { drawing: 'presepe', color: '#1d4ed8' },
] as const;

/** Miniatura della schermata di vendita, disegnata con le stesse immagini del tema. */
function ThemePreview({ id, brandColor }: { id: ThemeId; brandColor: string }) {
  return (
    <span className={`theme-preview theme-preview--${id}`} style={id === 'classico' ? { ['--p-action' as string]: brandColor } : undefined} aria-hidden="true">
      <span className="theme-preview__rail" />
      <span className="theme-preview__grid">
        {PREVIEW_PRODUCTS.map((s) => (
          <span key={s.drawing} className="theme-preview__tile" style={categoryStyle(id, s.color)}>
            <Artwork art={{ kind: 'drawing', id: s.drawing }} theme={id} />
          </span>
        ))}
      </span>
      <span className="theme-preview__cart">
        <span className="theme-preview__action" />
      </span>
    </span>
  );
}

function TextField({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} maxLength={200} />
    </label>
  );
}

function Toggle({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className={`check${disabled ? ' is-disabled' : ''}`}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} /> {label}
    </label>
  );
}

function BlockFields({
  n,
  layout,
  update,
  hasLogo,
}: {
  n: number;
  layout: ReceiptLayoutConfig;
  update: (patch: Partial<ReceiptLayoutConfig>) => void;
  hasLogo: boolean;
}) {
  switch (n) {
    case 1:
      return (
        <>
          <Toggle label="Mostra il logo" checked={layout.logo.enabled} onChange={(enabled) => update({ logo: { enabled } })} />
          {!hasLogo && <span className="hint">Nessun logo caricato: vedi la sezione Logo.</span>}
        </>
      );
    case 2:
      return (
        <div className="inline-checks">
          <span className="muted">Nome sempre presente.</span>
          <Toggle label="Indirizzo" checked={layout.header.showAddress} onChange={(showAddress) => update({ header: { ...layout.header, showAddress } })} />
          <Toggle label="Sito web" checked={layout.header.showWebsite} onChange={(showWebsite) => update({ header: { ...layout.header, showWebsite } })} />
          <Toggle label="Contatti" checked={layout.header.showContacts} onChange={(showContacts) => update({ header: { ...layout.header, showContacts } })} />
        </div>
      );
    case 3:
      return <TextField label="Titolo" value={layout.title.text} onChange={(text) => update({ title: { text } })} />;
    case 4:
      return (
        <>
          <span className="muted">Numero, data e ora sempre presenti.</span>
          <Toggle label="Operatore" checked={layout.saleInfo.showOperator} onChange={(showOperator) => update({ saleInfo: { showOperator } })} />
        </>
      );
    case 5:
      return <span className="muted">Quantità, nome, prezzo e totale riga.</span>;
    case 6:
      return <span className="muted">Totale, metodo di pagamento, contanti ricevuti e resto.</span>;
    case 7:
      return (
        <>
          <Toggle label="Mostra il messaggio" checked={layout.message.enabled} onChange={(enabled) => update({ message: { ...layout.message, enabled } })} />
          {layout.message.enabled && <TextField label="Testo" value={layout.message.text} onChange={(text) => update({ message: { ...layout.message, text } })} />}
        </>
      );
    case 8:
      return (
        <>
          <Toggle label="Mostra il QR code" checked={layout.qr.enabled} onChange={(enabled) => update({ qr: { ...layout.qr, enabled } })} />
          {layout.qr.enabled && <TextField label="Indirizzo del QR (sito, donazioni)" value={layout.qr.url} onChange={(url) => update({ qr: { ...layout.qr, url } })} />}
        </>
      );
    case 9:
      return (
        <>
          <Toggle label="Mostra il piè di pagina" checked={layout.footer.enabled} onChange={(enabled) => update({ footer: { ...layout.footer, enabled } })} />
          {layout.footer.enabled && <TextField label="Testo" value={layout.footer.text} onChange={(text) => update({ footer: { ...layout.footer, text } })} />}
        </>
      );
    default:
      return null;
  }
}

function LogoSection({ appSettings }: { appSettings: AppSettings }) {
  const toast = useToast();
  const [dither, setDither] = useState(true);
  const input = useRef<HTMLInputElement>(null);

  async function load(source: File | string) {
    try {
      const logo = await imageToLogo(source, dither);
      decodeBitmap(logo);
      await settings.saveLogo(logo);
      toast('Logo convertito in bianco e nero', 'success');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Immagine non valida', 'error');
    }
  }

  return (
    <section id="sez-logo" className="card">
      <h2>Logo</h2>
      <p className="hint">
        L&apos;immagine viene ridimensionata (massimo 256 × 128 punti) e convertita in bianco e nero per la carta termica.
        L&apos;anteprima mostra il risultato reale.
      </p>
      <div className="button-row">
        <button type="button" className="button button--secondary" onClick={() => input.current?.click()}>
          <Icon name="upload" /> Carica immagine
        </button>
        <button type="button" className="button button--ghost" onClick={() => load(DEMO_LOGO_URL)}>
          Usa logo demo
        </button>
        {appSettings.storedLogo && (
          <button type="button" className="button button--ghost" onClick={() => settings.saveLogo(null)}>
            <Icon name="trash" /> Rimuovi
          </button>
        )}
      </div>
      <Toggle label="Retinatura (sfumature a puntini, consigliata per le foto)" checked={dither} onChange={setDither} />
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void load(file);
          e.target.value = '';
        }}
      />
    </section>
  );
}

function usePrinterState() {
  return useSyncExternalStore(
    (cb) => bluetoothPrinter.onChange(cb),
    () => `${bluetoothPrinter.connected}|${bluetoothPrinter.deviceName ?? ''}`,
  );
}

function PrinterSection({ appSettings, previewReceipt }: { appSettings: AppSettings; previewReceipt: ReturnType<typeof buildReceipt> }) {
  const toast = useToast();
  const state = usePrinterState();
  const [connected, deviceName] = state.split('|');
  const supported = isWebBluetoothAvailable();
  const kind = appSettings.printerKind;

  async function choose(k: PrinterKind) {
    await settings.savePrinterKind(k);
  }

  async function connect() {
    try {
      await bluetoothPrinter.connect();
      toast(`Collegata: ${bluetoothPrinter.deviceName ?? 'stampante'}`, 'success');
    } catch (e) {
      toast(e instanceof PrinterError ? e.message : 'Collegamento non riuscito', 'error');
    }
  }

  async function testPrint() {
    try {
      await printerFor(kind).print(previewReceipt);
    } catch (e) {
      toast(e instanceof PrinterError ? e.message : 'Stampa di prova non riuscita', 'error');
    }
  }

  return (
    <section id="sez-stampante" className="card">
      <h2>Stampante</h2>
      <div className="radio-cards">
        <label className={`radio-card${kind === 'browser' ? ' is-active' : ''}`}>
          <input type="radio" name="printer" checked={kind === 'browser'} onChange={() => choose('browser')} />
          <strong>Stampa dal browser</strong>
          <span className="muted">Finestra di stampa del sistema, impaginata a 58/80 mm. Funziona con qualsiasi stampante installata.</span>
        </label>
        <label className={`radio-card${kind === 'bluetooth' ? ' is-active' : ''}`}>
          <input type="radio" name="printer" checked={kind === 'bluetooth'} onChange={() => choose('bluetooth')} />
          <strong>
            Termica Bluetooth (ESC/POS) <span className="badge badge--pending">sperimentale</span>
          </strong>
          <span className="muted">
            Stampanti BLE tramite Web Bluetooth (Chrome su Android o computer). Le stampanti solo Bluetooth classico richiedono
            l&apos;app Android nativa.
          </span>
        </label>
      </div>
      {kind === 'bluetooth' && (
        <div className="notice">
          <Icon name="bluetooth" />
          <div>
            {!supported ? (
              'Questo browser non supporta Web Bluetooth.'
            ) : connected === 'true' ? (
              <>Collegata a <strong>{deviceName || 'stampante'}</strong>.</>
            ) : (
              <>Nessuna stampante collegata.</>
            )}
            {supported && (
              <div className="button-row button-row--tight">
                <button type="button" className="link-button" onClick={connect}>
                  {connected === 'true' ? 'Cambia stampante' : 'Cerca e collega'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      <button type="button" className="button button--secondary" onClick={testPrint}>
        <Icon name="print" /> Stampa di prova
      </button>
    </section>
  );
}

function SecuritySection() {
  const toast = useToast();
  const [pin, setPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const valid = isValidPin(pin) && pin === confirm;

  return (
    <section id="sez-sicurezza" className="card">
      <h2>Sicurezza</h2>
      <p className="hint">Il PIN non viene salvato in chiaro: si conserva solo la sua impronta (SHA-256 con sale).</p>
      <div className="field-grid">
        <label className="field">
          <span>Nuovo PIN (4-6 cifre)</span>
          <input type="password" inputMode="numeric" autoComplete="new-password" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} />
        </label>
        <label className="field">
          <span>Ripeti il PIN</span>
          <input type="password" inputMode="numeric" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value.replace(/\D/g, '').slice(0, 6))} />
        </label>
      </div>
      <button
        type="button"
        className="button button--secondary"
        disabled={!valid}
        onClick={async () => {
          await settings.savePin(await createPinRecord(pin));
          setPin('');
          setConfirm('');
          toast('PIN aggiornato', 'success');
        }}
      >
        Cambia PIN
      </button>
    </section>
  );
}

function DataSection() {
  const toast = useToast();
  const file = useRef<HTMLInputElement>(null);
  const [restore, setRestore] = useState<string | null>(null);
  const [reset, setReset] = useState(false);

  return (
    <section id="sez-dati" className="card">
      <h2>Dati e chiusura giornata</h2>
      <p className="hint">
        I dati restano solo su questo dispositivo. A fine giornata esporta il CSV per la rendicontazione e scarica un backup
        da conservare altrove.
      </p>
      <div className="button-row">
        <button type="button" className="button button--secondary" onClick={async () => exportCsv(await sales.list(), 'tutte')}>
          <Icon name="download" /> Esporta CSV
        </button>
        <button
          type="button"
          className="button button--secondary"
          onClick={async () => {
            const backup = await exportBackup(db);
            downloadFile(`backup-pos-${backup.exportedAt.slice(0, 10)}.json`, JSON.stringify(backup), 'application/json');
          }}
        >
          <Icon name="download" /> Scarica backup
        </button>
        <button type="button" className="button button--ghost" onClick={() => file.current?.click()}>
          <Icon name="upload" /> Ripristina backup
        </button>
        <button type="button" className="button button--ghost button--danger-text" onClick={() => setReset(true)}>
          Reimposta demo
        </button>
      </div>
      <input
        ref={file}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) setRestore(await f.text());
        }}
      />
      {restore !== null && (
        <Confirm
          title="Ripristinare il backup?"
          confirmLabel="Ripristina"
          danger
          onCancel={() => setRestore(null)}
          onConfirm={async () => {
            try {
              await importBackup(db, restore);
              toast('Backup ripristinato', 'success');
            } catch (e) {
              toast(e instanceof Error ? e.message : 'Ripristino non riuscito', 'error');
            }
            setRestore(null);
          }}
        >
          <p>Tutti i dati attuali (catalogo, vendite, impostazioni) verranno sostituiti da quelli del file.</p>
        </Confirm>
      )}
      {reset && (
        <Confirm
          title="Reimpostare la demo?"
          confirmLabel="Reimposta"
          danger
          onCancel={() => setReset(false)}
          onConfirm={async () => {
            const logo = await imageToLogo(DEMO_LOGO_URL).catch(() => null);
            await resetDemo(db, { logo });
            setReset(false);
            toast('Dati demo ricaricati', 'success');
          }}
        >
          <p>Catalogo, vendite e impostazioni torneranno ai dati di esempio. Il PIN torna 1234.</p>
        </Confirm>
      )}
    </section>
  );
}
