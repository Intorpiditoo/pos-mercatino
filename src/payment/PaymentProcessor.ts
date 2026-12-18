import type { PaymentMethod } from '../domain/models';

// Ogni modo di incassare sta dietro questa interfaccia (INSTRUCTION.md §3):
// la schermata di vendita non sa se dietro c'è il contante, una simulazione
// o, nell'app Android, Stripe Tap to Pay.

export type PaymentStage = 'WAITING' | 'READING' | 'PROCESSING';

export interface PaymentRequest {
  /** Id della vendita già salvata: fa anche da chiave di idempotenza contro i doppi addebiti. */
  saleId: string;
  amountCents: number;
  /** Solo per i contanti. */
  cashGivenCents?: number;
}

export type PaymentResult =
  | { outcome: 'SUCCEEDED'; paymentIntentId: string | null; cashGivenCents: number | null; changeCents: number | null }
  | { outcome: 'DECLINED'; reason: string }
  | { outcome: 'CANCELED'; reason: string };

export interface PaymentOptions {
  onStage?: (stage: PaymentStage) => void;
  signal?: AbortSignal;
}

export interface PaymentProcessor {
  readonly method: PaymentMethod;
  pay(request: PaymentRequest, options?: PaymentOptions): Promise<PaymentResult>;
}
