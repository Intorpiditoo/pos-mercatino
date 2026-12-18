import type { PaymentOptions, PaymentProcessor, PaymentRequest, PaymentResult } from './PaymentProcessor';

// Simulazione del pagamento contactless.
// Nell'app Android questa classe è sostituita da StripeTapToPay (Stripe Terminal SDK):
// stessa interfaccia, stessi stati (in attesa → lettura → elaborazione → esito).

export type SimulatedTap = 'APPROVE' | 'DECLINE';

export interface SimulatedCardOptions {
  /** Si risolve quando il "cliente avvicina la carta": nella demo è un pulsante. */
  waitForTap: (signal: AbortSignal) => Promise<SimulatedTap>;
  readingMs?: number;
  processingMs?: number;
  newPaymentId?: () => string;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function randomId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return 'pi_demo_' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export class SimulatedCardPayment implements PaymentProcessor {
  readonly method = 'CARD' as const;
  private readonly options: SimulatedCardOptions;
  /** Pagamenti già riusciti per vendita: un secondo tentativo non addebita di nuovo. */
  private readonly succeeded = new Map<string, PaymentResult>();

  constructor(options: SimulatedCardOptions) {
    this.options = options;
  }

  async pay(request: PaymentRequest, { onStage, signal }: PaymentOptions = {}): Promise<PaymentResult> {
    const previous = this.succeeded.get(request.saleId);
    if (previous) return previous;
    if (request.amountCents <= 0) return { outcome: 'DECLINED', reason: 'Importo non valido' };

    onStage?.('WAITING');
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal?.addEventListener('abort', abort);
    let tap: SimulatedTap;
    try {
      if (signal?.aborted) return { outcome: 'CANCELED', reason: "Pagamento annullato dall'operatore" };
      tap = await Promise.race([
        this.options.waitForTap(controller.signal),
        new Promise<never>((_, reject) => controller.signal.addEventListener('abort', () => reject(new DOMException('abort', 'AbortError')))),
      ]);
    } catch {
      return { outcome: 'CANCELED', reason: "Pagamento annullato dall'operatore" };
    } finally {
      signal?.removeEventListener('abort', abort);
    }

    // Dopo la lettura della carta il pagamento non si può più interrompere (come nei terminali reali).
    onStage?.('READING');
    await sleep(this.options.readingMs ?? 700);
    onStage?.('PROCESSING');
    await sleep(this.options.processingMs ?? 900);

    if (tap === 'DECLINE') return { outcome: 'DECLINED', reason: 'Carta rifiutata (simulazione)' };
    const result: PaymentResult = {
      outcome: 'SUCCEEDED',
      paymentIntentId: (this.options.newPaymentId ?? randomId)(),
      cashGivenCents: null,
      changeCents: null,
    };
    this.succeeded.set(request.saleId, result);
    return result;
  }
}
