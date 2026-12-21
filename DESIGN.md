---
name: POS Mercatino di Natale
description: Una cassa sola con tre vestiti. Classico è il predefinito, Maglione e Francobolli si scelgono dalle Impostazioni.
colors:
  verde-cassa: "#007a5a"
  fondo: "#f1f2f3"
  superficie: "#ffffff"
  superficie-tenue: "#f6f6f7"
  inchiostro: "#1a1c1d"
  inchiostro-tenue: "#5c5f62"
  linea: "#e1e3e5"
  bordo-campo: "#8c9196"
  esito-buono: "#0b6b41"
  pericolo: "#b3261e"
  avviso: "#7a4a00"
  maglione-mirtillo: "#4a1d3f"
  maglione-cipria: "#f4ebf0"
  maglione-prugna: "#2c1026"
  maglione-lampone: "#c7254e"
  maglione-linea: "#ead9e3"
  francobolli-buca-lettere: "#b3141b"
  francobolli-busta: "#c9d6e1"
  francobolli-inchiostro: "#16202c"
  francobolli-linea: "#d3dee7"
typography:
  display:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 750
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  total:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "2.6rem"
    fontWeight: 750
    lineHeight: 1
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "1.4rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.4
  label:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
  receipt:
    fontFamily: "ui-monospace, Cascadia Mono, Roboto Mono, Consolas, monospace"
    fontSize: "13px"
    lineHeight: 1.35
  maglione-body:
    fontFamily: "Rubik, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.4
  francobolli-body:
    fontFamily: "Sofia Sans Semi Condensed, Arial Narrow, system-ui, sans-serif"
    fontSize: "17.5px"
    fontWeight: 400
    lineHeight: 1.4
  francobolli-price:
    fontFamily: "Sofia Sans Semi Condensed, Arial Narrow, system-ui, sans-serif"
    fontSize: "2.05rem"
    fontWeight: 900
    lineHeight: 0.95
    letterSpacing: "-0.01em"
rounded:
  sm: "8px"
  md: "12px"
  pill: "999px"
  maglione-sm: "7px"
  maglione-md: "10px"
  francobolli-sm: "2px"
  francobolli-md: "3px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.verde-cassa}"
    textColor: "{colors.superficie}"
    rounded: "{rounded.sm}"
    padding: "0 18px"
    height: "48px"
  button-checkout:
    backgroundColor: "{colors.verde-cassa}"
    textColor: "{colors.superficie}"
    rounded: "{rounded.sm}"
    height: "64px"
  button-secondary:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.inchiostro}"
    rounded: "{rounded.sm}"
    height: "48px"
  chip:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.inchiostro}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "44px"
  chip-active:
    backgroundColor: "{colors.inchiostro}"
    textColor: "{colors.superficie}"
  input:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.inchiostro}"
    rounded: "{rounded.sm}"
    padding: "0 12px"
    height: "48px"
  product-tile:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.inchiostro}"
    rounded: "{rounded.md}"
    padding: "12px"
    height: "154px"
  nav-rail:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.inchiostro-tenue}"
    width: "104px"
---

# Design System: POS Mercatino di Natale

## Overview

**Creative North Star: "Una cassa sola, tre vestiti"**

La struttura è quella di una cassa che si capisce senza spiegazioni: barra a sinistra, prodotti al centro, carrello a destra con il totale grande e «Incassa» sempre in vista. Non cambia mai. Cambia il vestito, scelto da Impostazioni → Aspetto.

**Classico**, il predefinito, è lo standard delle casse moderne fatto bene: bianco, grigi neutri, un solo colore d'azione scelto dall'associazione. **Maglione di Natale** lavora tutto a punti maglia: disegni, quantità, sciarpa del carrello, sciarpa della giornata. **Francobolli** affranca ogni vendita: tessere a tinta piena con dentellatura e timbri veri. I due temi festivi evitano il rosso-verde-oro da vetrina.

