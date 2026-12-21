# POS Mercatino di Natale

Cassa (POS) per il mercatino di Natale di un'associazione: catalogo prodotti, vendite in contanti e con carta, ricevuta non fiscale stampabile o inviabile via email, storico delle transazioni con export CSV.

**Demo online:** https://intorpiditoo.github.io/pos-mercatino/ (PIN delle impostazioni: `1234`)

![Schermata di vendita](docs/screenshots/01-vendita.png)

## Da dove nasce

Durante il laboratorio di intelligenza artificiale del corso ITS (16/10/2026) è stata simulata la richiesta di un cliente: un'associazione che deve vendere al mercatino di Natale, senza obblighi fiscali, ma con una ricevuta per ogni vendita, il pagamento contactless sul dispositivo, il salvataggio di tutte le transazioni (anche in contanti), un catalogo, la stampa degli scontrini e un layout dello scontrino configurabile entro uno schema bloccato.

Da quella richiesta sono nati i documenti di progetto (non inclusi in questo repository): lo schema logico (`INSTRUCTION.md`), le fasi di sviluppo (`FASE.md`), i prompt per ogni fase (`PROMPT.md`) e le motivazioni delle scelte (`DECISIONI.md`). Il progetto prevede un'app **Android nativa** (Kotlin, Jetpack Compose, Room, Stripe Tap to Pay, stampante termica Bluetooth ESC/POS).

Questa è una **demo web funzionante** della stessa architettura: stesso modello dati, stesse regole e stesse interfacce, così si può provare il flusso completo da qualsiasi browser. Il codice è stato sviluppato con l'assistenza di Claude (Anthropic) a partire da quelle specifiche.

## Cosa è reale e cosa è simulato

| Funzione | Nella demo | Nell'app Android prevista |
|---|---|---|
| Catalogo, carrello, vendite, storico | Reale, salvato nel browser (IndexedDB) | Room (SQLite) |
| Pagamento in contanti con resto | Reale | Uguale |
| Pagamento con carta contactless | **Simulato** (`SimulatedCardPayment`): stessi stati del terminale, esito scelto con un pulsante, nessun addebito | Stripe Terminal, Tap to Pay on Android |
| Ricevuta non fiscale | Reale: anteprima, testo per email, comandi ESC/POS | Uguale |
| Stampa | Finestra di stampa del browser impaginata a 58/80 mm; stampanti termiche Bluetooth LE **sperimentali** via Web Bluetooth | Stampante termica Bluetooth (SPP) |
| Email della ricevuta | Si apre l'app di posta con il testo pronto (`mailto:`) | Intent di sistema |
| Funzionamento offline | Sì, dopo la prima apertura (service worker) | Sì |

I browser non danno accesso ai pagamenti NFC e supportano solo le stampanti Bluetooth Low Energy: per questo nella demo pagamento e stampa Bluetooth stanno dietro le interfacce `PaymentProcessor` e `ReceiptPrinter`, pronte per essere sostituite dalle implementazioni native.

## Tre aspetti, una sola cassa

Da Impostazioni → Aspetto si cambia il vestito dell'app. Cambiano colori, caratteri e disegni; dati, testi e flussi restano gli stessi.

![Scelta del tema nelle Impostazioni](docs/screenshots/15-aspetto.png)

| Maglione di Natale | Francobolli |
|---|---|
| ![Vendita con il tema Maglione di Natale](docs/screenshots/vendita-maglione.png) | ![Vendita con il tema Francobolli](docs/screenshots/vendita-francobolli.png) |

- **Classico** (predefinito): bianco e pulito, con il colore scelto dall'associazione.
- **Maglione di Natale**: i prodotti sono disegnati a punti maglia, ogni articolo aggiunge una striscia alla sciarpa del carrello e nello storico ogni giornata è una sciarpa, con una fascia per vendita larga quanto l'importo.
- **Francobolli**: ogni prodotto è un francobollo con il suo prezzo; toccandolo si timbra con la quantità e l'incasso riuscito riceve il timbro «Pagato».

I disegni dei prodotti sono 21, tutti in SVG nel codice: l'app propone quello giusto dal nome («Vin brulè» → tazza) e si può cambiare dal catalogo, oppure usare un'emoji.

## Cosa si può provare

