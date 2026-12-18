import { salesToCsv } from '../domain/csv';
import type { Sale } from '../domain/models';
import { sales } from './services';

/** Scarica un file generato nel browser (CSV, backup). */
export function downloadFile(name: string, content: string | Blob, type: string) {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportCsv(list: Sale[], label: string) {
  const csv = salesToCsv(await sales.listWithItems(list));
  downloadFile(`vendite-${label}.csv`, csv, 'text/csv;charset=utf-8');
}
