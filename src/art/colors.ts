import type { ThemeId } from '../domain/theme';

/** Colori proposti per le categorie: si salvano così e ogni tema li traduce nella sua tavolozza. */
export const CATEGORY_COLORS = ['#b45309', '#b91c1c', '#15803d', '#1d4ed8', '#7c3aed', '#be185d', '#0f766e', '#475569'];

/** Colore di chi non ha categoria (prodotti sciolti, importi liberi). */
export const NEUTRAL_COLOR = '#475569';

// Tavolozze controllate con un simulatore di daltonismo: le prime cinque sono le categorie della demo.
const PALETTES: Record<Exclude<ThemeId, 'classico'>, string[]> = {
  maglione: ['#dfa01a', '#b8402e', '#2a9d68', '#2f62b0', '#c77fb8', '#e07a95', '#2f9aa3', '#8b7a86'],
  francobolli: ['#b96a00', '#8c1f4d', '#0f7f5c', '#2f3f9c', '#9a55ad', '#c02f6b', '#146f86', '#4f5d6b'],
};

/** Inchiostri della sciarpa della giornata (tema Maglione). */
export const SCARF_COLORS = { CASH: '#c98a12', CARD: '#3f7fbf' } as const;

type Rgb = [number, number, number];

function parse(hex: string): Rgb {
  const m = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex);
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [71, 85, 105];
}

function luminance(hex: string): number {
  const [r, g, b] = parse(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Rapporto di contrasto WCAG, da 1 a 21. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Testo leggibile sopra un colore scelto dall'utente: bianco se basta, altrimenti nero. */
export function inkOn(hex: string): string {
  return contrast('#ffffff', hex) >= 4.5 ? '#ffffff' : '#000000';
}

/** Lo stesso colore, scurito quanto serve per leggersi su bianco. */
export function readableOnWhite(hex: string): string {
  let rgb = parse(hex);
  let out = hex;
  for (let i = 0; i < 40 && contrast(out, '#ffffff') < 4.5; i++) {
    rgb = rgb.map((v) => Math.floor(v * 0.93)) as Rgb;
    out = '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');
  }
  return out;
}

/** Il colore salvato di una categoria, tradotto per il tema in uso. */
export function categoryColor(theme: ThemeId, hex: string): string {
  if (theme === 'classico') return hex;
  const i = CATEGORY_COLORS.indexOf(hex.toLowerCase());
  const color = i >= 0 ? PALETTES[theme][i] : hex;
  // Sui francobolli nome e prezzo sono bianchi sul colore pieno.
  return theme === 'francobolli' ? readableOnWhite(color) : color;
}
