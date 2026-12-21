import type { Art, DrawingId } from './drawings';

// Schemi da maglia: ogni carattere è un punto.
//   .  fondo   #  colore della categoria   o  filo scuro   w  filo bianco

export const CHART_WIDTH = 15;
export const FIELD_COLS = 27;
export const FIELD_ROWS = 17;

/** Schema simmetrico: si scrive la metà sinistra più la colonna centrale. */
const mirror = (...rows: string[]) => rows.map((r) => r + [...r.slice(0, -1)].reverse().join(''));

export const CHARTS: Record<DrawingId, string[]> = {
  panettone: mirror('....####', '..######', '.##o####', '.#####o#', '###o####', '########', '.ooooooo', '.owowowo', '.owowowo', '.owowowo', '.ooooooo', '..oooooo'),
  pandoro: mirror('.......w', '......ww', '.....www', '.....#o#', '....##o#', '....#o##', '...##o##', '...#o###', '..##o###', '..#o###o', '.##o###o', '.#o####o', '.ooooooo'),
  omino: mirror('.....###', '....####', '....#o##', '....####', '....##ww', '.....###', '.#######', 'w#######', '.##.###o', '....####', '....###o', '...#####', '...###..', '..www...'),
  torrone: ['o.............o', 'oo...........oo', 'ooo#########ooo', '.oo##w###w##oo.', '..o#########o..', '..o###w#w###o..', '..o#########o..', '.oo##w###w##oo.', 'ooo#########ooo', 'oo...........oo', 'o.............o'],
  cantucci: ['.......#####...', '.....###w####..', '...####w###w##.', '..##w########..', '.########......', '..####.........', '.......ooooo...', '.....oooowooo..', '...ooowoooooow.', '..ooooooowoo...', '.ooowoooo......', '..oooo.........'],
  brule: ['....o....o.....', '.....o....o....', '....o....o.....', '...............', '.ooooooooooo...', '.###########oo.', '.#####w#####.o.', '.####www####.o.', '.##wwwwwww##.o.', '.###wwwww###.o.', '.###ww#ww###oo.', '.###########...', '.ooooooooooo...', '..ooooooooo....'],
  cioccolata: ['.....o...o.....', '......o...o....', '.....o...o.....', '...............', '..wwwwwwwww....', '.###########oo.', '.###########..o', '.###########..o', '.###########oo.', '..#########....', '...#######.....', 'ooooooooooooo..', '..ooooooooo....'],
  te: ['.......o.......', '......###......', '....#######....', '..oooooooooo...', '##.#########.oo', '.############.o', '..#####w#####.o', '...###www####.o', '...####w####oo.', '....#######....', '...ooooooooo...'],
  calendario: ['...o.......o...', '.ooooooooooooo.', '.ooooooooooooo.', '.#############.', '.#ww#ww#ww#ww#.', '.#ww#ww#ww#ww#.', '.#############.', '.#ww#oo#ww#ww#.', '.#ww#oo#ww#ww#.', '.#############.', '.#ww#ww#ww#ww#.', '.#ww#ww#ww#ww#.', '.#############.'],
  pallina: mirror('......oo', '......o.', '......oo', '....####', '..######', '.#######', '.wowowow', '.owowowo', '.wowowow', '.#######', '.#######', '..######', '....####'),
  ghirlanda: mirror('.....###', '...##w##', '..#####.', '.##w#...', '.####...', '.###....', '.#w#....', '.###....', '.####...', '.##w#...', '..####.o', '...#oooo', '....oo.o', '....o...'),
  candela: mirror('.......#', '......##', '......#w', '......##', '.......o', '.....###', '.....###', '.....www', '.....###', '.....###', '.....www', '.....###', '..oooooo', '...ooooo'),
  presepe: mirror('.......#', '......##', '.......#', '......oo', '....oooo', '..oooooo', 'oooooooo', '..######', '..###www', '..##wwww', '..##wwoo', '..##wooo', '..##wooo'),
  sciarpa: ['....#######....', '..####ooo####..', '..##.......##..', '..###.....###..', '...#########...', '....#####ooo...', '....####.###...', '....oooo.###...', '....####.ooo...', '....wwww.###...', '....####.www...', '....oooo.###...', '....####.ooo...', '....#.##.###...', '.........#.#...'],
  berretto: mirror('......ww', '.....www', '......ww', '....####', '..######', '.#######', '.w#w#w#w', '.#w#w#w#', '.w#w#w#w', '.#######', 'oooooooo', 'oooooooo'),
  biglietto: ['.#############.', '.####o########.', '.####.##www###.', '.####o########.', '..###.#wwwww#..', '..###o########.', '..###.#wwwww#..', '.####o########.', '.####.##www###.', '.####o########.', '.#############.'],
  barattolo: mirror('...ooooo', '...ooooo', '....####', '..######', '.#######', '.##wwwww', '.##wwwwo', '.##wwwoo', '.##wwooo', '.##wwwwo', '.##wwwww', '.#######', '..######'),
  albero: mirror('.......o', '......oo', '.......#', '......##', '.....###', '....##w#', '......##', '.....###', '....w###', '...#####', '.....###', '....##w#', '..#w####', '.#######', '......oo'),
  regalo: mirror('...ooo..', '..o...o.', '...ooooo', '.#####oo', '.#####oo', '.ooooooo', '.ooooooo', '.##w##oo', '.#####oo', '.####woo', '.#####oo', '.##w##oo', '.#####oo'),
  cuore: mirror('..###...', '.#####..', '#w#####.', '#w######', '########', '########', '.#######', '..######', '...#####', '....####', '.....###', '......##', '.......#'),
  stella: mirror('....#...', '....##..', '....###.', '.######.', '..#####.', '...####.', '.......o', '...####.', '..#####.', '.######.', '....###.', '....##..', '....#...'),
};

