import { computeChange } from '../domain/cash';
import type { PaymentProcessor, PaymentRequest, PaymentResult } from './PaymentProcessor';

/** Contanti: nessun hardware, solo la registrazione corretta di quanto ricevuto e del resto. */
export class CashPayment implements PaymentProcessor {
  readonly method = 'CASH' as const;

  async pay(request: PaymentRequest): Promise<PaymentResult> {
    const given = request.cashGivenCents ?? null;
    if (given === null) return { outcome: 'DECLINED', reason: 'Importo ricevuto mancante' };
    const change = computeChange(request.amountCents, given);
    if (change === null) return { outcome: 'DECLINED', reason: 'Contanti insufficienti' };
    return { outcome: 'SUCCEEDED', paymentIntentId: null, cashGivenCents: given, changeCents: change };
  }
}
