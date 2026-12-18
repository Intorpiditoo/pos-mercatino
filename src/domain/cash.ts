import { assertCents } from './money';

/** Resto da dare al cliente. null se i contanti ricevuti non bastano. */
export function computeChange(totalCents: number, givenCents: number): number | null {
  assertCents(totalCents);
  assertCents(givenCents);
  if (givenCents < totalCents) return null;
  return givenCents - totalCents;
}

const BANKNOTES = [500, 1000, 2000, 5000, 10000];

/**
 * Tagli rapidi da proporre all'operatore: l'importo esatto e le banconote
 * (5/10/20/50/100 €) che coprono il totale, al massimo quattro proposte.
 */
export function quickCashAmounts(totalCents: number): number[] {
  assertCents(totalCents);
  const amounts = new Set<number>([totalCents]);
  for (const note of BANKNOTES) {
    if (note >= totalCents) amounts.add(note);
  }
  // Se il totale supera tutte le banconote, propone il multiplo di 50 € successivo.
  if (totalCents > BANKNOTES[BANKNOTES.length - 1]) {
    amounts.add(Math.ceil(totalCents / 5000) * 5000);
  }
  return [...amounts].sort((a, b) => a - b).slice(0, 4);
}
