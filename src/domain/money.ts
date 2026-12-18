// Importi sempre in centesimi interi: mai numeri decimali per i soldi.

/** Formatta un importo in centesimi come "1.234,50 €" (locale italiana). */
export function formatEuro(cents: number): string {
  assertCents(cents);
  const negative = cents < 0;
  const abs = Math.abs(cents);
  const euros = Math.floor(abs / 100);
  const rest = abs % 100;
  const eurosText = euros.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negative ? '-' : ''}${eurosText},${rest.toString().padStart(2, '0')} €`;
}

/** Come formatEuro ma senza simbolo: "1.234,50". Usato nel CSV e nelle colonne strette. */
export function formatAmount(cents: number): string {
  return formatEuro(cents).replace(' €', '');
}

/**
 * Converte il testo digitato dall'operatore in centesimi.
 * Accetta "3", "3,5", "3,50", "3.50", "1.234,56", "€ 12". Restituisce null se non valido.
 */
export function parseEuro(input: string): number | null {
  const text = input.replace(/€/g, '').replace(/\s/g, '');
  if (text === '') return null;
  let normalized: string;
  if (text.includes(',')) {
    // Virgola = separatore decimale, i punti sono migliaia.
    normalized = text.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(text)) {
    // "1.234" = milleduecentotrentaquattro euro.
    normalized = text.replace(/\./g, '');
  } else {
    normalized = text;
  }
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const [intPart, decPart = ''] = normalized.split('.');
  const cents = Number(intPart) * 100 + Number(decPart.padEnd(2, '0'));
  return Number.isSafeInteger(cents) ? cents : null;
}

export function assertCents(value: number): void {
  if (!Number.isInteger(value)) {
    throw new Error(`Importo non valido: ${value} (servono centesimi interi)`);
  }
}
