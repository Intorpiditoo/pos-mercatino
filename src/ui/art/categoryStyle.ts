import type { CSSProperties } from 'react';
import { categoryColor, NEUTRAL_COLOR } from '../../art/colors';
import type { ThemeId } from '../../domain/theme';

/** Variabile CSS con il colore della categoria, già tradotto per il tema. */
export function categoryStyle(theme: ThemeId, color: string | undefined): CSSProperties {
  return { ['--cat' as string]: categoryColor(theme, color ?? NEUTRAL_COLOR) };
}
