BACHECA AUTO – PWA DI COLLEGAMENTO (GRATUITA)

CONTENUTO
- index.html: schermata di avvio con pulsante verso la Web App Apps Script.
- manifest.json: nome, icone e impostazioni installazione.
- service-worker.js: memorizza solo la schermata iniziale e le risorse statiche.
- icons/: icone 192 e 512 px.

COSTI
Questi file non richiedono servizi a pagamento. La pubblicazione proposta è GitHub Pages
con account GitHub Free e repository PUBBLICO. Il repository pubblico rende visibili
i file sorgente della PWA: non inserire password, token o dati riservati.
Non è necessario inserire l'ID del foglio Google nella PWA.

IMPORTANTE
Questa prima versione è un launcher: il pulsante apre la Web App Google Apps Script
in una nuova scheda/finestra gestita dal browser. Non incorpora la Web App dentro un iframe,
non modifica Code.gs o Index.html e non aggiunge notifiche. La bacheca richiede Internet.
Accessi e permessi restano quelli configurati nella Web App Apps Script.

PUBBLICAZIONE GRATUITA (DA PC)
1. Accedi a https://github.com/ oppure crea un account gratuito.
2. Crea un repository nuovo, per esempio: bacheca-auto-pwa
3. Imposta il repository come Public.
4. Carica TUTTI i file e la cartella icons mantenendo la struttura.
5. Apri Settings > Pages.
6. In Build and deployment scegli Deploy from a branch.
7. Seleziona branch main e cartella / (root), poi Save.
8. Attendi la pubblicazione: GitHub mostrerà un indirizzo del tipo
   https://NOMEUTENTE.github.io/bacheca-auto-pwa/

INSTALLAZIONE
- Android: apri l'indirizzo con Chrome e scegli Installa app (o Aggiungi a schermata Home).
- iPhone: apri l'indirizzo in Safari, Condividi > Aggiungi alla schermata Home.
- Windows: apri l'indirizzo con Edge o Chrome e usa l'icona Installa app, se proposta.

LIMITI
La schermata iniziale può essere disponibile offline dopo il primo caricamento, ma la
Bacheca Auto non funziona offline. Su iPhone l'installazione e alcune funzioni PWA
dipendono dalla versione di iOS e dal browser. Il collegamento esterno può aprire
la Bacheca nel browser anziché mantenere la navigazione dentro la finestra PWA.
