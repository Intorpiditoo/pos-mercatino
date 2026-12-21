import { useEffect, useRef, useState } from 'react';
import { quickCashAmounts, computeChange } from '../../domain/cash';
import { cartTotal, type Cart } from '../../domain/cart';
import { formatEuro } from '../../domain/money';
import type { SaleWithItems } from '../../domain/models';
import type { PaymentResult, PaymentStage } from '../../payment/PaymentProcessor';
import { SimulatedCardPayment, type SimulatedTap } from '../../payment/SimulatedCardPayment';
import { CartScarf, type ScarfUnit } from '../art/Knit';
import { PaidPostmark } from '../art/Postmark';
import { Icon } from '../components/Icon';
import { Keypad } from '../components/Keypad';
import { Modal } from '../components/Modal';
import { ReceiptActionsBar } from '../components/ReceiptActionsBar';
import { ReceiptView } from '../components/ReceiptView';
import type { AppSettings } from '../hooks';
import { receiptFor } from '../receiptActions';
import { cashPayment, sales } from '../services';

type Step =
  | { kind: 'method' }
  | { kind: 'cash' }
  | { kind: 'card'; stage: PaymentStage }
  | { kind: 'saving' }
  | { kind: 'result'; data: SaleWithItems; ok: boolean; reason: string | null };

const STAGE_TEXT: Record<PaymentStage, string> = {
  WAITING: 'Avvicina la carta o il telefono',
  READING: 'Lettura della carta…',
  PROCESSING: 'Autorizzazione in corso…',
};

interface Props {
  cart: Cart;
  appSettings: AppSettings;
  /** Le strisce della sciarpa di questa vendita (solo tema Maglione). */
  scarf: ScarfUnit[];
  /** Chiamato appena un pagamento riesce: il carrello va svuotato. */
  onPaid: () => void;
  onClose: () => void;
}

