import { layoutReceipt } from '../../receipt/lines';
import type { Receipt } from '../../receipt/receipt';
import { BitmapImage } from './BitmapImage';
import { QrCode } from './QrCode';

/**
 * Renderer "anteprima": mostra le stesse righe che riceve la stampante,
 * con la stessa larghezza in caratteri. Usato a schermo e per la stampa dal browser.
 */
export function ReceiptView({ receipt, className = '' }: { receipt: Receipt; className?: string }) {
  const ops = layoutReceipt(receipt);
  return (
    <div className={`receipt receipt--${receipt.paperWidth} ${className}`} style={{ ['--cols' as string]: receipt.columns }}>
      {ops.map((op, i) => {
        switch (op.op) {
          case 'text':
            return (
              <div
                key={i}
                className={`receipt__line receipt__line--${op.align}${op.bold ? ' is-bold' : ''}${op.double ? ' is-double' : ''}`}
              >
                {op.text || '\u00a0'}
              </div>
            );
          case 'rule':
            return <div key={i} className="receipt__rule" />;
          case 'blank':
            return <div key={i} className="receipt__line">{'\u00a0'}</div>;
          case 'logo':
            return (
              <div key={i} className="receipt__image">
                <BitmapImage bitmap={op.bitmap} />
              </div>
            );
          case 'qr':
            return (
              <div key={i} className="receipt__image">
                <QrCode value={op.url} size={96} />
              </div>
            );
          case 'feed':
          case 'cut':
            return null;
        }
      })}
    </div>
  );
}
