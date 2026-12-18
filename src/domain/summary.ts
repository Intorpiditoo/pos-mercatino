import type { PaymentMethod, Sale, SaleStatus } from './models';
import { countsInTotals } from './sale';

export interface SalesSummary {
  /** Totale incassato (solo vendite completate). */
  totalCents: number;
  cashCents: number;
  cardCents: number;
  /** Numero di vendite completate. */
  completedCount: number;
  /** Tentativi non andati a buon fine, annulli e storni: compaiono nell'elenco ma non nei totali. */
  otherCount: number;
}

export interface SalesFilter {
  method: PaymentMethod | 'ALL';
  status: SaleStatus | 'ALL';
  /** Giorni inclusi, formato "AAAA-MM-GG" (ora locale). */
  from: string | null;
  to: string | null;
}

export const NO_FILTER: SalesFilter = { method: 'ALL', status: 'ALL', from: null, to: null };

/** Giorno locale di un timestamp, es. "2026-12-18". */
export function dayKey(timestamp: number): string {
  const d = new Date(timestamp);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function filterSales(sales: Sale[], filter: SalesFilter): Sale[] {
  return sales.filter((s) => {
    if (filter.method !== 'ALL' && s.paymentMethod !== filter.method) return false;
    if (filter.status !== 'ALL' && s.status !== filter.status) return false;
    const day = dayKey(s.createdAt);
    if (filter.from && day < filter.from) return false;
    if (filter.to && day > filter.to) return false;
    return true;
  });
}

export function summarize(sales: Sale[]): SalesSummary {
  const summary: SalesSummary = { totalCents: 0, cashCents: 0, cardCents: 0, completedCount: 0, otherCount: 0 };
  for (const s of sales) {
    if (!countsInTotals(s)) {
      summary.otherCount += 1;
      continue;
    }
    summary.completedCount += 1;
    summary.totalCents += s.totalCents;
    if (s.paymentMethod === 'CASH') summary.cashCents += s.totalCents;
    else summary.cardCents += s.totalCents;
  }
  return summary;
}

export interface DayGroup {
  day: string;
  sales: Sale[];
  summary: SalesSummary;
}

/** Raggruppa per giorno, dal più recente; dentro ogni giorno dalla vendita più recente. */
export function groupByDay(sales: Sale[]): DayGroup[] {
  const byDay = new Map<string, Sale[]>();
  for (const s of [...sales].sort((a, b) => b.createdAt - a.createdAt)) {
    const key = dayKey(s.createdAt);
    const list = byDay.get(key) ?? [];
    list.push(s);
    byDay.set(key, list);
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([day, list]) => ({ day, sales: list, summary: summarize(list) }));
}