- **Vendita**: griglia di prodotti con categorie e ricerca, carrello con quantità e nota, importo libero per le offerte. Il carrello resta salvato anche se si ricarica la pagina.
- **Incasso in contanti**: tastierino da cassa, tagli rapidi (importo esatto, 5/10/20/50 €) e calcolo del resto.
- **Incasso con carta (simulato)**: in attesa → lettura → autorizzazione → esito. Con «Simula carta rifiutata» la vendita resta nello storico come non riuscita e il carrello è ancora lì per riprovare.
- **Ricevuta**: stampa, ristampa marcata «COPIA», invio via email con indirizzo facoltativo.
- **Storico**: vendite per giorno, filtri per metodo, stato e date, totali di contanti e carta, storni e annulli con motivazione obbligatoria, export CSV.
- **Catalogo**: prodotti e categorie, con un disegno per prodotto; i prodotti non si cancellano, si disattivano.
- **Impostazioni** (protette da PIN): aspetto dell'app, dati dell'associazione, i 9 blocchi dello scontrino con anteprima in tempo reale, logo convertito in bianco e nero per la carta termica, stampante, cambio PIN, backup e ripristino, reimpostazione dei dati demo.

## Schermate

Tutte con il tema predefinito, su tablet in orizzontale.

### Vendita e incasso

| Importo libero per le offerte | Scelta del metodo di pagamento |
|---|---|
| ![Importo libero per le offerte](docs/screenshots/02-importo-libero.png) | ![Scelta del metodo di pagamento](docs/screenshots/03-incassa.png) |

| Incasso in contanti con il resto | Pagamento riuscito e ricevuta |
|---|---|
| ![Incasso in contanti con il resto](docs/screenshots/04-contanti.png) | ![Pagamento riuscito e ricevuta](docs/screenshots/05-pagamento-riuscito.png) |

| Invio della ricevuta via email | Pagamento con carta (simulato) |
|---|---|
| ![Invio della ricevuta via email](docs/screenshots/06-ricevuta-email.png) | ![Pagamento con carta (simulato)](docs/screenshots/07-carta.png) |

| Carta rifiutata: il carrello resta pieno |
|---|
| ![Carta rifiutata: il carrello resta pieno](docs/screenshots/08-carta-rifiutata.png) |

### Catalogo e storico

| Prodotti | Modifica di un prodotto e del suo disegno |
|---|---|
| ![Prodotti](docs/screenshots/09-catalogo.png) | ![Modifica di un prodotto e del suo disegno](docs/screenshots/10-modifica-prodotto.png) |

| Categorie | Storico con il dettaglio della vendita |
|---|---|
| ![Categorie](docs/screenshots/11-categorie.png) | ![Storico con il dettaglio della vendita](docs/screenshots/12-storico.png) |

| Storno con motivazione obbligatoria |
|---|
| ![Storno con motivazione obbligatoria](docs/screenshots/13-storno.png) |

### Impostazioni

| Accesso con PIN | Blocchi dello scontrino con anteprima |
|---|---|
| ![Accesso con PIN](docs/screenshots/14-pin.png) | ![Blocchi dello scontrino con anteprima](docs/screenshots/16-scontrino.png) |

| Logo per la carta termica | Stampante, sicurezza e dati |
|---|---|
| ![Logo per la carta termica](docs/screenshots/17-logo.png) | ![Stampante, sicurezza e dati](docs/screenshots/18-stampante-sicurezza-dati.png) |

### Su telefono

Il carrello si apre dal basso.

<p>
  <img src="docs/screenshots/telefono-1-vendita.png" alt="Vendita su telefono" width="200">
  <img src="docs/screenshots/telefono-2-carrello.png" alt="Carrello su telefono" width="200">
  <img src="docs/screenshots/telefono-3-carta.png" alt="Pagamento con carta su telefono" width="200">
  <img src="docs/screenshots/telefono-4-esito.png" alt="Pagamento riuscito su telefono" width="200">
  <img src="docs/screenshots/telefono-5-storico.png" alt="Storico su telefono" width="200">
  <img src="docs/screenshots/telefono-6-catalogo.png" alt="Catalogo su telefono" width="200">
  <img src="docs/screenshots/telefono-7-impostazioni.png" alt="Impostazioni su telefono" width="200">
</p>

## Regole del dominio

Sono le stesse di `INSTRUCTION.md` e sono coperte dai test:

- Gli importi sono **sempre centesimi interi**, mai numeri decimali (niente errori del tipo 0,1 + 0,2).
- La vendita viene **scritta prima del pagamento** in stato `PENDING`, poi aggiornata con l'esito: se l'app si chiude a metà pagamento il tentativo resta tracciato e lo storico lo segnala.
- Le vendite **non si cancellano mai**: cambiano solo stato (`COMPLETED`, `FAILED`, `CANCELED`, `REFUNDED`). Annulli e storni di una vendita incassata richiedono una motivazione.
- Le righe salvano una **copia di nome e prezzo**: modificare il catalogo non cambia lo storico.
- Numerazione progressiva per anno: `2026-0001`, `2026-0002`, …
- Nei totali contano solo le vendite completate; il CSV torna con i totali a schermo.
- Lo stesso pagamento con carta non può essere addebitato due volte sulla stessa vendita.

## Lo scontrino

Lo scontrino è un unico modello (`Receipt`) costruito da vendita e configurazione, con tre renderer che partono dalle stesse righe impaginate:

