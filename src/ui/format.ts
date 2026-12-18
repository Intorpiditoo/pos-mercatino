/** Iniziali per le tessere senza emoji: "Presepe in legno" → "PL". */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w.replace(/[^\p{L}\d]/gu, ''))
    .filter((w) => w.length > 2)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}
