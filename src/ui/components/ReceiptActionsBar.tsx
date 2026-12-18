import { useState } from 'react';
import type { SaleWithItems } from '../../domain/models';
import { PrinterError } from '../../printer/ReceiptPrinter';
import { renderReceiptText } from '../../receipt/textRenderer';
import type { AppSettings } from '../hooks';
import { mailtoLink, printerFor, receiptFor } from '../receiptActions';
import { sales } from '../services';
import { Icon } from './Icon';
import { useToast } from './toast';

interface Props {
  data: SaleWithItems;
  appSettings: AppSettings;
  /** Ristampa dallo storico: la ricevuta riporta "COPIA". */
  copy?: boolean;
}

/** Pulsanti Stampa / Email con gestione degli errori e ripiego sull'email (INSTRUCTION.md §5.3). */
export function ReceiptActionsBar({ data, appSettings, copy = false }: Props) {
  const toast = useToast();
  const [printing, setPrinting] = useState(false);
  const [printError, setPrintError] = useState<string | null>(null);
  const [emailOpen, setEmailOpen] = useState(false);
  const [email, setEmail] = useState(data.sale.customerEmail ?? '');
  const [emailError, setEmailError] = useState<string | null>(null);

  const receipt = receiptFor(data, appSettings, copy);

  async function print() {
    setPrinting(true);
    setPrintError(null);
    try {
      await printerFor(appSettings.printerKind).print(receipt);
      if (appSettings.printerKind === 'bluetooth') toast('Ricevuta inviata alla stampante', 'success');
    } catch (e) {
      setPrintError(e instanceof PrinterError ? e.message : 'Errore di stampa imprevisto.');
    } finally {
      setPrinting(false);
    }
  }

  async function sendEmail() {
    setEmailError(null);
    const clean = email.trim();
    try {
      if (clean) await sales.setCustomerEmail(data.sale.id, clean);
    } catch (e) {
      setEmailError(e instanceof Error ? e.message : 'Email non valida');
      return;
    }
    window.location.href = mailtoLink(receipt, data.sale.number, appSettings.store.name, clean || null);
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(renderReceiptText(receipt));
      toast('Testo della ricevuta copiato', 'success');
    } catch {
      toast('Copia non riuscita', 'error');
    }
  }

  return (
    <div className="stack">
      <div className="button-row">
        <button type="button" className="button button--secondary" onClick={print} disabled={printing}>
          <Icon name="print" /> {copy ? 'Ristampa' : 'Stampa ricevuta'}
        </button>
        <button type="button" className="button button--secondary" onClick={() => setEmailOpen((o) => !o)} aria-expanded={emailOpen}>
          <Icon name="mail" /> Invia via email
        </button>
      </div>
      {printError && (
        <div className="notice notice--error" role="alert">
          <Icon name="alert" />
          <div>
            <strong>Stampa non riuscita.</strong> {printError}
            <div className="button-row button-row--tight">
              <button type="button" className="link-button" onClick={print}>
                Riprova
              </button>
              <button type="button" className="link-button" onClick={() => setEmailOpen(true)}>
                Invia via email
              </button>
            </div>
          </div>
        </div>
      )}
      {emailOpen && (
        <div className="email-box">
          <label className="field">
            <span>Email del cliente (facoltativa)</span>
            <input type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@esempio.it" />
          </label>
          {emailError && <p className="error-text">{emailError}</p>}
          <p className="hint">
            L&apos;indirizzo serve solo a inviare questa ricevuta e viene salvato con la vendita. Si apre l&apos;app di posta del
            dispositivo con il testo già pronto.
          </p>
          <div className="button-row">
            <button type="button" className="button button--primary" onClick={sendEmail}>
              <Icon name="mail" /> Apri app di posta
            </button>
            <button type="button" className="button button--ghost" onClick={copyText}>
              Copia testo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
