// Aspetto dell'app: cambia solo la grafica, mai i dati o i flussi.

export type ThemeId = 'classico' | 'maglione' | 'francobolli';

export const DEFAULT_THEME: ThemeId = 'classico';

export const THEMES: ReadonlyArray<{ id: ThemeId; name: string; description: string }> = [
  { id: 'classico', name: 'Classico', description: "Bianco e pulito, con il colore scelto dall'associazione." },
  { id: 'maglione', name: 'Maglione di Natale', description: 'Prodotti disegnati a punti maglia e una sciarpa che cresce a ogni articolo.' },
  { id: 'francobolli', name: 'Francobolli', description: 'Ogni prodotto è un francobollo con il suo prezzo: toccandolo si timbra.' },
];

/** Un valore mancante o sconosciuto (es. da un vecchio backup) torna al tema predefinito. */
export function parseTheme(value: unknown): ThemeId {
  return THEMES.some((t) => t.id === value) ? (value as ThemeId) : DEFAULT_THEME;
}
