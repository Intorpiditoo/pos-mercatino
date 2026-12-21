# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Chi usa la cassa (utente del prodotto):** un volontario dell'associazione, non un tecnico, spesso all'aperto, al freddo e con la fila davanti. Deve registrare una vendita, incassare e dare una ricevuta senza sbagliare.
- **Chi guarda la demo (pubblico di questa versione web):** docenti ITS, compagni e aziende che aprono la demo online o il repository come progetto di portfolio.

## Product Purpose

Cassa (POS) per il mercatino di Natale di un'associazione: catalogo, vendite in contanti e con carta, ricevuta non fiscale stampabile o inviabile via email, storico con export CSV. Questa è la demo web funzionante di un'app Android nativa progettata nei documenti del laboratorio ITS.

Successo: chi apre la demo capisce subito che è una cassa vera e curata, e riesce a completare una vendita da solo. Obiettivo di progetto: vendita completata in meno di 10 secondi nei casi comuni.

## Positioning

Una cassa pensata per pochi giorni di mercatino e per volontari: funziona offline, non richiede server, non fa nulla di fiscale, e ogni tentativo di vendita resta tracciato.

## Operating Context

- Dispositivo principale: tablet in orizzontale. Telefono e PC devono restare curati.
- Uso al banco, con una mano, al freddo, con luce variabile.
- Schermate: Vendita, Incasso (contanti o carta), Catalogo, Storico, Impostazioni (protette da PIN).
- Scontrino su carta termica da 58 mm (32 caratteri) o 80 mm (48 caratteri), in bianco e nero.
- A fine giornata: totali contanti e carta, export CSV, backup.

## Capabilities and Constraints

- Stack esistente: React, TypeScript, Vite, Dexie (IndexedDB), CSS semplice con un foglio per tema, nessun framework UI. Pubblicata su GitHub Pages, funziona offline tramite service worker: caratteri e immagini devono stare nel repository, non su CDN.
- Il pagamento con carta è simulato e l'interfaccia lo deve dire.
- La dicitura «Documento non fiscale» non è disattivabile.
- Lo scontrino ha 9 blocchi in ordine fisso, solo da accendere, spegnere e compilare.
- Le vendite non si cancellano: annulli e storni richiedono una motivazione.
- Conferma esplicita sulle azioni distruttive; il carrello non si perde.
- Il colore del marchio e i colori delle categorie sono configurabili dall'utente.
- Interfaccia in italiano. Riferimento funzionale richiesto dal cliente: Shopify POS (griglia prodotti a sinistra, carrello a destra).

## Brand Commitments

- «Associazione Stella di Natale» è un nome dimostrativo, modificabile dalle impostazioni. Nessun marchio reale vincolante.

## Evidence on Hand

- Catalogo di esempio e due giorni di vendite finte (`src/data/seed.ts`), logo dimostrativo (`public/logo-demo.svg`), schermate (`docs/screenshots/`).
- Non esistono clienti reali, testimonianze o dati d'uso: non vanno inventati.

## Product Principles

1. Il totale e il pulsante per incassare si trovano sempre, senza cercarli.
2. Una cassa prima che una decorazione: il Natale non rallenta mai una vendita.
3. Quello che è simulato è dichiarato.
4. Nessuna transazione sparisce, nemmeno quelle non riuscite.
5. Lo capisce un volontario al primo turno.

## Accessibility & Inclusion

Alto contrasto e bersagli grandi, richiesti dalle specifiche. Rispetto di «riduci movimento» già presente e da mantenere.
