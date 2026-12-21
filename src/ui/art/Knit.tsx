import { useMemo } from 'react';
import type { Art } from '../../art/drawings';
import {
  fieldCells,
  FIELD_COLS,
  FIELD_ROWS,
  SCARF_COLS,
  stitch,
  STITCH_H,
  STITCH_W,
  stitchPaths,
  stripeCells,
  stripeRows,
  type Cells,
} from '../../art/stitches';

/** Fondo a punti maglia, uguale per tutte le tessere: si definisce una volta sola nella pagina. */
export function KnitDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        <pattern id="knit-ground" width={STITCH_W} height={STITCH_H} patternUnits="userSpaceOnUse">
          <path d={stitch(0, 0) + stitch(0, -1)} fill="#fff" opacity=".5" />
        </pattern>
      </defs>
    </svg>
  );
}

const YARNS: Record<string, string> = { '#': 'var(--art-c)', o: 'var(--art-k)', w: 'var(--art-w)' };

function Stitches({ cells }: { cells: Cells }) {
  const paths = useMemo(() => [...stitchPaths(cells)], [cells]);
  return paths.map(([yarn, d]) => <path key={yarn} d={d} fill={YARNS[yarn]} />);
}

/** Il riquadro lavorato a maglia di un prodotto, con la quantità nel carrello. */
export function KnitField({ art, quantity = 0, className }: { art: Art; quantity?: number; className?: string }) {
  const cells = useMemo(() => fieldCells(art, quantity), [art, quantity]);
  const width = FIELD_COLS * STITCH_W;
  const height = FIELD_ROWS * STITCH_H;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={className} aria-hidden="true">
      <rect width={width} height={height} fill="url(#knit-ground)" />
      <Stitches cells={cells} />
    </svg>
  );
}

export interface ScarfUnit {
  color: string;
  pattern: number;
}

/** La sciarpa del carrello: ogni articolo aggiunge una striscia nel colore della sua categoria. */
export function CartScarf({ units }: { units: ScarfUnit[] }) {
  const stripes = useMemo(() => {
    let y = 0;
    return stripeRows(units.length).map(({ unit, rows }, i) => {
      const paths = [...stitchPaths(stripeCells(rows, units[unit].pattern))];
      const stripe = { key: i, y: y * STITCH_H, color: units[unit].color, paths };
      y += rows;
      return stripe;
    });
  }, [units]);
  if (stripes.length === 0) return null;
  const height = stripeRows(units.length).reduce((a, r) => a + r.rows, 0) * STITCH_H + 2;
  return (
    <svg className="scarf" viewBox={`0 0 ${SCARF_COLS * STITCH_W} ${height}`} aria-hidden="true">
      <rect width={SCARF_COLS * STITCH_W} height={height} rx="5" className="scarf__ground" />
      {stripes.map((s) => (
        <g key={s.key} transform={`translate(0 ${s.y.toFixed(1)})`}>
          <g className="scarf__stripe">
            {s.paths.map(([yarn, d]) => (
              <path key={yarn} d={d} fill={yarn === 'w' ? '#fff' : s.color} />
            ))}
          </g>
        </g>
      ))}
    </svg>
  );
}
