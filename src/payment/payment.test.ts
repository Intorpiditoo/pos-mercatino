import { describe, expect, it, vi } from 'vitest';
import { CashPayment } from './CashPayment';
import type { PaymentStage } from './PaymentProcessor';
import { SimulatedCardPayment, type SimulatedTap } from './SimulatedCardPayment';

describe('pagamento in contanti', () => {
  const cash = new CashPayment();

  it('calcola il resto', async () => {
    expect(await cash.pay({ saleId: 's', amountCents: 2400, cashGivenCents: 5000 })).toEqual({
      outcome: 'SUCCEEDED',
      paymentIntentId: null,
      cashGivenCents: 5000,
      changeCents: 2600,
    });
  });

  it('rifiuta contanti insufficienti o mancanti', async () => {
    expect(await cash.pay({ saleId: 's', amountCents: 2400, cashGivenCents: 2000 })).toMatchObject({ outcome: 'DECLINED' });
    expect(await cash.pay({ saleId: 's', amountCents: 2400 })).toMatchObject({ outcome: 'DECLINED' });
  });
});

describe('carta simulata', () => {
  const card = (tap: SimulatedTap | 'NEVER', newPaymentId = () => 'pi_demo_1') =>
    new SimulatedCardPayment({
      waitForTap: () => (tap === 'NEVER' ? new Promise(() => {}) : Promise.resolve(tap)),
      readingMs: 0,
      processingMs: 0,
      newPaymentId,
    });

  it('passa per gli stati del terminale e restituisce il riferimento', async () => {
    const stages: PaymentStage[] = [];
    const result = await card('APPROVE').pay({ saleId: 's1', amountCents: 600 }, { onStage: (s) => stages.push(s) });
    expect(stages).toEqual(['WAITING', 'READING', 'PROCESSING']);
    expect(result).toEqual({ outcome: 'SUCCEEDED', paymentIntentId: 'pi_demo_1', cashGivenCents: null, changeCents: null });
  });

  it('gestisce il rifiuto della carta', async () => {
    expect(await card('DECLINE').pay({ saleId: 's1', amountCents: 600 })).toEqual({
      outcome: 'DECLINED',
      reason: 'Carta rifiutata (simulazione)',
    });
  });

  it("si annulla se l'operatore interrompe mentre aspetta la carta", async () => {
    const controller = new AbortController();
    const pending = card('NEVER').pay({ saleId: 's1', amountCents: 600 }, { signal: controller.signal });
    controller.abort();
    expect(await pending).toMatchObject({ outcome: 'CANCELED' });
  });

  it('non addebita due volte la stessa vendita', async () => {
    const newId = vi.fn(() => 'pi_demo_unico');
    const processor = card('APPROVE', newId);
    const first = await processor.pay({ saleId: 's1', amountCents: 600 });
    const retry = await processor.pay({ saleId: 's1', amountCents: 600 });
    expect(retry).toEqual(first);
    expect(newId).toHaveBeenCalledTimes(1);
  });
});
