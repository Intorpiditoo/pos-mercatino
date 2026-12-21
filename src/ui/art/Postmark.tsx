import { useId } from 'react';

const WAVES = [22, 37, 52, 67].map((y) => `M92 ${y}q9-7 18 0t18 0 18 0`).join('');

/** Timbro postale con la quantità, sulla tessera di un prodotto nel carrello. */
export function QuantityPostmark({ quantity }: { quantity: number }) {
  const size = quantity > 99 ? 27 : quantity > 9 ? 36 : 44;
  return (
    <svg className="postmark" viewBox="0 0 150 90" aria-hidden="true">
      <circle cx="45" cy="45" r="42" className="postmark__paper" />
      <g fill="none" stroke="currentColor">
        <circle cx="45" cy="45" r="42" strokeWidth="3.5" />
        <circle cx="45" cy="45" r="32" strokeWidth="2" />
        <path d={WAVES} strokeWidth="3" strokeLinecap="round" className="postmark__waves" />
      </g>
      <text x="45" y={45 + size * 0.35} fontSize={size} textAnchor="middle" fill="currentColor">
        {quantity}
      </text>
    </svg>
  );
}

const DATE = new Intl.DateTimeFormat('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' });

/** Il timbro grande di un incasso riuscito, con il nome dell'associazione e la data della vendita. */
export function PaidPostmark({ storeName, at }: { storeName: string; at: number }) {
  const arc = useId();
  const name = storeName.toUpperCase();
  // Un nome lungo resta intero: i caratteri si stringono per stare sull'arco.
  const fit = name.length > 18 ? { textLength: 236, lengthAdjust: 'spacingAndGlyphs' as const } : {};
  return (
    <svg className="paid-postmark" viewBox="0 0 220 220" aria-hidden="true">
      <defs>
        <path id={arc} d="M29 110a81 81 0 0 1 162 0" />
      </defs>
      <g fill="none" stroke="currentColor">
        <circle cx="110" cy="110" r="104" strokeWidth="5" />
        <circle cx="110" cy="110" r="70" strokeWidth="2.5" />
      </g>
      <g fill="currentColor" textAnchor="middle">
        <text fontSize="21">
          <textPath href={`#${arc}`} startOffset="50%" {...fit}>
            {name}
          </textPath>
        </text>
        <text x="110" y="122" fontSize="37">
          PAGATO
        </text>
        <text x="110" y="199" fontSize="18">
          {DATE.format(at)}
        </text>
      </g>
      <path
        d="M110 58l4.4 9 9.900 1.400-7.200 7 1.700 9.800-8.800-4.600-8.800 4.600 1.700-9.800-7.200-7 9.900-1.400z"
        fill="currentColor"
      />
    </svg>
  );
}
