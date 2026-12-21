import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { formatEuro } from '../../domain/money';
import {
  PAYMENT_METHOD_LABEL,
  SALE_STATUS_LABEL,
  type PaymentMethod,
  type Sale,
  type SaleStatus,
} from '../../domain/models';
import { filterSales, groupByDay, NO_FILTER, summarize, type SalesFilter } from '../../domain/summary';
import { DayScarf, DayScarfLegend } from '../art/DayScarf';
import { Confirm } from '../components/Confirm';
import { Icon } from '../components/Icon';
import { Modal } from '../components/Modal';
import { ReceiptActionsBar } from '../components/ReceiptActionsBar';
import { ReceiptView } from '../components/ReceiptView';
import { ScreenHeader } from '../components/ScreenHeader';
import { useToast } from '../components/toast';
import { useMediaQuery, type AppSettings } from '../hooks';
import { exportCsv } from '../files';
import { receiptFor } from '../receiptActions';
import { sales } from '../services';

// Da questa larghezza il dettaglio della vendita sta a fianco dell'elenco (vedi styles/pages.css).
const WIDE_QUERY = '(min-width: 1100px)';

const DAY_FORMAT = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
const TIME_FORMAT = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' });

function dayLabel(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const text = DAY_FORMAT.format(new Date(y, m - 1, d));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

type Action = { kind: 'REFUNDED' | 'CANCELED' | 'FAILED'; sale: Sale };

export function HistoryScreen({ appSettings }: { appSettings: AppSettings }) {
  const all = useLiveQuery(() => sales.list(), []);
  const [filter, setFilter] = useState<SalesFilter>(NO_FILTER);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const toast = useToast();

  const filtered = useMemo(() => filterSales(all ?? [], filter), [all, filter]);
  const summary = useMemo(() => summarize(filtered), [filtered]);
  const groups = useMemo(() => groupByDay(filtered), [filtered]);
  const pending = (all ?? []).filter((s) => s.status === 'PENDING');
  const selected = useLiveQuery(() => (selectedId ? sales.get(selectedId) : null), [selectedId, all]);
  const wide = useMediaQuery(WIDE_QUERY);

  const set = <K extends keyof SalesFilter>(key: K, value: SalesFilter[K]) => setFilter((f) => ({ ...f, [key]: value }));

  return (
    <div className="page page--history">
      <ScreenHeader title="Storico vendite">
        <button type="button" className="button button--secondary" onClick={() => exportCsv(filtered, new Date().toISOString().slice(0, 10))} disabled={filtered.length === 0}>
          <Icon name="download" /> Esporta CSV
        </button>
      </ScreenHeader>

      <div className="filters">
        <label className="field field--compact">
          <span>Metodo</span>
          <select value={filter.method} onChange={(e) => set('method', e.target.value as PaymentMethod | 'ALL')}>
            <option value="ALL">Tutti</option>
            <option value="CASH">Contanti</option>
            <option value="CARD">Carta</option>
          </select>
        </label>
        <label className="field field--compact">
          <span>Stato</span>
          <select value={filter.status} onChange={(e) => set('status', e.target.value as SaleStatus | 'ALL')}>
            <option value="ALL">Tutti</option>
            {(Object.keys(SALE_STATUS_LABEL) as SaleStatus[]).map((s) => (
              <option key={s} value={s}>
                {SALE_STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="field field--compact">
          <span>Dal</span>
          <input type="date" value={filter.from ?? ''} onChange={(e) => set('from', e.target.value || null)} />
        </label>
        <label className="field field--compact">
          <span>Al</span>
          <input type="date" value={filter.to ?? ''} onChange={(e) => set('to', e.target.value || null)} />
        </label>
        {filter !== NO_FILTER && (
          <button type="button" className="link-button" onClick={() => setFilter(NO_FILTER)}>
            Azzera filtri
          </button>
        )}
      </div>

      <dl className="totals">
        <Total label="Totale incassato" value={formatEuro(summary.totalCents)} main />
        <Total label="Contanti" value={formatEuro(summary.cashCents)} />
        <Total label="Carta" value={formatEuro(summary.cardCents)} />
        <Total label="Vendite completate" value={String(summary.completedCount)} />
        <Total label="Non riuscite, annullate o stornate" value={String(summary.otherCount)} />
      </dl>

      {pending.length > 0 && (
        <div className="notice notice--warning">
          <Icon name="alert" />
          <div>
            <strong>
              {pending.length === 1 ? '1 vendita è rimasta in sospeso' : `${pending.length} vendite sono rimaste in sospeso`}
            </strong>{' '}
            (l&apos;app si è chiusa durante un pagamento). Aprila per verificare e chiuderla.
          </div>
        </div>
      )}

      <div className="history">
        <div className="history__list">
          {appSettings.theme === 'maglione' && groups.length > 0 && <DayScarfLegend />}
          {groups.map((g) => (
            <section key={g.day} className="day">
              <header className="day__header">
                <h2>{dayLabel(g.day)}</h2>
                <span className="muted">
                  {g.summary.completedCount === 1 ? '1 vendita' : `${g.summary.completedCount} vendite`} · contanti {formatEuro(g.summary.cashCents)} · carta {formatEuro(g.summary.cardCents)}
                </span>
                <strong>{formatEuro(g.summary.totalCents)}</strong>
              </header>
              {appSettings.theme === 'maglione' && <DayScarf sales={g.sales} summary={g.summary} columns={wide ? 96 : 56} />}
              <ul className="list">
                {g.sales.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      className={`list-row list-row--button${s.id === selectedId ? ' is-selected' : ''}`}
                      onClick={() => setSelectedId(s.id)}
                    >
                      <span className="method-icon">
                        <Icon name={s.paymentMethod === 'CASH' ? 'cash' : 'card'} size={20} />
                      </span>
                      <div className="list-row__main">
                        <strong>N. {s.number}</strong>
                        <span className="muted">
                          {TIME_FORMAT.format(s.createdAt)} · {PAYMENT_METHOD_LABEL[s.paymentMethod]}
                        </span>
                      </div>
                      {s.status !== 'COMPLETED' && <span className={`badge badge--${s.status.toLowerCase()}`}>{SALE_STATUS_LABEL[s.status]}</span>}
                      <span className={`list-row__amount${s.status === 'COMPLETED' ? '' : ' is-void'}`}>{formatEuro(s.totalCents)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {all && groups.length === 0 && <p className="empty">Nessuna vendita con questi filtri.</p>}
        </div>

        {selected && (
          <SaleDetail
            data={selected}
            appSettings={appSettings}
            wide={wide}
            onClose={() => setSelectedId(null)}
            onAction={(kind) => setAction({ kind, sale: selected.sale })}
          />
        )}
        {!selectedId && wide && groups.length > 0 && (
          <aside className="history__detail history__detail--empty">
            <Icon name="history" size={32} />
            <h2>Nessuna vendita selezionata</h2>
            <p>Scegli una vendita dall&apos;elenco per vedere lo scontrino, ristamparlo o inviarlo, e per stornarla.</p>
          </aside>
        )}
      </div>

      {action && (
        <Confirm
          title={
            action.kind === 'REFUNDED'
              ? `Stornare la vendita ${action.sale.number}?`
              : action.kind === 'CANCELED'
                ? `Annullare la vendita ${action.sale.number}?`
                : `Chiudere la vendita ${action.sale.number} come non riuscita?`
          }
          confirmLabel={action.kind === 'REFUNDED' ? 'Storna' : action.kind === 'CANCELED' ? 'Annulla vendita' : 'Segna non riuscita'}
          danger
          reasonLabel="Motivazione"
          onCancel={() => setAction(null)}
          onConfirm={async (reason) => {
            try {
              await sales.changeStatus(action.sale.id, action.kind, reason);
              toast('Stato aggiornato', 'success');
            } catch (e) {
              toast(e instanceof Error ? e.message : 'Errore', 'error');
            }
            setAction(null);
          }}
        >
          <p>
            La vendita non viene cancellata: resta nello storico con il nuovo stato e la motivazione, e non conta più nei
            totali.
            {action.kind === 'REFUNDED' && action.sale.paymentMethod === 'CARD' && ' Nella demo il rimborso sulla carta è simulato.'}
          </p>
        </Confirm>
      )}
    </div>
  );
}

function Total({ label, value, main }: { label: string; value: string; main?: boolean }) {
  return (
    <div className={main ? 'is-main' : undefined}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function SaleDetail({
  data,
  appSettings,
  wide,
  onClose,
  onAction,
}: {
  data: NonNullable<Awaited<ReturnType<typeof sales.get>>>;
  appSettings: AppSettings;
  wide: boolean;
  onClose: () => void;
  onAction: (kind: Action['kind']) => void;
}) {
  const { sale } = data;
  const content = (
    <div className="detail">
      <div className="detail__meta">
        <span className={`badge badge--${sale.status.toLowerCase()}`}>{SALE_STATUS_LABEL[sale.status]}</span>
        {sale.statusReason && <p className="muted">Motivazione: {sale.statusReason}</p>}
        {sale.customerEmail && <p className="muted">Ricevuta inviata a {sale.customerEmail}</p>}
      </div>
      <ReceiptView receipt={receiptFor(data, appSettings, true)} />
      {(sale.status === 'COMPLETED' || sale.status === 'REFUNDED') && <ReceiptActionsBar data={data} appSettings={appSettings} copy />}
      <div className="button-row">
        {sale.status === 'COMPLETED' && (
          <>
            <button type="button" className="button button--ghost" onClick={() => onAction('REFUNDED')}>
              <Icon name="refund" /> Storna
            </button>
            <button type="button" className="button button--ghost" onClick={() => onAction('CANCELED')}>
              <Icon name="ban" /> Annulla vendita
            </button>
          </>
        )}
        {sale.status === 'PENDING' && (
          <button type="button" className="button button--danger" onClick={() => onAction('FAILED')}>
            Segna come non riuscita
          </button>
        )}
      </div>
    </div>
  );

  // Su schermi larghi il dettaglio sta a fianco dell'elenco, su telefono si apre sopra.
  if (!wide) {
    return (
      <Modal title={`Vendita ${sale.number}`} onClose={onClose}>
        {content}
      </Modal>
    );
  }
  return (
    <aside className="history__detail" aria-label={`Vendita ${sale.number}`}>
      <header className="history__detail-header">
        <h2>Vendita {sale.number}</h2>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Chiudi dettaglio">
          <Icon name="close" />
        </button>
      </header>
      {content}
    </aside>
  );
}