const glyph = (rows: string) => rows.split('/').map((r) => r.replace(/1/g, 'o').replace(/0/g, '.'));

/** Cifre (4 punti) e lettere (5 punti), tutte alte 7. */
export const GLYPHS: Record<string, string[]> = Object.fromEntries(
  Object.entries({
    '0': '0110/1001/1001/1001/1001/1001/0110',
    '1': '0110/1110/0110/0110/0110/0110/1111',
    '2': '1110/0011/0011/0110/1100/1100/1111',
    '3': '1110/0011/0011/0110/0011/0011/1110',
    '4': '0011/0111/1011/1011/1111/0011/0011',
    '5': '1111/1100/1110/0011/0011/0011/1110',
    '6': '0111/1100/1110/1101/1101/1101/0110',
    '7': '1111/0011/0011/0110/0110/1100/1100',
    '8': '0110/1101/1101/0110/1101/1101/0110',
    '9': '0110/1011/1011/1011/0111/0011/1110',
    A: '01110/10001/10001/11111/10001/10001/10001',
    B: '11110/10001/10001/11110/10001/10001/11110',
    C: '01110/10001/10000/10000/10000/10001/01110',
    D: '11110/10001/10001/10001/10001/10001/11110',
    E: '11111/10000/10000/11110/10000/10000/11111',
    F: '11111/10000/10000/11110/10000/10000/10000',
    G: '01110/10001/10000/10111/10001/10001/01110',
    H: '10001/10001/10001/11111/10001/10001/10001',
    I: '01110/00100/00100/00100/00100/00100/01110',
    J: '00111/00010/00010/00010/00010/10010/01100',
    K: '10001/10010/10100/11000/10100/10010/10001',
    L: '10000/10000/10000/10000/10000/10000/11111',
    M: '10001/11011/10101/10101/10001/10001/10001',
    N: '10001/11001/10101/10011/10001/10001/10001',
    O: '01110/10001/10001/10001/10001/10001/01110',
    P: '11110/10001/10001/11110/10000/10000/10000',
    Q: '01110/10001/10001/10001/10101/10010/01101',
    R: '11110/10001/10001/11110/10100/10010/10001',
    S: '01111/10000/10000/01110/00001/00001/11110',
    T: '11111/00100/00100/00100/00100/00100/00100',
    U: '10001/10001/10001/10001/10001/10001/01110',
    V: '10001/10001/10001/10001/10001/01010/00100',
    W: '10001/10001/10001/10101/10101/11011/10001',
    X: '10001/10001/01010/00100/01010/10001/10001',
    Y: '10001/10001/01010/00100/00100/00100/00100',
    Z: '11111/00001/00010/00100/01000/10000/11111',
    '+': '00000/00100/00100/11111/00100/00100/00000',
  }).map(([ch, rows]) => [ch, glyph(rows)]),
);

/** Una griglia di punti: il carattere dice il filo, '.' il fondo. */
export type Cells = string[][];

/** Testo lavorato a maglia; i caratteri senza schema si saltano. */
function textChart(text: string): string[] {
  const plain = text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toUpperCase();
  const glyphs = [...plain].map((c) => GLYPHS[c]).filter(Boolean);
  return Array.from({ length: 7 }, (_, y) => glyphs.map((g) => g[y]).join('.'));
}

function draw(cells: Cells, chart: string[], left: number, top: number) {
  chart.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c !== '.' && cells[top + y]?.[left + x] !== undefined) cells[top + y][left + x] = c;
    }),
  );
}

