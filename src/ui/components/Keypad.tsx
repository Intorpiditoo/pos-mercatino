import { useEffect } from 'react';
import { Icon } from './Icon';

// Tastierino da cassa: le cifre entrano da destra come centesimi (2 → 5 → 0 → 0 = 25,00 €).

function pushDigits(cents: number, digits: string, max = 99_999_99): number {
  const next = Number(String(cents) + digits);
  return next > max ? cents : next;
}

function popDigit(cents: number): number {
  return Math.floor(cents / 10);
}

interface KeypadProps {
  value: number;
  onChange: (cents: number) => void;
  /** Se true accetta anche le cifre dalla tastiera fisica. */
  captureKeyboard?: boolean;
}

export function Keypad({ value, onChange, captureKeyboard = true }: KeypadProps) {
  useEffect(() => {
    if (!captureKeyboard) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (/^\d$/.test(e.key)) onChange(pushDigits(value, e.key));
      else if (e.key === 'Backspace') onChange(popDigit(value));
      else if (e.key === 'Delete') onChange(0);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [captureKeyboard, onChange, value]);

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0'];
  return (
    <div className="keypad">
      {keys.map((k) => (
        <button key={k} type="button" className="keypad__key" onClick={() => onChange(pushDigits(value, k))}>
          {k}
        </button>
      ))}
      <button type="button" className="keypad__key keypad__key--muted" onClick={() => onChange(popDigit(value))} aria-label="Cancella ultima cifra">
        <Icon name="back" />
      </button>
    </div>
  );
}
