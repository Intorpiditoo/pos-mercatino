import { SCARF_COLORS } from '../../art/colors';
import { scarfColumns, STITCH_H, STITCH_W, stitchPaths, STRIPE_PATTERNS } from '../../art/stitches';
import { formatEuro } from '../../domain/money';
import { PAYMENT_METHOD_LABEL, SALE_STATUS_LABEL, type Sale } from '../../domain/models';
import type { SalesSummary } from '../../domain/summary';

const ROWS = 6;
const TIME = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' });
const PATTERN = { CASH: STRIPE_PATTERNS[0], CARD: STRIPE_PATTERNS[1] };

/** Contanti e carta hanno anche un motivo diverso: non si distinguono solo dal colore. */
function block(sale: Sale, cols: number): string[][] {
  const done = sale.status === 'COMPLETED';
  return Array.from({ length: ROWS }, (_, y) =>
    Array.from({ length: cols }, (_, x) => {
      if (!done) return (x + y) % 2 === 0 ? 'o' : '.';
      const row = y >= 2 && y <= 4 ? PATTERN[sale.paymentMethod][y - 2] : undefined;
      return row?.[x % row.length] === 'o' ? 'w' : '#';
    }),
  );
}

function describe(s: Sale): string {
  const status = s.status === 'COMPLETED' ? '' : ` · ${SALE_STATUS_LABEL[s.status]}`;
  return `N. ${s.number} · ${TIME.format(s.createdAt)} · ${PAYMENT_METHOD_LABEL[s.paymentMethod]} · ${formatEuro(s.totalCents)}${status}`;
}

/** La giornata come una sciarpa: una fascia per vendita, dalla prima all'ultima, larga quanto l'importo. */
export function DayScarf({ sales, summary, columns }: { sales: Sale[]; summary: SalesSummary; columns: number }) {
  const ordered = [...sales].reverse();
  const widths = scarfColumns(
    ordered.map((s) => (s.status === 'COMPLETED' ? s.totalCents : 0)),
    columns,
  );
  const starts = widths.map((_, i) => widths.slice(0, i).reduce((a, w) => a + w + 1, 0));
  const total = widths.reduce((a, w) => a + w, 0) + widths.length - 1;
  const height = ROWS * STITCH_H + 2;
  return (
    <svg
      className="day-scarf"
      viewBox={`0 0 ${total * STITCH_W} ${height}`}
      role="img"
      aria-label={`Sciarpa della giornata, ${ordered.length} vendite in ordine di orario: contanti ${formatEuro(summary.cashCents)}, carta ${formatEuro(summary.cardCents)}`}
    >
      {ordered.map((s, i) => (
        <g key={s.id} transform={`translate(${starts[i] * STITCH_W} 0)`}>
          <title>{describe(s)}</title>
          <rect width={widths[i] * STITCH_W} height={height} rx="3" className={s.status === 'COMPLETED' ? 'scarf__ground' : undefined} fill="transparent" />
          {[...stitchPaths(block(s, widths[i]))].map(([yarn, d]) => (
            <path key={yarn} d={d} fill={yarn === '#' ? SCARF_COLORS[s.paymentMethod] : yarn === 'w' ? '#fff' : 'var(--muted)'} />
          ))}
        </g>
      ))}
    </svg>
  );
}

export function DayScarfLegend() {
  return (
    <p className="scarf-legend">
      <span>Ogni giornata è una sciarpa: una fascia per vendita, larga quanto l&apos;importo.</span>
      <span className="scarf-legend__key" style={{ ['--key' as string]: SCARF_COLORS.CASH }}>
        Contanti
      </span>
      <span className="scarf-legend__key" style={{ ['--key' as string]: SCARF_COLORS.CARD }}>
        Carta
      </span>
      <span className="scarf-legend__key scarf-legend__key--void">Non riuscita, annullata o stornata</span>
    </p>
  );
}
