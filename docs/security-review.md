# Security review

| | |
|---|---|
| **Progetto** | Access Control Platform (controllo accessi per edifici e aree riservate) |
| **Team** | LA PICCIONAIA |
| **Laboratorio** | 10 · Sicurezza applicativa e hardening |

Indice: superficie esposta, autovalutazione, credenziali nel repository (#92),
criticità corrette (#93).

## Superficie esposta

| Endpoint | Chi può chiamarlo | Dati in ingresso |
|---|---|---|
| `GET /`, `/app.js`, `/style.css` | pubblico | nessuno (file statici della console) |
| `GET /health` | pubblico | nessuno; risponde solo `{"status":"ok"}` |
| `POST /api/auth/login` | pubblico (limitato a 5 errori in 15 min per username) | `username`, `password` |
| `POST /api/auth/logout` | qualsiasi operatore con token | header `Authorization: Bearer` |
| `POST /api/access-events` | solo il lettore badge (header `X-API-Key`) | `badge_code`, `door_code`, `requested_at` facoltativo |
| `GET /api/access-events` | `admin_sicurezza`; `responsabile_area` solo sulle sue aree | filtri in query string |
| `GET /api/status` | `admin_tecnico`, `admin_sicurezza` | nessuno |
| `GET/POST/DELETE /api/buildings`, `/areas`, `/doors` | `admin_sicurezza` | nomi, id, codici |
| `GET/POST /api/employees`, `POST /api/employees/:id/badge`, `POST /api/badges/:id/deactivate` | `admin_sicurezza` | nome, email, codice badge |
| `GET /api/authorizations`, `GET /api/authorizations/changes` | `admin_sicurezza` | nessuno |
| `POST /api/authorizations`, `POST /api/authorizations/:id/revoke` | `admin_sicurezza`; `responsabile_area` solo sulle sue aree | badge, area, date |

Qualsiasi altra rotta risponde `404` in JSON.

## Autovalutazione

| Area | Com'è oggi | Giudizio |
|---|---|---|
| Autenticazione operatori | password con scrypt e salt casuale; token casuale di 32 byte, in memoria salviamo solo il suo hash; scadenza della sessione; logout lato server (#93) | adeguata per la demo |
| Autenticazione lettore | chiave condivisa `SIMULATOR_API_KEY` confrontata a tempo costante (#93) | adeguata; con lettori veri servirebbe una chiave per lettore |
| Autorizzazione | `requireRole` su ogni rotta protetta; controllo dell'area per il responsabile nel service; nessun permesso deciso dalla console | adeguata |
| Validazione input | campi obbligatori, id numerici, date ISO, email; query SQL sempre con parametri (`prepare(...).run(?)`), mai concatenate | adeguata |
| Brute force | limite di tentativi per username (#93) | parziale: nessun limite per IP, contatore in memoria |
| Errori | `AppError` → status e messaggio; altri errori → `500` senza dettagli interni | adeguata |
| Logging e audit | storico degli accessi non modificabile; registro delle modifiche alle autorizzazioni con autore e data | parziale: login falliti non registrati in modo persistente |
| Trasporto | HTTP in locale; HTTPS su Vercel; TLS sull'Ingress con certificato autofirmato nel Secret `lapiccionaia-tls` (#91, vedi `deployment.md`) | adeguata per la demo; in produzione servirebbe un certificato di una CA |
| Segreti | `.env` e `config/dev.env` ignorati da git; in Kubernetes la chiave sta in un Secret creato sul cluster | adeguata |

## Credenziali nel repository

Controllo fatto il 09/12/2026 su tutta la storia (`git log -p --all`, ricerca
di password, chiavi, token e file `.env`, `.sqlite`, `.pem`, `.key`).

| Cosa | Dove | Valutazione |
|---|---|---|
| Password degli operatori di prova (`prova-sicurezza-1`, ...) | `src/seed/testData.ts`, `docs/installazione.md` | volute: solo dati di prova, scritto nel codice; non vanno usate su un database vero |
| Password e chiavi dei test (`password-di-prova`, `chiave-di-test`) | `tests/` | volute: valgono solo nel database in memoria dei test |
| `SIMULATOR_API_KEY` di TEST | `config/test.env` (versionato) | voluta: protegge solo l'ambiente di test |
| Valori di esempio | `.env.example`, `k8s/secret-example.yaml` | segnaposto non validi |
| Database `data/access-control.d` | aggiunto il 14/10 (86ce7ea), tolto il 20/10 (f234359) | resta nella storia; conteneva solo dati di sviluppo, nessuna credenziale reale. Da allora `data/` è nel `.gitignore` |

Nessuna credenziale reale trovata.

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

## Review esterna

Concordato col docente: la review incrociata con un altro team non è richiesta.
Le criticità trovate nell'autovalutazione sono state corrette nella #93; quelle
ancora parziali (limite per IP, log persistente dei login falliti) sono
dichiarate qui sopra come limiti noti.
