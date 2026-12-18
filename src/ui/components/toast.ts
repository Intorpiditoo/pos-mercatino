import { createContext, useContext } from 'react';

export type ToastKind = 'info' | 'success' | 'error';

export const ToastContext = createContext<(text: string, kind?: ToastKind) => void>(() => {});

/** Mostra un breve messaggio in basso: useToast()('Salvato', 'success'). */
export function useToast() {
  return useContext(ToastContext);
}
