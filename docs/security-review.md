# Security review

| | |
|---|---|
| **Progetto** | Access Control Platform (controllo accessi per edifici e aree riservate) |
| **Team** | LA PICCIONAIA |
| **Laboratorio** | 10 · Sicurezza applicativa e hardening |

L'autovalutazione completa, la superficie esposta e la review ricevuta da un
altro team si aggiungono nella #92. Qui ci sono le criticità già corrette.

## Criticità corrette (#93)

### 1. La sessione restava valida dopo "Esci"

- **Problema**: il pulsante "Esci" della console dimenticava il token solo
  nella pagina; sul server la sessione restava valida fino alla scadenza (8 ore).
- **Rischio**: un token copiato (cronologia, proxy, PC condiviso in portineria)
  continuava a dare accesso allo storico e alle autorizzazioni anche dopo l'uscita.
- **Correzione**: `POST /api/auth/logout` cancella la sessione dalla Map
  (`deleteSession` in `src/auth/sessions.ts`); "Esci" in `public/app.js` lo chiama.
- **Test**: `tests/integration/sicurezza.test.ts` › "dopo POST /api/auth/logout
  lo stesso token riceve 401", "logout senza token: 401". Senza la correzione
  falliscono.

### 2. Tentativi di login illimitati

- **Problema**: `POST /api/auth/login` accettava un numero qualsiasi di
  password sbagliate per lo stesso username.
- **Rischio**: forza bruta sulle password degli operatori, compresi gli
  amministratori della sicurezza.
- **Correzione**: `src/auth/loginAttempts.ts` conta in memoria i tentativi
  falliti per username in una finestra; oltre `LOGIN_MAX_ATTEMPTS` (default 5
  in `LOGIN_WINDOW_MINUTES`, default 15) il login risponde 429, anche con la
  password giusta. Un login riuscito azzera il contatore.
- **Test**: `tests/integration/sicurezza.test.ts` › "dopo 3 password sbagliate
  il login risponde 429…", "un login riuscito azzera il contatore";
  `tests/unit/config.test.ts` › valori configurabili e `0` rifiutato.
  Senza la correzione il test del 429 fallisce.
- **Limite noto**: il contatore è in memoria e per username: si azzera al
  riavvio e non distingue l'indirizzo di chi prova. Basta per una sola istanza
  (1 replica, #66); con più repliche servirebbe un archivio condiviso.

### 3. Il confronto della chiave del lettore rivelava la lunghezza

- **Problema**: `requireSimulatorKey` usava già `timingSafeEqual`, ma usciva
  subito se le due chiavi avevano lunghezze diverse.
- **Rischio**: misurando i tempi di risposta si poteva capire la lunghezza
  della chiave (rischio basso, ma è il primo passo per indovinarla).
- **Correzione**: `keyMatches()` confronta gli SHA-256 delle due chiavi, che
  hanno sempre 32 byte, con `timingSafeEqual`.
- **Test**: `tests/integration/sicurezza.test.ts` › chiave giusta, sbagliata
  della stessa lunghezza, più corta e più lunga. Un test funzionale non può
  misurare il tempo: le risposte erano già corrette prima, quindi questa
  correzione non ha un test che fallisce senza di essa.

Commit: quello della PR che chiude la #93.