1. **anteprima** a schermo (React), usata anche per la stampa dal browser;
2. **testo semplice** per l'email;
3. **ESC/POS** per le stampanti termiche: code page PC858 per accenti e simbolo €, QR code nativo della stampante, logo come immagine raster a 1 bit, avanzamento e taglio carta.

Il layout è **semi-bloccato**: 9 blocchi in ordine fisso (logo, intestazione, titolo, dati vendita, righe, totali, messaggio, QR code, piè di pagina) che si possono solo accendere, spegnere e compilare. La dicitura «Documento non fiscale» non è disattivabile. Carta da 58 mm (32 caratteri per riga) o 80 mm (48 caratteri).

## Architettura

```
src/
├── domain/      regole pure: soldi, carrello, contanti, stati della vendita, riepiloghi, CSV
├── receipt/     modello ricevuta, layout a 9 blocchi, impaginazione, renderer testo ed ESC/POS, logo B/N
├── payment/     PaymentProcessor + CashPayment + SimulatedCardPayment
├── printer/     ReceiptPrinter + BluetoothPrinter (Web Bluetooth) + FakePrinter per i test
├── data/        database IndexedDB (Dexie): catalogo, vendite, impostazioni, dati demo, backup
├── security/    PIN salvato come impronta SHA-256 con sale
├── art/         disegni dei prodotti, schemi a punti maglia, colori delle categorie per tema
└── ui/          schermate React: Vendita, Catalogo, Storico, Impostazioni; un foglio di stile per tema in styles/
```

| Specifica Android | Demo web |
|---|---|
| Kotlin + Jetpack Compose + Material 3 | React + TypeScript (Vite) |
| MVVM + Clean Architecture (ui / domain / data) | Stessa divisione: `domain` non dipende da React né dal database |
| Hilt | `ui/services.ts`: un solo punto in cui si scelgono le implementazioni |
| Room | Dexie (IndexedDB) |
| `StripeTapToPay` | `SimulatedCardPayment`, stessa interfaccia `PaymentProcessor` |
| Stampante Bluetooth SPP | `BrowserPrinter` e `BluetoothPrinter` (BLE), stessa interfaccia `ReceiptPrinter` |
| Intent email | Link `mailto:` |

## Avvio in locale

Serve Node.js 22 o successivo.

```bash
git clone https://github.com/Intorpiditoo/pos-mercatino.git
cd pos-mercatino
npm install
npm run dev        # http://localhost:5173
```

Altri comandi:

```bash
npm test           # test automatici (Vitest)
npm run lint       # controllo del codice (oxlint)
npm run build      # build di produzione in dist/
```

Al primo avvio vengono caricati un catalogo di esempio e due giorni di vendite finte. Si possono ricaricare da Impostazioni → Dati → Reimposta demo.

## Test

110 test automatici su:

- importi, carrello, resto e tagli rapidi;
- stati della vendita, numerazione, riepiloghi per giorno e filtri;
- export CSV (formato, caratteri speciali, totali uguali a quelli a schermo);
- scontrino: blocchi spenti assenti, dicitura non fiscale sempre presente, nessuna riga oltre la larghezza della carta, testo atteso a 32 colonne;
- ESC/POS: sequenze dei comandi, accenti ed € in PC858 (confrontati con il codec di Python), QR, logo raster;
- pagamenti: stati del terminale simulato, annullo, carta rifiutata, nessun doppio addebito;
- database: vendita salvata prima del pagamento, nessuna cancellazione, snapshot dei prezzi, dati demo, backup e ripristino;
- PIN: formato e impronta con sale;
- aspetto: tema salvato e incluso nel backup, contrasto dei colori, disegno proposto dal nome, schemi a maglia;
- offline: alla prima visita si salvano pagina, codice, stile e caratteri.

La CI esegue lint, test e build a ogni push; il workflow «Pubblica su GitHub Pages» aggiorna la demo online a ogni modifica su `main`.

Le regole grafiche (colori, caratteri, componenti dei tre temi) sono in [`DESIGN.md`](DESIGN.md).

## Dati e privacy

Tutti i dati restano nel browser del dispositivo: non c'è nessun server. L'email del cliente è facoltativa e si salva solo se inserita. Nessun dato di carta viene letto o salvato (nella versione reale li gestirebbe Stripe). A fine giornata conviene esportare il CSV e scaricare un backup da Impostazioni → Dati.

## Limiti e prossimi passi

- App Android nativa con Stripe Terminal (Tap to Pay) e funzione serverless per il `connection_token`, come da `FASE.md` (fase 8).
- Stampa su stampanti Bluetooth classiche (SPP), non raggiungibili dal browser.
- Prova su stampante reale per verificare code page, accenti ed €.
- Più casse sincronizzate (oggi i dati stanno in un solo dispositivo).