/** Il riquadro di una tessera: disegno (o iniziali) e, se il prodotto è nel carrello, la quantità. */
export function fieldCells(art: Art, quantity: number): Cells {
  const cells: Cells = Array.from({ length: FIELD_ROWS }, () => Array<string>(FIELD_COLS).fill('.'));
  const chart = art.kind === 'drawing' ? CHARTS[art.id] : art.kind === 'initials' ? textChart(art.text) : [];
  const width = chart[0]?.length ?? 0;
  const top = (h: number) => Math.floor((FIELD_ROWS - h) / 2);
  if (quantity <= 0) {
    draw(cells, chart, Math.floor((FIELD_COLS - width) / 2), top(chart.length));
    return cells;
  }
  const digits = textChart(String(quantity));
  const digitsLeft = FIELD_COLS - digits[0].length - 1;
  // Con tre cifre il disegno lascia il posto al numero.
  if (width + 2 <= digitsLeft) draw(cells, chart, 1, top(chart.length));
  draw(cells, digits, digitsLeft, top(7));
  return cells;
}

// ── Sciarpa del carrello ──

export const SCARF_COLS = 48;
const MAX_ROWS = 36;

/** Motivi delle strisce, 8 punti che si ripetono: ogni categoria ne tiene uno. */
export const STRIPE_PATTERNS = [
  ['o...o...', '.o.o.o.o', '..o...o.'],
  ['oo..oo..', '..oo..oo', 'oo..oo..'],
  ['...o....', '..ooo...', '...o....'],
  ['o.......', 'oo.....o', 'o.......'],
  ['o.o.o.o.', '........', 'o.o.o.o.'],
] as const;

/** Quante righe di maglia spettano a ogni articolo: le strisce si stringono man mano che il carrello cresce. */
export function stripeRows(units: number): Array<{ unit: number; rows: number }> {
  if (units <= MAX_ROWS) {
    const rows = units <= 7 ? 5 : units <= 12 ? 3 : 1;
    return Array.from({ length: units }, (_, unit) => ({ unit, rows }));
  }
  // Oltre le 36 unità si campiona: i colori restano in proporzione.
  return Array.from({ length: MAX_ROWS }, (_, i) => ({ unit: Math.floor((i * units) / MAX_ROWS), rows: 1 }));
}

/** Celle di una striscia: `#` colore pieno, `w` motivo. */
export function stripeCells(rows: number, pattern: number): Cells {
  const solid = Array<string>(SCARF_COLS).fill('#');
  if (rows < 3) return Array.from({ length: rows }, () => [...solid]);
  const motif = STRIPE_PATTERNS[pattern % STRIPE_PATTERNS.length].map((r) =>
    Array.from({ length: SCARF_COLS }, (_, x) => (r[x % r.length] === 'o' ? 'w' : '#')),
  );
  return rows >= 5 ? [solid, ...motif, [...solid]] : motif;
}

// ── Sciarpa della giornata ──

/**
 * Colonne di ogni vendita, in proporzione all'importo: almeno 2, con una colonna vuota fra l'una e l'altra.
 * Con molte vendite la sciarpa si allunga invece di nasconderne qualcuna.
 */
export function scarfColumns(amounts: number[], width: number): number[] {
  const n = amounts.length;
  if (n === 0) return [];
  const spare = Math.max(0, width - (n - 1) - n * 2);
  const total = amounts.reduce((a, b) => a + b, 0) || 1;
  const exact = amounts.map((a) => (a / total) * spare);
  const cols = exact.map((e) => 2 + Math.floor(e));
  let left = spare - exact.reduce((a, e) => a + Math.floor(e), 0);
  const byRemainder = exact.map((e, i) => [e - Math.floor(e), i] as const).sort((a, b) => b[0] - a[0]);
  for (const [, i] of byRemainder) {
    if (left-- <= 0) break;
    cols[i] += 1;
  }
  return cols;
}

// ── Punto maglia ──

export const STITCH_W = 8;
export const STITCH_H = 6.4;

/** Un punto a V nella posizione (x, y) della griglia. */
export function stitch(x: number, y: number): string {
  const px = x * STITCH_W;
  const py = Math.round(y * STITCH_H * 10) / 10;
  return `M${px} ${py}l4 3v5.4l-4-3zM${px + 8} ${py}l-4 3v5.4l4-3z`;
}

/** Un tracciato SVG per ogni filo usato. */
export function stitchPaths(cells: Cells): Map<string, string> {
  const paths = new Map<string, string>();
  cells.forEach((row, y) =>
    row.forEach((c, x) => {
      if (c !== '.') paths.set(c, (paths.get(c) ?? '') + stitch(x, y));
    }),
  );
  return paths;
}
