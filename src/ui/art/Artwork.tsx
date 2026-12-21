import type { Art } from '../../art/drawings';
import type { ThemeId } from '../../domain/theme';
import { useApp } from '../appContext';
import { FlatDrawing } from './FlatDrawing';
import { KnitField } from './Knit';

/** L'immagine di un prodotto nel linguaggio del tema: forme piatte oppure punti maglia. */
export function Artwork({ art, quantity, theme }: { art: Art; quantity?: number; theme?: ThemeId }) {
  const app = useApp();
  const current = theme ?? app.theme;
  return (
    <span className={`artwork artwork--${current} artwork--${art.kind}`}>
      {current === 'maglione' ? (
        <>
          <KnitField art={art} quantity={quantity} />
          {art.kind === 'emoji' && <span className={`artwork__emoji${quantity ? ' is-aside' : ''}`}>{art.emoji}</span>}
        </>
      ) : art.kind === 'drawing' ? (
        <FlatDrawing id={art.id} />
      ) : (
        <span className={art.kind === 'emoji' ? 'artwork__emoji' : 'artwork__initials'}>{art.kind === 'emoji' ? art.emoji : art.text}</span>
      )}
    </span>
  );
}
