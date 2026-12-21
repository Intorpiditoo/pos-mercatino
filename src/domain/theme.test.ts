import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME, parseTheme, THEMES } from './theme';

describe('tema', () => {
  it('accetta solo i temi conosciuti', () => {
    for (const t of THEMES) expect(parseTheme(t.id)).toBe(t.id);
    for (const bad of [undefined, null, '', 'scuro', 3]) expect(parseTheme(bad)).toBe(DEFAULT_THEME);
  });

  it('parte dal tema classico', () => {
    expect(DEFAULT_THEME).toBe('classico');
  });
});
