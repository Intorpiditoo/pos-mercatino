import { useState, type ReactNode } from 'react';
import { Modal } from './Modal';

interface ConfirmProps {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  /** Se presente, chiede una motivazione obbligatoria (annulli e storni). */
  reasonLabel?: string;
  onConfirm: (reason: string) => void | Promise<void>;
  onCancel: () => void;
}

export function Confirm({ title, children, confirmLabel, danger, reasonLabel, onConfirm, onCancel }: ConfirmProps) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const missing = reasonLabel !== undefined && reason.trim() === '';
  return (
    <Modal
      title={title}
      onClose={onCancel}
      footer={
        <>
          <button type="button" className="button button--ghost" onClick={onCancel}>
            Annulla
          </button>
          <button
            type="button"
            className={`button ${danger ? 'button--danger' : 'button--primary'}`}
            disabled={missing || busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm(reason.trim());
              } finally {
                setBusy(false);
              }
            }}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="stack">
        {children}
        {reasonLabel !== undefined && (
          <label className="field">
            <span>{reasonLabel}</span>
            <input autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Obbligatoria" maxLength={160} />
          </label>
        )}
      </div>
    </Modal>
  );
}
