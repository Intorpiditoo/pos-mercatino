import type { ReactNode } from 'react';
import { useApp } from '../appContext';
import { useOnline } from '../hooks';
import { Icon } from './Icon';

/** Intestazione uguale in ogni schermata: titolo, stato della cassa e azioni a destra. */
export function ScreenHeader({ title, children }: { title: string; children?: ReactNode }) {
  const { operator } = useApp();
  const online = useOnline();
  return (
    <header className="screen-head">
      <h1>{title}</h1>
      <div className="screen-head__status">
        <span className="pill pill--demo" title="Pagamenti con carta e stampa Bluetooth sono simulati o sperimentali">
          Demo
        </span>
        {!online && (
          <span className="pill pill--warning" title="Contanti, catalogo e storico funzionano anche offline">
            <Icon name="wifiOff" size={14} /> Offline
          </span>
        )}
        <span className="pill pill--operator" title="Operatore">
          {operator}
        </span>
      </div>
      {children && <div className="screen-head__side">{children}</div>}
    </header>
  );
}
