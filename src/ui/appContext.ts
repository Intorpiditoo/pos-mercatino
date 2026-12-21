import { createContext, useContext } from 'react';
import { DEFAULT_THEME, type ThemeId } from '../domain/theme';
import { DEFAULT_STORE } from '../receipt/layout';

/** Ciò che serve a tutte le schermate: tema in uso e nome della cassa. */
export const AppContext = createContext<{ theme: ThemeId; operator: string }>({
  theme: DEFAULT_THEME,
  operator: DEFAULT_STORE.operator,
});

export function useApp() {
  return useContext(AppContext);
}
