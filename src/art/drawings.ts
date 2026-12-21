import { initials } from '../ui/format';

// Disegni dei prodotti. Ogni disegno esiste in due versioni con lo stesso id:
// a forme piatte (FlatDrawing.tsx) e a punti maglia (stitches.ts).

export const DRAWINGS = [
  { id: 'panettone', label: 'Panettone', match: /\b(panetton\w*|venezian[ae])\b/ },
  { id: 'pandoro', label: 'Pandoro', match: /\bpandor\w*/ },
  { id: 'omino', label: 'Omino di zenzero', match: /\b(biscott\w*|zenzero|frollin\w*)\b/ },
  { id: 'torrone', label: 'Torrone', match: /\b(torron\w*|caramell\w*)\b/ },
  { id: 'cantucci', label: 'Cantucci', match: /\b(cantucc\w*|tozzett\w*)\b/ },
  { id: 'brule', label: 'Vin brulè', match: /\b(vin|vino|brule|punch)\b/ },
  { id: 'cioccolata', label: 'Cioccolata', match: /\b(cioccolat[ae]|caffe|cappuccin\w*)\b/ },
  { id: 'te', label: 'Tè', match: /\b(te|tisan[ae]|infus\w*)\b/ },
  { id: 'calendario', label: 'Calendario', match: /\b(calendari\w*|avvento)\b/ },
  { id: 'pallina', label: 'Pallina', match: /\b(pallin[ae]|sfer[ae])\b/ },
  { id: 'ghirlanda', label: 'Ghirlanda', match: /\b(ghirland\w*|coron[ae])\b/ },
  { id: 'candela', label: 'Candela', match: /\bcandel\w*/ },
  { id: 'presepe', label: 'Presepe', match: /\b(presep\w*|nativita|capann\w*|casett[ae])\b/ },
  { id: 'sciarpa', label: 'Sciarpa', match: /\bsciarp\w*/ },
  { id: 'berretto', label: 'Berretto', match: /\b(berrett\w*|cappell\w*|cuffi[ae])\b/ },
  { id: 'biglietto', label: 'Biglietto', match: /\b(bigliett\w*|lotteri[ae]|tombol[ae])\b/ },
  { id: 'barattolo', label: 'Barattolo', match: /\b(barattol\w*|miel[ei]|marmellat\w*|confettur\w*)\b/ },
  { id: 'albero', label: 'Albero', match: /\b(alber\w*|abet[ei])\b/ },
  { id: 'regalo', label: 'Regalo', match: /\b(regal\w*|pacc\w*)\b/ },
  { id: 'cuore', label: 'Cuore', match: /\b(offert\w*|donazion[ei]|cuor[ei])\b/ },
  { id: 'stella', label: 'Stella', match: /\bstell[ae]\b/ },
] as const;

export type DrawingId = (typeof DRAWINGS)[number]['id'];

export type Art = { kind: 'drawing'; id: DrawingId } | { kind: 'emoji'; emoji: string } | { kind: 'initials'; text: string };

/** Valore di `Product.art` per chi preferisce emoji o iniziali al disegno. */
export const NO_DRAWING = 'none';

function isDrawing(id: string | undefined): id is DrawingId {
  return DRAWINGS.some((d) => d.id === id);
}

/** Disegno adatto al nome del prodotto, se esiste. */
export function suggestDrawing(name: string): DrawingId | null {
  const plain = name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();
  return DRAWINGS.find((d) => d.match.test(plain))?.id ?? null;
}

/** Cosa mostrare sulla tessera: scelta esplicita → disegno dal nome → emoji → iniziali. */
export function resolveArt(product: { name: string; emoji: string; art?: string }): Art {
  if (isDrawing(product.art)) return { kind: 'drawing', id: product.art };
  if (product.art !== NO_DRAWING) {
    const id = suggestDrawing(product.name);
    if (id) return { kind: 'drawing', id };
  }
  if (product.emoji) return { kind: 'emoji', emoji: product.emoji };
  return { kind: 'initials', text: initials(product.name) };
}
