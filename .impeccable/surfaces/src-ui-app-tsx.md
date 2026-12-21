---
version: 1
slug: "src-ui-app-tsx"
primary_target: "src/ui/App.tsx"
related_targets: ["src/ui/styles/base.css", "src/ui/styles/pages.css", "src/ui/styles/maglione.css", "src/ui/styles/francobolli.css"]
---

# Cassa: tutta l'app (Vendita, Incasso, Catalogo, Storico, Impostazioni)

- **Mode:** Operate
- **Audience:** volontario al banco (utente); docenti e aziende che aprono la demo (pubblico)
- **Job:** registrare una vendita, incassare, dare la ricevuta in meno di 10 secondi
- **Device:** tablet orizzontale per primo (1280x800), poi PC e telefono
- **Constraints:** funzioni, testi e flussi restano; tutto offline; pagamento con carta dichiarato simulato; «Documento non fiscale» sempre presente; colore dell'app e delle categorie configurabili

## Direction contract

- **THESIS:** una cassa che si capisce senza spiegazioni, con un vestito di Natale che si mette dalle Impostazioni. Il tema predefinito è lo standard di categoria fatto bene (metro: Shopify POS); gli altri due rifiutano il rosso-verde-oro: uno lavora tutto a maglia, l'altro affranca ogni vendita.
- **OWN-WORLD:** Classico: bianco e grigi neutri, Public Sans, un solo colore d'azione scelto dall'associazione, prodotti disegnati a forme piatte. Maglione: mirtillo, rosa cipria, lampone riservato all'azione, filati per le categorie, Rubik, disegni a punti maglia a V. Francobolli: rosso buca delle lettere, azzurro busta, tessere a tinta piena con prezzo bianco, dentellatura, Sofia Sans Semi Condensed, timbri.
- **STORY:** chi guarda capisce che è una cassa vera, prova una vendita, poi scopre il tema Maglione e vede la vendita lavorata a maglia.
- **FIRST VIEWPORT:** barra di navigazione a sinistra (104px), al centro nome associazione, stato, ricerca, categorie e griglia prodotti; a destra il carrello con totale grande e «Incassa» sempre in vista.
- **FORM:** standard di categoria come predefinito, scelto dall'utente; più, come temi selezionabili, la direzione 3 della seconda estrazione (maglione jacquard) e la prima della stessa lista (francobolli), aggiunta su richiesta dell'utente. seed:7dcada965a184635. Mosse distintive. Maglione: ogni articolo aggiunge righe alla fascia nel carrello e ogni giornata dello storico diventa una sciarpa con una striscia per vendita. Francobolli: il tocco timbra il prodotto con la quantità e l'incasso riuscito riceve il timbro «Pagato».
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Open decisions

- Il «Colore dell'app» vale per il tema Classico; in Maglione e Francobolli la palette è fissa.