**Key Characteristics:**
- Una sola disposizione in `base.css` e `pages.css`; ogni tema è un foglio che cambia valori e pochi componenti.
- Il numero è il protagonista: prezzi, quantità e totale pesano più di tutto il resto.
- Il tema si vede dove si tocca (tessere, carrello, esito), mai dove si legge (moduli, elenchi).
- Tutto funziona offline: caratteri nel progetto, disegni in SVG nel codice.

## Colors

Neutri quasi senza tinta e un solo colore d'azione per tema; i colori vivaci appartengono alle categorie.

### Primary
- **Verde cassa** (#007a5a): azione e selezione nel tema Classico. È il valore di partenza di `--brand`, che l'associazione può cambiare; testo sopra e testo del colore si ricalcolano (`inkOn`, `readableOnWhite`).
- **Lampone** (#c7254e): azione nel tema Maglione. Riservato: nessuna categoria lo usa.
- **Rosso buca delle lettere** (#b3141b): barra e azione nel tema Francobolli.

### Neutral
- **Classico**: Fondo (#f1f2f3), Superficie (#ffffff), Inchiostro (#1a1c1d), Inchiostro tenue (#5c5f62), Linea (#e1e3e5), Bordo campo (#8c9196).
- **Maglione**: Cipria (#f4ebf0) di fondo, Prugna (#2c1026) per testo e scelte, Mirtillo (#4a1d3f) per la barra.
- **Francobolli**: Busta (#c9d6e1) di fondo, Inchiostro (#16202c) per testo e scelte.

### Categorie
Otto posizioni fisse in `src/art/colors.ts`. Nel database resta il colore del Classico; `categoryColor(tema, colore)` lo traduce nella posizione corrispondente. I colori di Maglione e Francobolli sono verificati per la distinguibilità con daltonismo.

### Named Rules
**Un solo colore d'azione.** Per tema c'è un colore che vuol dire «premi qui». Non si usa per decorare né per le categorie.

**Rosso non è acceso.** Nei temi rossi interruttori e caselle attive sono verdi (`--on`), la riga aperta è neutra (`--picked`) e i pulsanti distruttivi sono solo bordati: il rosso pieno resta all'incasso.

**Mai solo colore.** Contanti e carta hanno anche icona, testo e motivo a maglia diverso; le quantità sono sempre scritte.

## Typography

**Classico:** Public Sans. **Maglione:** Rubik. **Francobolli:** Sofia Sans Semi Condensed (testo di base a 17.5px, 16.5px su telefono). **Scontrino:** carattere a larghezza fissa di sistema, perché imita la carta termica.

### Hierarchy
- **Display** (750, 3rem, 1.05): importo nelle finestre di incasso e di esito; 2.5rem su telefono.
- **Total** (750, 2.6rem): totale del carrello; 3.1rem e 900 in Francobolli.
- **Headline** (700, 1.4rem): titolo della schermata; 1.2rem su telefono.
- **Title** (700, 1.125rem): sezioni, finestre, giornate.
- **Body** (400–600, 1rem, 1.4): nomi, campi, elenchi. Testi di aiuto entro 75 caratteri per riga.
- **Label** (600, 0.875rem): etichette dei campi. Minimo assoluto 0.75rem.

### Named Rules
**Cifre allineate.** Gli importi usano cifre a larghezza fissa. In Rubik valgono solo sugli importi, perché altrimenti staccano parentesi e punti.

## Layout

Tablet orizzontale per primo (1280×800). Barra da 104px, griglia dei prodotti `minmax(150px, 1fr)` con spazio di 12px, carrello `clamp(340px, 30vw, 410px)`. Quattro colonne e quattro file intere stanno a schermo nel Classico.

- **Da 1600px**: tessere più larghe (minimo 190px); le pagine si fermano a 1600px.
- **Sotto 1100px**: dettaglio dello storico e anteprima dello scontrino passano a colonna singola.
- **Fino a 820px**: barra in basso, carrello a tutto schermo aperto dalla barra del totale, finestre dal basso, notifiche in alto per non coprire l'incasso.
- **Carrello sotto 370px** (container query): il nome prende la prima riga, i pulsanti vanno sotto.

Bersagli da toccare di almeno 40px, 44–48px per i comandi, 58px per il tastierino, 64px per «Incassa».

## Elevation & Depth

Quasi piatto: la profondità viene dal contrasto tra fondo e superficie.

- **Riposo** (`0 1px 2px rgb(26 28 29 / 10%)`): tessere ed elenchi nel Classico. In Maglione diventa un filo da 1px, in Francobolli sparisce.
- **Sospeso** (`0 16px 48px rgb(26 28 29 / 22%)`): solo finestre e notifiche.

## Shapes

- **Classico**: angoli da 12px per i contenitori, 8px per i comandi, pillole per categorie e stato.
- **Maglione**: 10px e 7px, nessuna pillola. Il punto maglia è una «V» di 8×6,4 unità: tutto ciò che è lavorato a maglia nasce da lì.
- **Francobolli**: 3px e 2px. La dentellatura è una maschera di fori da 11px sul bordo bianco delle tessere; i timbri sono doppi cerchi ruotati di −9° e −8°.

## Components

### Buttons
Fermi e larghi. Primario pieno nel colore d'azione, secondario bianco con bordo del campo, terzo livello senza fondo. Al passaggio il pieno scurisce del 12%; alla pressione scende di 1px; disattivato diventa grigio con testo tenue. Focus: anello da 3px a 2px di distanza.

### Chips
Categorie con campione di colore. Quella attiva è scura (`--select`), non nel colore d'azione.

### Inputs / Fields
Alti 48px, bordo #8c9196 (3:1 sul bianco), anello da 3px al focus. L'errore colora il bordo e ha sempre un testo.

### Navigation
Barra a sinistra con icona e testo; la voce attiva è un riquadro pieno. Il numero delle righe nel carrello sta sull'icona Vendita.

### Tessera prodotto (signature)
Disegno, nome, prezzo; tutta la tessera è un pulsante. Nel carrello:
- **Classico**: bordo e numero nel colore d'azione.
- **Maglione**: la quantità è lavorata a maglia accanto al disegno.
- **Francobolli**: cade un timbro postale con la quantità, sotto il prezzo e all'altezza del disegno, così il nome resta leggibile.

### Sciarpa (Maglione)
Nel carrello, una striscia per articolo: colore della categoria, motivo del prodotto, fondo prugna sotto i punti. Il cartellino accanto a ogni riga usa lo stesso colore. Nello storico, una fascia per vendita larga quanto l'importo, con legenda e dettaglio al passaggio.

### Timbro «Pagato» (Francobolli)
Sostituisce la spunta nell'esito riuscito, con nome dell'associazione e data. Entra in 0,3 s.

### Scontrino
Bianco e nero in ogni tema: mostra quello che uscirà dalla stampante.

## Do's and Don'ts

### Do:
- **Do** mettere le differenze tra temi nelle variabili di `:root` e, solo se serve, nel foglio del tema.
- **Do** usare `Artwork` per ogni immagine di prodotto: sceglie da solo forme piatte o maglia.
- **Do** passare da `categoryStyle(tema, colore)` per colorare una categoria.
- **Do** tenere le animazioni tra 0,15 e 0,42 s e rispettare il movimento ridotto.
- **Do** aggiungere i nuovi caratteri a `public/fonts/` e all'elenco in `public/sw.js`, altrimenti mancano offline.

### Don't:
- **Don't** mettere punti maglia, dentellature o motivi sotto un testo.
- **Don't** usare il rosso pieno per «attivo» o «selezionato» nei temi rossi.
- **Don't** usare emoji come icone dell'interfaccia: sono ammesse solo come immagine scelta per un prodotto.
- **Don't** caricare caratteri o immagini da altri siti.
- **Don't** dare un tema allo scontrino.