export function CheckoutDialog({ cart, appSettings, scarf, onPaid, onClose }: Props) {
  const total = cartTotal(cart);
  const [step, setStep] = useState<Step>({ kind: 'method' });
  const [given, setGiven] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const tapRef = useRef<((tap: SimulatedTap) => void) | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const operator = appSettings.store.operator;
  // Il carrello si svuota a pagamento riuscito: nell'esito resta la sciarpa di partenza.
  const [soldScarf] = useState(scarf);

  // Se il dialogo si chiude mentre si aspetta la carta, il pagamento viene annullato.
  useEffect(() => () => abortRef.current?.abort(), []);

  async function finish(saleId: string, result: PaymentResult) {
    await sales.finalize(saleId, result);
    const data = await sales.get(saleId);
    if (!data) throw new Error('Vendita non trovata dopo il pagamento');
    const ok = result.outcome === 'SUCCEEDED';
    if (ok) onPaid();
    setStep({ kind: 'result', data, ok, reason: ok ? null : result.reason });
  }

  async function payCash() {
    setError(null);
    setStep({ kind: 'saving' });
    try {
      // 1. la vendita viene scritta (PENDING) prima di registrare l'incasso
      const { sale } = await sales.createPending({ cart, method: 'CASH', operator });
      // 2. pagamento  3. esito sulla vendita
      await finish(sale.id, await cashPayment.pay({ saleId: sale.id, amountCents: sale.totalCents, cashGivenCents: given }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Errore imprevisto');
      setStep({ kind: 'cash' });
    }
  }

  async function payCard() {
    setError(null);
    try {
      const { sale } = await sales.createPending({ cart, method: 'CARD', operator });
      const controller = new AbortController();
      abortRef.current = controller;
      const processor = new SimulatedCardPayment({
        waitForTap: () => new Promise<SimulatedTap>((resolve) => (tapRef.current = resolve)),
      });
      setStep({ kind: 'card', stage: 'WAITING' });
      const result = await processor.pay(
        { saleId: sale.id, amountCents: sale.totalCents },
        { signal: controller.signal, onStage: (stage) => setStep({ kind: 'card', stage }) },
      );
      abortRef.current = null;
      tapRef.current = null;
      await finish(sale.id, result);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Errore imprevisto');
      setStep({ kind: 'method' });
    }
  }

  const change = computeChange(total, given);
  // Il primo importo rapido è sempre il totale esatto, gli altri sono banconote.
  const quick = quickCashAmounts(total);

  if (step.kind === 'result') {
    const { data, ok, reason } = step;
    return (
      <Modal title={ok ? 'Pagamento riuscito' : 'Pagamento non riuscito'} onClose={onClose} wide={ok}>
        <div className="result">
          <div className="result__main">
            {ok && appSettings.theme === 'francobolli' ? (
              <PaidPostmark storeName={appSettings.store.name} at={data.sale.updatedAt} />
            ) : (
              <div className={`result__badge ${ok ? 'is-ok' : 'is-ko'}`}>
                <Icon name={ok ? 'check' : 'alert'} size={36} />
              </div>
            )}
            {ok && <CartScarf units={soldScarf} />}
            <p className="result__total">{formatEuro(data.sale.totalCents)}</p>
            <p className="muted">
              Vendita n. {data.sale.number} · {data.sale.paymentMethod === 'CASH' ? 'Contanti' : 'Carta'}
            </p>
            {ok && data.sale.changeCents !== null &&
              (data.sale.changeCents > 0 ? (
                <div className="change-callout">
                  <span>Resto da dare</span>
                  <strong>{formatEuro(data.sale.changeCents)}</strong>
                </div>
              ) : (
                <div className="change-callout is-zero">
                  <span>Importo esatto: nessun resto da dare</span>
                </div>
              ))}
            {ok ? (
              <>
                <ReceiptActionsBar data={data} appSettings={appSettings} />
                <button type="button" className="button button--primary button--xl" onClick={onClose} autoFocus>
                  Nuova vendita
                </button>
              </>
            ) : (
              <>
                <div className="notice notice--error">
                  <Icon name="alert" />
                  <div>
                    <strong>{reason}.</strong> Il tentativo è registrato nello storico e il carrello è ancora qui.
                  </div>
                </div>
                <div className="button-row">
                  <button type="button" className="button button--primary" onClick={payCard}>
                    <Icon name="contactless" /> Riprova con carta
                  </button>
                  <button type="button" className="button button--secondary" onClick={() => setStep({ kind: 'cash' })}>
                    <Icon name="cash" /> Paga in contanti
                  </button>
                </div>
                <button type="button" className="button button--ghost" onClick={onClose}>
                  Torna al carrello
                </button>
              </>
            )}
          </div>
          {ok && (
            <div className="result__receipt">
              <ReceiptView receipt={receiptFor(data, appSettings)} />
            </div>
          )}
        </div>
      </Modal>
    );
  }

  if (step.kind === 'card') {
    return (
      <Modal title="Pagamento con carta" onClose={step.stage === 'WAITING' ? () => abortRef.current?.abort() : undefined}>
        <div className="reader">
          <p className="reader__amount">{formatEuro(total)}</p>
          <div className={`reader__wave${step.stage === 'WAITING' ? ' is-waiting' : ' is-busy'}`}>
            <Icon name="contactless" size={64} />
          </div>
          <p className="reader__stage" aria-live="polite">
            {STAGE_TEXT[step.stage]}
          </p>
          {step.stage === 'WAITING' && (
            <>
              <div className="demo-box">
                <span className="demo-box__label">Demo · nessun addebito reale</span>
                <div className="button-row">
                  <button type="button" className="button button--primary" onClick={() => tapRef.current?.('APPROVE')}>
                    <Icon name="card" /> Avvicina carta
                  </button>
                  <button type="button" className="button button--secondary" onClick={() => tapRef.current?.('DECLINE')}>
                    Simula carta rifiutata
                  </button>
                </div>
              </div>
              <button type="button" className="button button--ghost" onClick={() => abortRef.current?.abort()}>
                Annulla pagamento
              </button>
            </>
          )}
        </div>
      </Modal>
    );
  }

  if (step.kind === 'cash' || step.kind === 'saving') {
    return (
      <Modal title="Pagamento in contanti" onClose={step.kind === 'cash' ? () => setStep({ kind: 'method' }) : undefined}>
        <div className="cash">
          <div className="cash__summary">
            <div>
              <span className="muted">Totale</span>
              <strong>{formatEuro(total)}</strong>
            </div>
            <div>
              <span className="muted">Ricevuti</span>
              <strong>{formatEuro(given)}</strong>
            </div>
            <div className={change === null ? 'is-missing' : 'is-change'}>
              <span className="muted">{change === null ? 'Mancano' : 'Resto'}</span>
              <strong>{formatEuro(change ?? total - given)}</strong>
            </div>
          </div>
          <div className="cash-quick" style={{ ['--notes' as string]: Math.max(1, quick.length - 1) }}>
            {quick.map((amount) => (
              <button key={amount} type="button" className={`chip chip--big${given === amount ? ' is-active' : ''}`} onClick={() => setGiven(amount)}>
                {amount === total ? 'Importo esatto' : formatEuro(amount)}
              </button>
            ))}
          </div>
          <Keypad value={given} onChange={setGiven} />
          {error && <p className="error-text">{error}</p>}
          <button
            type="button"
            className="button button--primary button--xl"
            disabled={change === null || step.kind === 'saving'}
            onClick={payCash}
          >
            <Icon name="check" /> Conferma incasso
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title="Incassa" onClose={onClose}>
      <div className="method">
        <p className="method__total">{formatEuro(total)}</p>
        {error && <p className="error-text">{error}</p>}
        <div className="method__choices">
          <button type="button" className="method__choice" onClick={() => setStep({ kind: 'cash' })}>
            <Icon name="cash" size={36} />
            <span>Contanti</span>
          </button>
          <button type="button" className="method__choice" onClick={payCard}>
            <Icon name="contactless" size={36} />
            <span>Carta contactless</span>
            <small>simulata</small>
          </button>
        </div>
      </div>
    </Modal>
  );
}
