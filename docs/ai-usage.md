## Uso dell'AI — Access Control Platform

| | |
|---|---|
| **Progetto** | Access Control Platform |
| **Cliente** | Aurea Precision Components S.p.A. |
| **Team** | LA PICCIONAIA — Dario D'Alessandro, Nicolò Florean, Gianmarco Tonelli |
| **Data** | 01/12/2026 |
| **Versione** | v2 — lezione 7 (dal Caso 18 i casi seguono il formato del corso: Dove / Chiesto / Ottenuto / Verificato / Esito / Perché) |

Ogni uso significativo dell'AI va registrato qui da chi lo ha fatto: cosa ha
chiesto, cosa ha ottenuto, come lo ha verificato, cosa ha tenuto o corretto.
Un caso senza verifica descritta non conta.

## Caso 1 — Bozze dei documenti della lezione 1

**Data**: 23/09/2026 — **Chi**: Gianmarco Tonelli

**Cosa abbiamo chiesto**: di generare, a partire dalla traccia del cliente e dai
template del corso, una bozza di requirements, use-cases, architecture-v1,
backlog e domande-cliente, scrivendo direttamente il testo invece di guidarci
passo passo.

**Cosa abbiamo ottenuto**: i cinque documenti. Nella stessa sessione l'AI ha
generato anche un'applicazione completa di esempio (backend, simulatore, console,
seed dei dati), che non abbiamo usato e che non è mai entrata nel repository
(Caso 2). I documenti descrivevano quell'applicazione: per questo citavano
`src/db/schema.sql`, `tests/api.test.ts`, la tabella `area_managers`, gli
endpoint `/api/authorizations` e un seed con `BADGE-TEST-001`, che nel nostro
codice non esistono.

**Errore nostro**: li abbiamo committati in `docs/progetto-scolastico-main/`
senza confrontarli con il nostro codice e senza tracciarli qui. Lo ha segnalato
il docente nel riscontro del 15/10/2026.

**Cosa abbiamo verificato e come** (dopo il riscontro):
- ogni documento è stato riletto dal suo responsabile contro la traccia del
  cliente e il codice di `main`: requirements Gianmarco, use-cases e backlog
  Nicolò, architecture-v1 e domande-cliente Dario
- ricerca con `grep` in `docs/` di tutti i riferimenti a file, tabelle ed
  endpoint inesistenti: nessun risultato dopo le correzioni
- ogni documento corretto è passato da una PR approvata da un altro membro

**Cosa abbiamo tenuto o corretto, e perché**:
- requirements (Gianmarco): tenuti obiettivi, requisiti funzionali e non
  funzionali, perché corrispondono alla traccia punto per punto; corretti il
  team e la versione, il percorso dello schema (`schema.sql`, non
  `src/db/schema.sql`) e la nota di RF10, che parlava di una richiesta "dopo la
  prima consegna" mentre è la risposta del cliente alla domanda #6 del
  23/09/2026; tolto un esempio rimasto dal template del corso
- use-cases (Nicolò): ho riallineato `docs/use-cases.md` al sistema reale, con
  team e data corretti, UC1 allineato a `POST /api/access-events` e alla
  registrazione dei tentativi con badge o varco sconosciuti, stati aggiunti a
  tutti gli UC, attività future indicate con issue/T e la nota di UC6 ricondotta
  alla risposta del cliente alla domanda #6.
- backlog (Nicolò): portato in `docs/backlog.md` con l'autenticazione a
  priorità alta (PR #48)
- architecture-v1 e domande-cliente (Dario): verifiche test 7 pass e 1 fail con la PUT presente,
poi 8/8; curl -X PUT che risponde 404; il grep dei riferimenti inesistenti vuoto.


**Dati sensibili nei prompt**: nessuno; la traccia è un caso di studio del corso.

## Caso 2 — Applicazione di esempio generata e scartata

**Data**: 23/09/2026 — **Chi**: Gianmarco Tonelli

**Cosa abbiamo chiesto**: di implementare l'intera applicazione descritta nei
documenti del Caso 1.

**Cosa abbiamo ottenuto**: un'applicazione completa (backend, simulatore,
console web, test), rimasta solo sul computer di Gianmarco.

**Cosa abbiamo verificato e come**: l'abbiamo avviata e provata in locale, ma
abbiamo deciso di non usarla: il codice del repository lo abbiamo costruito noi,
lezione per lezione, a partire dal commit `0f0b438` del 30/09/2026.

**Cosa abbiamo tenuto o corretto, e perché**: niente di quel codice è nel
repository, perché il corso chiede di costruire e saper motivare ogni scelta
passo per passo. Ne erano rimaste tracce solo nei documenti della lezione 1,
corrette come descritto nel Caso 1.

**Dati sensibili nei prompt**: nessuno.

## Caso 3 — Risposte del cliente integrate nei documenti

**Data**: 23/09/2026 — **Chi**: Gianmarco Tonelli

**Cosa abbiamo chiesto**: il 23/09/2026 il cliente (il docente) ha risposto alle
domande 1, 3, 4 e 6 di `domande-cliente.md`. Abbiamo chiesto all'AI di
aggiornare i documenti di conseguenza.

**Cosa abbiamo ottenuto**: RNF1 con la soglia di 5 secondi (domanda #1); un
badge per dipendente (domanda #3); un badge autorizzabile su più aree (domanda
#4); RF10 e UC6, il responsabile di area che consulta e modifica le
autorizzazioni della propria area (domanda #6); la tabella delle risposte in
`domande-cliente.md`.

**Cosa abbiamo verificato e come**: le quattro risposte corrispondono a quelle
date dal docente il 23/09/2026, compresa la #6, che è una sua risposta e non una
nostra proposta.

**Cosa abbiamo tenuto o corretto, e perché**: tenute le risposte e i requisiti
che ne derivano. La colonna "Cosa è cambiato nel progetto" di
`domande-cliente.md` citava file dell'applicazione del Caso 2: la riscrive Dario
sui file reali. In RF10 la frase "dopo la prima consegna" era sbagliata ed è
stata corretta.

**Dati sensibili nei prompt**: nessuno.

## Caso 4 — Test automatici delle API (laboratorio 4, punto 4)

**Data**: 14/10/2026

**Cosa abbiamo chiesto**: come rendere testabile `server.ts` e quali test
scrivere per ogni endpoint (happy path, 400, 404, 500).

**Cosa abbiamo ottenuto**: la separazione `src/app.ts` / `src/server.ts`, un
gestore degli errori JSON (400 per JSON malformato, 500 per errori non
gestiti), 10 test in `tests/segnalazioni.test.ts` con database in memoria e
porta effimera.

**Cosa abbiamo verificato e come**:
- `npm test`: 10/10 passati
- `npm run build && npm start`: il server si avvia come prima sulla porta di `.env`
- prova manuale: `curl -X POST .../api/segnalazioni -H 'Content-Type: application/json' -d '{rotto'`
  → `400` con `{"error":"Corpo della richiesta non è JSON valido"}`
- controprova: abbiamo cambiato a mano un `assert.equal(res.status, 404)` in
  `405` e verificato che `npm test` fallisse, poi l'abbiamo rimesso

**Cosa abbiamo tenuto o corretto, e perché**: abbiamo tenuto la separazione tra app.ts e server.ts, così i test usano l'app senza occupare la porta 3000, e il database in memoria, così i test non toccano data/; i test delle segnalazioni li abbiamo poi sostituiti nel G3 con quelli di /api/access-events.

**Dati sensibili nei prompt**: nessuno.

## Caso 5 — Integrazione di main nel refactor a livelli (PR #1)

**Data**: 20/10/2026 — **Chi**: Nicolò Florean

**Cosa abbiamo chiesto**: come risolvere i 5 conflitti tra la PR #1 e `main`
(.gitignore, README.md, docs/api.md, docs/dato-model.md, src/server.ts),
tenendo i livelli della PR e la separazione app.ts / server.ts di `main`.

**Cosa abbiamo ottenuto**: la scelta file per file — server.ts, README.md e
docs/api.md da main; app.ts riscritto con i router e il ramo SyntaxError;
.gitignore con le righe di entrambi; dato-model.md tenuto e data-model.md tolto.

**Cosa abbiamo verificato e come**:
- `npm test`: 10/10; `npx tsc --noEmit`: nessun errore
- `npm run build`: dist/ contiene controllers, services e repositories
- controprova: tolto il ramo SyntaxError da `src/app.ts`, `npm test` è passato a
  9 pass / 1 fail con "con JSON malformato risponde 400, non 500"; rimesso il
  blocco, 10/10

**Cosa abbiamo tenuto o corretto, e perché**: tenuto `dato-model.md`, che è la
versione di `main` e che il docente ha giudicato ben fatto (sostantivi scartati,
cosa va nel database), e tolto `data-model.md`, la nostra bozza che quelle parti
non conteneva. Su server.ts, README.md e docs/api.md abbiamo preso `main`,
perché Gianmarco li riscrive nei passi G2 e G3: fondere adesso sarebbe lavoro
buttato. app.ts invece è rimasto quello della PR, con i router e il ramo
SyntaxError, senza il quale un corpo non JSON diventerebbe un 500.

**Dati sensibili nei prompt**: nessuno.

## Caso 6 — Esito calcolato dal server e storico non modificabile

**Data**: 04/11/2026 — **Chi**: Gianmarco Tonelli

**Cosa abbiamo chiesto**: come correggere la POST che riceveva l'esito dal
client (riscontro del docente del 15/10/2026: "l'esito lo calcola il server"),
mantenendo i livelli controller / servizio / repository della PR #1.

**Cosa abbiamo ottenuto**: tabella `access_events` con i codici di badge e
varco come testo e due trigger che rifiutano UPDATE e DELETE; motore di
decisione come funzione pura in `src/domain/accessDecision.ts`; due repository,
un servizio e un controller per `/api/access-events`; 24 test; `docs/api.md`
compilato sul template del corso; diagramma dei requisiti aggiornato.

**Cosa abbiamo verificato e come**:
- `npm test`: 24/24; `npx tsc --noEmit`: nessun errore
- controprova: commentata la regola "badge disattivato" nel motore, il test
  unitario corrispondente è fallito; ripristinata, tutti i test sono tornati
  verdi
- prova manuale con `curl` sui dati di `dati_db_test.sql`: BADGE-TEST-001 su
  VARCO-LAB-01 riceve ACCESS_GRANTED; un badge inesistente con
  `"result": "ACCESS_GRANTED"` nel corpo riceve ACCESS_DENIED, "badge
  sconosciuto": l'esito inviato dal client è ignorato

**Cosa abbiamo tenuto o corretto, e perché**: abbiamo tenuto i codici di badge
e varco come testo nello storico, invece di chiavi esterne, perché anche un
badge o un varco sconosciuto deve lasciare una riga (voce 2 del backlog).
Abbiamo deciso che un accesso negato risponda 201 e non 403: la richiesta è
valida ed è stato creato un evento; il 403 vorrebbe dire che il client non può
chiamare l'API. Abbiamo messo le regole in una funzione pura separata, così si
testano senza database e la stessa richiesta dà sempre lo stesso esito.

**Dati sensibili nei prompt**: nessuno.

## Caso 7 — Registro delle modifiche alle autorizzazioni

**Data**: 04/11/2026 — **Chi**: Nicolò Florean

**Cosa abbiamo chiesto**: come prevedere un registro immutabile delle modifiche
alle autorizzazioni prima degli endpoint che le creano e le revocano.

**Cosa abbiamo ottenuto**: la tabella `authorization_changes`, con azione
`CREATED`/`REVOKED`, autore obbligatorio e timestamp del database, due trigger
che rifiutano UPDATE e DELETE, cinque test e l'aggiornamento del modello dati.

**Cosa abbiamo verificato e come**:
- il test di baseline ha superato 24 test; dopo l'aggiunta, `npm test` ha
  superato 29 test, inclusi i cinque test del registro;
- `npm run typecheck`, `npm run build` e `git diff --check` sono terminati senza
  errori;
- nella controprova controllata, rimossi temporaneamente i trigger, il test di
  immutabilità è fallito; i trigger sono stati ripristinati prima del commit.

**Cosa abbiamo tenuto o corretto, e perché**: `changed_by` resta testo perché
gli operatori e il login non esistono ancora; quando arriverà l'autenticazione
potrà essere collegato all'identità dell'operatore senza anticipare T06.

**Dati sensibili nei prompt**: nessuno.

## Caso 8 — Chiave del lettore badge (T10)

**Data**: 04/11/2026 — **Chi**: Gianmarco Tonelli

**Cosa abbiamo chiesto**: come far accettare POST /api/access-events solo al
lettore badge, con una chiave condivisa e non con il login degli operatori (T10).

**Cosa abbiamo ottenuto**: SIMULATOR_API_KEY obbligatoria in .env; un middleware
che confronta l'header X-API-Key con timingSafeEqual e risponde 401; un
UnauthorizedError nella gerarchia degli errori; due test nuovi; api.md e README
aggiornati.

**Cosa abbiamo verificato e come**:
- npm test 26/26; npx tsc --noEmit senza errori
- controprova: tolto requireSimulatorKey dalla rotta, i 2 test della chiave sono
  falliti; rimesso, 26/26
- curl senza chiave → 401; curl con la chiave del nostro .env → ACCESS_GRANTED
- senza SIMULATOR_API_KEY in .env il server non parte

**Cosa abbiamo tenuto o corretto, e perché**: la chiave protegge solo la POST,
perché la GET dello storico la useranno gli operatori e la proteggerà il loro
login (T06/T07); una richiesta senza chiave non viene registrata nello storico,
perché non arriva da un lettore badge e quindi non è un tentativo di accesso.

**Dati sensibili nei prompt**: nessuno; la chiave vera sta solo nel nostro .env.

## Caso 9 — Login degli operatori (T06)

**Data**: 04/11/2026 — **Chi**: Nicolò Florean

**Cosa abbiamo chiesto**: come aggiungere il login degli operatori senza
salvare password in chiaro e senza librerie esterne.

**Cosa abbiamo ottenuto**: tabella `operators` con hash scrypt e ruolo, sessioni
in memoria con token casuali, `POST /api/auth/login`, il comando
`npm run crea-operatore` e cinque test dedicati.

**Cosa abbiamo verificato e come**:
- `npm test`, `npm run typecheck`, `npm run build` e `git diff --check`;
- prova controllata del comando di creazione e del login, inclusi i due 401
  indistinguibili per password errata e utente inesistente;
- controprova rimuovendo temporaneamente la verifica della password: il test
  della password errata è fallito, poi il codice è stato ripristinato.

**Cosa abbiamo tenuto o corretto, e perché**: le sessioni restano in memoria,
come deciso nel modello dati, così non persistono token utilizzabili; il
messaggio unico per gli errori di autenticazione evita di rivelare quali
username esistono.

**Dati sensibili nei prompt**: nessuno; solo password di prova inventate.

## Caso 10 — Controllo dei ruoli (T07)

**Data**: 04/11/2026 — **Chi**: Nicolò Florean

**Cosa abbiamo chiesto**: come proteggere lo storico con il login della T06 e i
ruoli, distinguendo chi non è autenticato (401) da chi non ha il ruolo (403).

**Cosa abbiamo ottenuto**: il middleware `requireRole`, `ForbiddenError` (403),
la GET dello storico riservata a `admin_sicurezza`, quattro test nuovi e i test
esistenti aggiornati per fare il login. La POST resta protetta solo dalla
chiave del lettore badge.

**Cosa abbiamo verificato e come**:
- il baseline `npm test` era 36/36; dopo le modifiche `npm run typecheck`,
  `npm test` (40/40) e `npm run build` sono terminati senza errori;
- prova manuale controllata con database temporaneo e password inventate:
  GET senza token → 401, login admin con token di 64 caratteri e GET → 200,
  login tecnico e GET → 403;
- controprova: rimosso temporaneamente solo `requireRole("admin_sicurezza")`
  dalla GET, sono falliti i tre test T07 di 401/403 (37 passati, 3 falliti);
  ripristinato il file e rieseguiti i test con 40/40;
- `git diff --check` non ha segnalato errori.

**Cosa abbiamo tenuto o corretto, e perché**: `responsabile_area` non è ancora
ammesso perché vede solo le proprie aree; la T18 aggiungerà il filtro prima di
abilitarlo allo storico. Il token resta in memoria e i dati manuali erano
temporanei.

**Dati sensibili nei prompt**: nessuno; solo password, token e database
temporanei inventati, senza chiavi reali.

## Caso 11 — Simulatore del lettore badge (T11)

**Data**: 04/11/2026 — **Chi**: Gianmarco Tonelli

**Cosa abbiamo chiesto**: un simulatore separato dal backend che legga gli
scenari da un file, li mandi all'API con la chiave del lettore e gestisca il
backend spento senza bloccarsi (T11).

**Cosa abbiamo ottenuto**: simulator/simulate.ts e simulator/scenari.json con 10
scenari (3 concessi, 7 negati: uno per ogni motivo di rifiuto), il comando
npm run simulate, un dipendente sospeso in dati_db_test.sql per lo scenario
"dipendente non attivo".

**Cosa abbiamo verificato e come**:
- con il backend acceso e i dati di prova: Esiti come attesi 10/10
- con il backend spento: messaggio "backend non raggiungibile", varco lasciato
  chiuso, il simulatore si ferma
- con una chiave sbagliata: messaggio "chiave rifiutata (401)"
- controprova: cambiato l'esito atteso del primo scenario, il simulatore lo ha
  segnato con ✗ e ha dato 9/10; ripristinato, 10/10

**Cosa abbiamo tenuto o corretto, e perché**: gli orari negli scenari sono fissi,
così l'esito non cambia con la data della demo; il simulatore usa il backend
solo via HTTP, così i lettori reali potranno sostituirlo senza toccare il
backend (RNF7); oltre 5 secondi senza risposta il varco resta chiuso
(fail-closed, RNF1).

**Dati sensibili nei prompt**: nessuno.


## Caso 12 — Test dei tempi di risposta e dello storico sotto carico (T16)

**Data**: 18/11/2026 — **Chi**: Gianmarco Tonelli

**Cosa abbiamo chiesto**: i test della T16: risposta entro 5 secondi (RNF1),
N richieste che producono N righe di storico, storico non modificabile, anche
con molte richieste nello stesso momento.

**Cosa abbiamo ottenuto**: tests/tempi.test.ts con 4 test: una richiesta entro
5 secondi, 50 richieste insieme entro 5 secondi, 30 richieste insieme che
producono 30 righe, UPDATE e DELETE rifiutati senza modificare lo storico.

**Cosa abbiamo verificato e come**:
- npm test 44/44; npx tsc --noEmit senza errori
- controprova: con la soglia abbassata a 1 ms i 2 test dei tempi sono falliti;
  rimessa a 5000 ms, 44/44

**Cosa abbiamo tenuto o corretto, e perché**: abbiamo provato anche 50 richieste insieme e non solo una alla volta, perché più varchi possono leggere un badge nello stesso momento e nessuna richiesta deve andare persa né superare i 5 secondi.

**Dati sensibili nei prompt**: nessuno.

## Caso 13 — Stato del sistema (T17)

**Data**: 18/11/2026 — **Chi**: Gianmarco Tonelli

**Cosa abbiamo chiesto**: lo stato dettagliato del sistema della T17: riservato
agli amministratori, con lo stato del database e l'ora dell'ultimo evento
ricevuto dal simulatore, mentre /health resta pubblico.

**Cosa abbiamo ottenuto**: GET /api/status con requireRole per admin_tecnico e
admin_sicurezza; repository con SELECT 1 e MAX(recorded_at); servizio che, se
il database non risponde, lo dice invece di andare in errore; 6 test; la
sezione in docs/api.md.

**Cosa abbiamo verificato e come**:
- npm test 50/50; npx tsc --noEmit senza errori
- controprova: tolto requireRole dalla rotta, i test del 401 e del 403 sono
  falliti; ripristinato, 50/50

**Cosa abbiamo tenuto o corretto, e perché**: con il database spento la rotta risponde comunque 200 con "non raggiungibile" invece di un errore 500, perché è proprio il momento in cui l'amministratore tecnico ha bisogno di sapere cosa non funziona.

**Dati sensibili nei prompt**: nessuno.

## Caso 14 — Creazione delle autorizzazioni (T12)

**Data**: 18/11/2026 — **Chi**: Nicolò Florean

**Cosa abbiamo chiesto**: implementare `POST /api/authorizations` (solo `admin_sicurezza`) per autorizzare un badge su un'area con date di inizio/fine facoltative, `GET /api/authorizations` per l'elenco, e registrare ogni creazione nel registro `authorization_changes` con autore e timestamp nella stessa transazione.

**Cosa abbiamo ottenuto**: `ConflictError` (409), repository `createWithChange` con transazione `BEGIN/COMMIT/ROLLBACK`, servizio con validazione date e controllo duplicati, controller protetto da `requireRole("admin_sicurezza")`, 8 test nuovi, documentazione in `docs/api.md`.

**Cosa abbiamo verificato e come**:
- `npx tsc --noEmit` → 0 errori; `npm test` → **48/48 pass**, 0 fail (baseline 40/40 + 8 T12).
- Controprova: commentata la riga di insert in `authorization_changes` → il test "il registro delle modifiche riporta chi ha creato l'autorizzazione e quando" fallisce (`0 !== 3` righe); ripristinato → 48/48.
- Prova manuale con database temporaneo e curl:
  - `POST /api/authorizations` senza token → **401**
  - con token `admin_sicurezza` → **201**, corpo con `id`, `badge_id`, `area_id`
  - duplicato stesso badge+area → **409**
  - richiesta simulatore su quel varco → **ACCESS_GRANTED** con reason "autorizzazione valida"
  - `authorization_changes` → 1 riga `CREATED` con `changed_by="admin.manuale"` e timestamp
- `git diff --check` non ha segnalato errori.

**Cosa abbiamo tenuto o corretto, e perché**: la transazione garantisce atomicità: se l'insert nel registro fallisse dopo quello dell'autorizzazione, avremmo un permesso senza traccia di chi l'ha dato; con `BEGIN` / `ROLLBACK` succedono tutte e due o nessuna. `changed_by` proviene dalla sessione (`res.locals.operator.username` messo da `requireRole`), non dal client → non falsificabile. `ConflictError` 409 per coppia badge-area già autorizzata (stesso messaggio che Dario userà in T08, nessuna collisione git provata a unire i due branch).

**Dati sensibili nei prompt**: nessuno; solo password, token e database temporanei inventati, senza chiavi reali.

## Caso 15 — Revoca delle autorizzazioni (T13)

**Data**: 18/11/2026 — **Chi**: Nicolò Florean

**Cosa abbiamo chiesto**: revocare un'autorizzazione segnandone la data di revoca senza cancellare la riga, scrivere `REVOKED` nel registro delle modifiche con chi e quando, esporre l'API per consultare il registro, e verificare che la richiesta successiva sia negata senza alterare lo storico già registrato.

**Cosa abbiamo ottenuto**: `POST /api/authorizations/:id/revoke` e `GET /api/authorizations/changes` (solo `admin_sicurezza`), repository `revokeWithChange` con la stessa transazione `BEGIN/COMMIT/ROLLBACK` della creazione, `NotFoundError` 404 e `ConflictError` 409 per revoca inesistente o doppia, 3 test nuovi, documentazione in `docs/api.md`.

**Cosa abbiamo verificato e come**:
- `npm run typecheck` → 0 errori; `npm test` → **61/61 pass** (baseline 58/58 + 3 T13); `npm run build` e `git diff --check` senza errori.
- Il test della revoca manda le richieste a un server Express reale su una porta locale: prima confronta tutte le righe di `access_events`, poi revoca, verifica `ACCESS_DENIED` sul varco interessato, `ACCESS_GRANTED` su un altro, che le righe vecchie dello storico sono identiche e che il registro riporta `REVOKED`, `authorization_id` 1, `changed_by="admin.prova"` e un timestamp.
- Controprova: scritto `CREATED` invece di `REVOKED` nell'insert del registro → il test del registro fallisce (60 pass, 1 fail); ripristinato `REVOKED` → 61/61.
- Verificati anche 409 su revoca doppia, 404 su id inesistente, 400 su id non numerico, 401 senza token e 403 con `admin_tecnico`.

**Cosa abbiamo tenuto o corretto, e perché**: `revoked_at` non cancella la riga, così l'elenco e il registro conservano la storia dell'autorizzazione; il motore di decisione considera già `revoked_at`, quindi non è stato toccato. La scrittura nel registro sta nella stessa transazione dell'UPDATE per evitare una revoca senza traccia di chi l'ha fatta. `changed_by` arriva sempre dalla sessione di `requireRole`, non dal client.

## Caso 16 — Console web minima (#67)

**Data**: 18/11/2026 — **Chi**: Gianmarco Tonelli

**Dove**: `public/` (index.html, style.css, app.js), `src/app.ts`,
`tests/console.test.ts`, README e `docs/api.md`.

**Cosa abbiamo chiesto**: una console web minima senza framework né
dipendenze nuove, servita dal backend: login con `POST /api/auth/login` e
storico con `GET /api/access-events`, con negati e concessi distinguibili e
messaggi chiari per credenziali sbagliate, sessione scaduta e ruolo non ammesso.

**Cosa abbiamo ottenuto**: tre file statici in `public/` serviti con
`express.static`, il token tenuto solo in una variabile della pagina, 4 test
di integrazione, la sezione nel README e in `docs/api.md`.

**Cosa abbiamo verificato e come**:
- `npm run typecheck` senza errori; `npm test` 80/80 (76 + 4 nuovi)
- controprova: commentato `express.static`, 2 test falliti; ripristinato, 80/80
- prova nel browser con operatori creati da `npm run crea-operatore` e lo
  storico prodotto da `npm run simulate`: password sbagliata → “credenziali
  non valide”; `admin_tecnico` → messaggio di ruolo non ammesso;
  `admin_sicurezza` → tabella con i negati in rosso; backend riavviato →
  “sessione scaduta”, ritorno al login

**Esito**: tenuto, con una correzione.

**Cosa abbiamo tenuto o corretto, e perché**: la prima versione calcolava la
cartella `public` con `import.meta.url`, ma il progetto compila in CommonJS e
`npm run typecheck` l'ha rifiutata (errore TS1470). Corretto con
`express.static("public")`, relativo alla radice del repo come già fa `db.ts`
con `schema.sql`. Le celle della tabella usano `textContent` e non
`innerHTML`, così un codice badge con dentro dell'HTML viene mostrato come
testo e non eseguito. Il token non è salvato in `localStorage`: ricaricando la
pagina si rifà il login, che è più sicuro su un PC condiviso in portineria.

**Dati sensibili nei prompt**: nessuno; operatori e password inventati, solo
dati di prova.

## Caso 17 — Bug degli orari senza fuso (lezione 8, #68)

**Data**: 18/11/2026 — **Chi**: Gianmarco Tonelli

**Dove**: `schema.sql` (default di `recorded_at` e `changed_at`), `tests/orari.test.ts`,
`tests/authorization-changes.test.ts`, `docs/bug-report-01.md`.

**Cosa abbiamo chiesto**: di verificare se il formato di `recorded_at` (senza fuso)
fosse un bug reale, di riprodurlo con chiamate all'API e di proporre un test di
regressione e la correzione minima.

**Cosa abbiamo ottenuto**: i passi di riproduzione, il test `tests/orari.test.ts`,
la modifica dei due `DEFAULT` con `strftime('%Y-%m-%dT%H:%M:%fZ', 'now')` e la bozza
del bug report.

**Cosa abbiamo verificato e come**:
- bug riprodotto sull'API: `recorded_at` `2026-11-18 12:54:34` accanto a
  `requested_at` con la `Z`; letto con fuso Europe/Rome sembra un'ora prima
- test prima della correzione: 0 passati, 3 falliti; dopo: 3 passati; tolta e
  rimessa la correzione per controprova
- facendo girare la suite è fallito anche un test vecchio di
  `authorization-changes` che fissava il formato sbagliato: aggiornato
- `npm run typecheck` pulito, `npm test` 79/79
- un database già esistente mantiene il vecchio default (`CREATE TABLE IF NOT EXISTS`):
  scritto nel bug report, va ricreato il file locale

**Esito**: tenuto, con l'aggiornamento del test vecchio.

**Cosa abbiamo tenuto o corretto, e perché**: la correzione sta dove il dato nasce
(lo schema), così tutti gli orari salvati hanno lo stesso formato ISO di
`toISOString()`; il test la blocca contro regressioni.

**Dati sensibili nei prompt**: nessuno, solo dati di prova.

## Caso 18 — Configurazione per ambiente e guasto diagnosticato (#71, laboratorio 6)

**Data**: 01/12/2026 — **Chi**: Dario D'Alessandro

**Dove**: `.env.example`, `config/test.env`, `src/config.ts`,
`src/middleware/simulatorKey.ts`, `simulator/simulate.ts`, `package.json`,
`tests/unit/config.test.ts`, `docs/configuration.md`, README e `docs/api.md`.

**Cosa abbiamo chiesto**: a Claude Code di separare la configurazione per ambiente
(DEV e TEST) senza segreti nel codice, di fermare il server all'avvio se una
variabile manca o non è valida, e di documentare variabili e guasto nel formato
del laboratorio 6.

**Cosa abbiamo ottenuto**: `config/test.env` versionato con valori di prova,
`config/dev.env` ignorato da git, i comandi `dev:test` e `simulate:test`,
`config.ts` che elenca tutti i problemi e si ferma, 4 test e `docs/configuration.md`.

**Cosa abbiamo verificato e come**:
- `npm run typecheck` senza errori; `npm test` 87/87 (`test:unit` 13/13)
- `npm run dev` risponde su 3000 e `npm run dev:test` su 3100 (`/health` → `{"status":"ok"}`)
- `PORT=abc npx tsx src/server.ts` si ferma con "Configurazione non valida" e il motivo
- guasto riprodotto: `PORT` cambiata in `config/test.env` senza cambiare
  `SIMULATOR_URL`, il simulatore dice "backend non raggiungibile"; trovato con
  curl, log e grep, corretto con una sola riga

**Esito**: tenuto, con correzioni.

**Cosa abbiamo tenuto o corretto, e perché**: con `PORT=` vuota il vecchio
`config.ts` faceva partire il server su una porta a caso, e con `PORT=abc`
crollava dentro Express: ora entrambi i casi fermano l'avvio con un messaggio
chiaro (3 dei 4 test nuovi fallivano con il vecchio codice). Il test della
configurazione è stato messo in `tests/unit/`, perché dopo la #70 i test
sono divisi. Nel documento del guasto abbiamo corretto la frase che diceva
"introdotto da un compagno": l'ha introdotto la preparazione con l'AI.

**Dati sensibili nei prompt**: nessuno; `config/test.env` contiene solo valori
di prova e la chiave di DEV resta in `config/dev.env`, fuori da git.

## Caso 19 — Dockerfile e manifest Kubernetes del backend (#66, laboratorio 5)

**Data**: 01/12/2026 — **Chi**: Gianmarco Tonelli

**Dove**: `Dockerfile`, `.dockerignore`, `k8s/` (ConfigMap, Secret di esempio,
PVC, Deployment, Service, Ingress), `src/server.ts`, `docs/deploy-microk8s.md`, README.

**Cosa abbiamo chiesto**: a Claude Code un'immagine del backend senza segreti
dentro, con utente non root, e i manifest per MicroK8s con il database su disco
persistente.

**Cosa abbiamo ottenuto**: Dockerfile in due fasi (`node:24.13.1-alpine3.22`,
utente `node`), manifest con 1 replica e strategia `Recreate` (SQLite non regge
due Pod che scrivono lo stesso file), gestione di SIGTERM in `server.ts`.

**Cosa abbiamo verificato e come**:
- il 18/11 con Docker: build riuscita, `whoami` → `node`, `/health` →
  `{"status":"ok"}`, simulatore 10/10, dati presenti dopo il riavvio del container
- `docker stop`: con il gestore di SIGTERM esce con codice 0, senza viene ucciso (137)
- manifest: YAML valido e nomi coerenti (label, porte, ConfigMap/Secret/PVC) controllati con uno script
- `npm run typecheck` pulito, `npm test` 87/87
- **non ancora verificato**: la prova su un cluster MicroK8s vero

**Esito**: tenuto, con correzioni.

**Cosa abbiamo tenuto o corretto, e perché**: la prima proposta aveva 2 repliche,
portate a 1 per via di SQLite; aggiunto il gestore di SIGTERM dopo aver visto che
`docker stop` uccideva il processo. `.dockerignore` esclude `.env.*` e quindi
anche `config/dev.env` della #71.

**Dati sensibili nei prompt**: nessuno; il Secret nel repo ha un valore finto.

## Caso 20 — Storico limitato per il responsabile di area (T18, #69)

**Data**: 01/12/2026 — **Chi**: Nicolò Florean, con Claude Code (Claude Opus 5.5)

- **Dove**: `schema.sql` (tabella `area_managers`),
  `src/repositories/accessEvents.repository.ts` (`findByManager`),
  `src/services/accessEvents.service.ts` (`listEvents`),
  `src/controllers/accessEvents.controller.ts` (ruoli ammessi su
  `GET /api/access-events`), `tests/integration/responsabile-storico.test.ts`, `docs/`.
- **Chiesto**: a Claude Code abbiamo dato la specifica della issue #69 con il
  contesto del progetto: architettura a livelli con l'SQL solo nei repository,
  `requireRole` che mette la sessione in `res.locals.operator`, RF7. Abbiamo
  chiesto: una tabella che associa operatori e aree; `GET /api/access-events`
  ammessa anche a `responsabile_area` con il filtro nella query; responsabile
  senza aree → `[]`; `admin_sicurezza` vede tutto; `admin_tecnico` resta 403;
  la POST invariata; i 6 test della checklist.
- **Ottenuto**:
  - la tabella `area_managers (operator_id, area_id)` con chiave primaria sulla
    coppia e chiavi esterne verso `operators` e `areas`;
  - la query con `WHERE area_id IN (SELECT area_id FROM area_managers WHERE
    operator_id = ?)`;
  - `listEvents` che sceglie la query in base al ruolo;
  - il controller con `requireRole("admin_sicurezza", "responsabile_area")`;
  - 6 test di integrazione e l'aggiornamento di `data-model.md`, `api.md` e
    `use-cases.md`.
- **Verificato**:
  - `npm run typecheck` senza errori; `npm test` passato da 83 a 89 test, 0
    falliti;
  - controprova: con il servizio che dà al responsabile `findAll()` (cioè senza
    filtro) falliscono 3 dei 6 test nuovi (area 1, senza aree, varco
    sconosciuto); passano solo admin, tecnico e 401, che non dipendono dal
    filtro. Quindi i test dimostrano davvero il filtro;
  - prova a mano su un database file con `dati_db_test.sql`, il simulatore
    (10/10) e `curl`: l'admin vede 10 eventi, sulle aree 1, 2, 4 e 6 più
    quelli senza area (varco sconosciuto); il responsabile senza aree riceve `[]`; dopo l'assegnazione
    dell'area 1 (Uffici) riceve solo i 4 eventi di `VARCO-UFF-NORD`. Una seconda
    assegnazione della stessa area viene rifiutata da `UNIQUE constraint failed`.
- **Esito**: tenuto.
- **Perché**: il filtro è nella query, quindi non si aggira chiamando l'API a
  mano. Gli eventi con `area_id` NULL restano fuori da soli, perché
  `NULL IN (...)` non è mai vero. Nessun test esistente è cambiato.

## Caso 21 — Assegnazione dell'area scritta con le virgolette sbagliate (T18, da correggere)

**Data**: 01/12/2026 — **Chi**: Nicolò Florean, con Claude Code

- **Dove**: lo script SQL usato per la prova a mano del Caso 20 (assegnare
  l'area 1 al responsabile `resp.uffici`). Non è codice del repository.
- **Chiesto**: di preparare la prova a mano: creare un responsabile, assegnargli
  un'area con SQL, chiamare l'API con il suo token.
- **Ottenuto**: `INSERT INTO area_managers (operator_id, area_id) SELECT id, 1
  FROM operators WHERE username = "resp.uffici"`, con la stringa tra virgolette
  doppie.
- **Verificato**: eseguendolo, SQLite ha risposto `no such column:
  "resp.uffici"`. Le virgolette doppie in SQL indicano un nome di colonna, non
  un testo. Il responsabile quindi era rimasto senza aree, e la chiamata all'API
  dava `[]`: corretto per un responsabile senza aree, ma non era la prova che
  volevamo fare. Corretto con le virgolette singole (`'resp.uffici'`) e
  rieseguito: l'area risulta assegnata e l'API restituisce solo gli eventi
  dell'area 1.
- **Esito**: corretto.
- **Perché**: è l'errore che si vede solo eseguendo. Lo stesso SQL, scritto in
  un test con le virgolette giuste, passava. Da allora in SQL i testi vanno tra
  virgolette singole.

## Caso 22 — Debug: la controprova non tornava verde (T18)

**Data**: 01/12/2026 — **Chi**: Nicolò Florean, con Claude Code

- **Dove**: `src/services/accessEvents.service.ts`, durante la controprova del
  Caso 20.
- **Chiesto**: di togliere temporaneamente il filtro per vedere quali test
  falliscono, e poi rimetterlo.
- **Ottenuto**: il filtro tolto con una modifica di una riga, e poi rimesso
  con `git checkout src/services/accessEvents.service.ts`.
- **Verificato**:
  - Sintomo: anche dopo il ripristino i test nuovi davano ancora 3 falliti su 6.
  - Ipotesi 1: un test sbagliato. Scartata: prima della controprova gli stessi
    test passavano 6/6.
  - Ipotesi 2: `git checkout` aveva rimesso la versione del file salvata
    nell'indice, cioè quella di prima della T18, perché le modifiche della T18
    non erano ancora committate né aggiunte con `git add`. Confermata:
    `grep findByManager` sul servizio non trovava niente.
  - Rimessa la versione con il filtro da una copia fatta prima della
    controprova: typecheck pulito e 6/6.
- **Esito**: corretto. `git checkout` sul file aveva cancellato le modifiche
  non committate.
- **Perché**: per una controprova su un file non ancora committato si fa prima
  una copia, oppure si committa; `git checkout <file>` non ripristina "la
  versione di prima della controprova".

### Log dei test generati (T18)

| Test | Tipo | Verificato come | Esito | Perché |
|---|---|---|---|---|
| vede solo gli eventi delle sue aree: area 1 sì, area 2 no | integrazione | fallisce senza filtro, passa con il filtro | tenuto | controlla gli `area_id`, non solo il numero di righe |
| un responsabile senza aree assegnate riceve 200 e una lista vuota | integrazione | fallisce senza filtro | tenuto | è il caso limite richiesto dal cliente: vuoto, non tutto |
| un evento su un varco sconosciuto non arriva al responsabile | integrazione | fallisce senza filtro | tenuto | copre `area_id` NULL |
| l'amministratore sicurezza vede ancora tutti gli eventi | integrazione (regressione) | passa con e senza filtro, 4 eventi su aree 1, 1, 2 e NULL | tenuto | protegge il comportamento di prima |
| l'amministratore tecnico riceve ancora 403 | integrazione (negativo) | passa | tenuto | il ruolo non ammesso resta fuori |
| senza login la risposta è ancora 401 | integrazione (negativo) | passa, corpo `{ "error": "login richiesto" }` | tenuto | regressione su T07 |

### Feature sviluppata con l'AI — revisione del team (T18)

- **Feature**: T18, storico limitato per il responsabile di area (#69, #28).
- **Generata da**: Claude Code, su richiesta del team, con la specifica della
  #69.
- **Letta riga per riga da**: Nicolò (da confermare prima del merge).
- **Revisionata da**: Dario, nella PR; qui va scritto cosa è cambiato durante
  la review.

## Caso 23 — Autorizzazioni limitate per il responsabile di area (T19, #29)

**Data**: 01/12/2026 — **Chi**: Nicolò Florean, con Claude Code (Claude Opus 5.5)

- **Dove**: `src/repositories/areaManagers.repository.ts` (`managesArea`),
  `src/services/authorizations.service.ts` (`checkArea`, chiamato da creazione e
  revoca), `src/controllers/authorizations.controller.ts` (ruoli ammessi),
  `tests/integration/responsabile-autorizzazioni.test.ts`, `docs/api.md`,
  `docs/use-cases.md`.
- **Chiesto**: partendo dalla T18 (tabella `area_managers`), di permettere al
  responsabile di creare e revocare autorizzazioni solo sulle sue aree, con 403
  su un'area non sua e la revoca valida dalla richiesta di accesso successiva,
  come nel "Fatto quando" della #29. L'SQL doveva restare nei repository, e la
  regola "quale area è sua" nel servizio.
- **Ottenuto**:
  - `managesArea(operatorId, areaId)` nel repository;
  - nel servizio, `checkArea(actor, areaId)`: l'admin passa sempre, il
    responsabile solo se l'area è sua, altrimenti `ForbiddenError`;
  - le funzioni del servizio ricevono la sessione intera (`actor`) invece del
    solo username, che resta quello scritto nel registro;
  - nel controller, `POST` e revoca ammesse anche a `responsabile_area`; gli
    elenchi restano all'admin;
  - 5 test.
- **Verificato**:
  - `npm run typecheck` senza errori; `npm test` passato da 89 a 94 test, 0
    falliti (nessun test esistente cambiato);
  - controprova: con `checkArea` che lascia passare tutti falliscono 2 dei 5
    test nuovi, cioè la creazione e la revoca su un'area non sua; ripristinato,
    5/5;
  - nel test sul 403 si controlla che nel database non cambi niente: stesso
    numero di righe in `authorizations` e in `authorization_changes`, e l'accesso
    resta negato.
- **Esito**: tenuto.
- **Perché**: il controllo dell'area arriva subito dopo la validazione dei
  tipi, prima dei controlli su badge e duplicati. Così il responsabile non
  scopre niente sulle aree degli altri: anche un'area inesistente gli risponde
  403, non 400. Nella revoca il 404 viene prima del 403, perché per sapere
  l'area serve leggere l'autorizzazione; lo abbiamo lasciato così e lo
  segnaliamo nella review.

### Log dei test generati (T19)

| Test | Tipo | Verificato come | Esito | Perché |
|---|---|---|---|---|
| crea un'autorizzazione sulla sua area: 201, accesso concesso, registro con il suo nome | integrazione | passa; controlla anche `changed_by = resp.lab` | tenuto | primo punto del "Fatto quando" |
| su un'area non sua riceve 403 e nel database non cambia niente | integrazione (negativo) | fallisce senza `checkArea` | tenuto | secondo punto; verifica anche l'assenza di scritture |
| la revoca di un'autorizzazione della sua area vale dalla richiesta successiva | integrazione | `ACCESS_GRANTED` prima, `ACCESS_DENIED` dopo | tenuto | terzo punto; l'autorizzazione è creata dall'admin, quindi conta l'area, non chi l'ha creata |
| non può revocare un'autorizzazione di un'area non sua | integrazione (negativo) | fallisce senza `checkArea` | tenuto | la revoca è protetta come la creazione |
| l'amministratore sicurezza continua a gestire qualunque area | integrazione (regressione) | passa con e senza `checkArea` | tenuto | protegge il comportamento della T12 |

## Caso 24 — Consultazione dello storico con filtri (T14, #24)

**Data**: 01/12/2026 — **Chi**: Dario D'Alessandro, con Claude Code (Claude Opus 5.5)

- **Dove**: `src/repositories/accessEvents.repository.ts` (`find` con
  `EventFilters`, al posto di `findAll` e `findByManager`),
  `src/services/accessEvents.service.ts` (`parseFilters`, `listEvents`),
  `src/controllers/accessEvents.controller.ts` (passa `req.query`),
  `tests/integration/storico-filtri.test.ts`, `docs/api.md`.
- **Chiesto**: a Claude Code abbiamo dato la issue #24 e il codice della T18.
  Abbiamo chiesto filtri in query string su `GET /api/access-events` (`badge`,
  `door`, `area`, `from`, `to`, `result`), combinabili tra loro e con la
  restrizione per aree del responsabile, query sempre parametrizzate, `400` con
  messaggio chiaro per i valori non validi, nessuna rotta di modifica, test per
  ogni filtro.
- **Ottenuto**:
  - una sola funzione `find(filters, managerId?)` nel repository, che compone
    il `WHERE` con pezzi di testo fissi e mette ogni valore in un parametro `?`;
  - la validazione in `parseFilters`, con `400` anche per filtri sconosciuti,
    ripetuti o vuoti (un errore di battitura non deve restituire tutto lo
    storico);
  - 23 test di integrazione e la documentazione in `api.md`.
- **Verificato**:
  - `npm run typecheck` senza errori; `npm test` passato da 89 a 112, 0 falliti;
    il test esistente "PUT e DELETE sull'API rispondono 404" passa ancora;
  - controprova 1: tolto dal repository il filtro `result`, falliscono 4 test
    (solo negati, solo concessi, filtro combinato, negati del responsabile);
  - controprova 2: ignorata la restrizione del responsabile, falliscono 2 test
    (negati dell'area 1, area non sua → `[]`);
  - prima delle controprove abbiamo copiato i file (lezione del Caso 22) e
    dopo li abbiamo confrontati con `diff`: identici, 112/112;
  - un valore come `' OR '1'='1` nel filtro `badge` restituisce `[]`: è
    trattato come testo, non entra nella query.
- **Esito**: tenuto, con una correzione.
- **Perché / correzione**: nella prima versione `to=2026-11-03` diventava
  `2026-11-03T00:00:00.000Z`, cioè la mezzanotte iniziale: l'evento delle 08:00
  del 03/11 restava fuori. Tutti i test passavano, perché usavano date con
  l'ora. L'abbiamo visto provando `?from=2026-11-02&to=2026-11-03`, che
  restituiva solo il 02/11. Corretto: con la sola data, `to` vale fino a
  `23:59:59.999` di quel giorno (UTC). Aggiunto il test, che senza la
  correzione fallisce (controprova 3).

### Log dei test generati (T14)

| Test | Tipo | Verificato come | Esito | Perché |
|---|---|---|---|---|
| senza filtri restituisce tutto lo storico | integrazione (regressione) | passa, 5 eventi dal più recente | tenuto | i filtri non cambiano il comportamento di prima |
| badge / door / area | integrazione | controlla i campi di ogni riga, non solo il numero | tenuto | ogni filtro restituisce solo eventi che lo soddisfano |
| from e to, anche aperti da un lato | integrazione | estremi compresi | tenuto | periodo richiesto dalla issue |
| to con la sola data | integrazione | fallisce senza la correzione | aggiunto dopo la correzione | copre il caso che i primi test non vedevano |
| result=ACCESS_DENIED / ACCESS_GRANTED | integrazione | fallisce senza il filtro result | tenuto | "filtrando per negati tornano solo ACCESS_DENIED" |
| filtri combinati | integrazione | fallisce senza il filtro result | tenuto | i filtri vanno in AND |
| nessuna corrispondenza → `[]` | integrazione | passa | tenuto | 200 con lista vuota, non 404 |
| valore con SQL dentro | integrazione (sicurezza) | restituisce `[]` | tenuto | dimostra la query parametrizzata |
| responsabile: negati della sua area, area non sua → `[]` | integrazione | fallisce senza la restrizione | tenuto | i filtri non scavalcano la T18 |
| 8 casi di filtro non valido → 400 | integrazione (negativo) | controlla anche il messaggio | tenuto | errori comprensibili, non 500 |
| senza login → 401 | integrazione (negativo) | passa | tenuto | regressione su T07 |

### Feature sviluppata con l'AI — revisione del team (T14)

- **Feature**: T14, consultazione dello storico con filtri (#24).
- **Generata da**: Claude Code, su richiesta del team, con la specifica della
  #24.
- **Letta riga per riga da**: Dario (da confermare prima del merge).
- **Revisionata da**: Gianmarco, nella PR; qui va scritto cosa è cambiato
  durante la review.

## Caso 25 — Dipendenti e badge (T09)

**Data**: 01/12/2026 — **Chi**: Dario D'Alessandro

**Dove**: `src/repositories/employees.repository.ts`,
`src/services/employees.service.ts`, `src/controllers/employees.controller.ts`,
`src/app.ts`, `tests/integration/employees.test.ts`, `docs/api.md`.

**Cosa abbiamo chiesto**: a Claude Code, su richiesta del team, le API della
T09 nello stesso stile della T08 (controller → service → repository, AppError,
`requireRole("admin_sicurezza")`): creare un dipendente con il suo badge,
assegnare un badge dopo, disattivare un badge; secondo badge per lo stesso
dipendente `409` con un messaggio comprensibile, non un errore generico.

**Cosa abbiamo ottenuto**: tre file nuovi per i livelli, quattro rotte
(`GET`/`POST /api/employees`, `POST /api/employees/{id}/badge`,
`POST /api/badges/{id}/deactivate`), dipendente e badge salvati nella stessa
transazione, 13 test in `tests/integration/employees.test.ts`, la sezione in `docs/api.md`.

**Cosa abbiamo verificato e come**:
- `npm run typecheck` senza errori; `npm test` 96/96 (83 di partenza + 13 nuovi)
- controprova sul 409: tolto per prova il controllo nel service, il secondo
  badge arriva al vincolo `UNIQUE` dello schema e la risposta diventa `500`
  (`UNIQUE constraint failed: badges.employee_id`); rimesso il controllo,
  torna `409` con il messaggio
- il badge disattivato: prima della disattivazione la richiesta di accesso è
  `ACCESS_GRANTED`, dopo è `ACCESS_DENIED` con `badge disattivato`
- con un codice badge già usato il dipendente non viene creato (l'elenco ha lo
  stesso numero di righe prima e dopo)

**Esito**: tenuto, con una correzione.

**Cosa abbiamo tenuto o corretto, e perché**: nel test della disattivazione
l'assistente creava l'autorizzazione mandando `badge_code`, ma l'API della T12
vuole `badge_id`: il test è fallito con `400` invece di `201` ed è stato
corretto usando l'id del badge. Il controllo del secondo badge resta nel
service anche se lo schema ha già il vincolo `UNIQUE`: senza, l'utente
riceverebbe un `500` generico invece di un messaggio che spiega cosa fare.

**Dati sensibili nei prompt**: nessuno; nomi ed email inventati
(`@example.test`).

## Caso 26 — Console: viste di configurazione (T15)

**Data**: 01/12/2026 — **Chi**: Gianmarco Tonelli

**Dove**: `public/index.html`, `public/app.js`, `public/style.css`,
`tests/integration/console.test.ts`, README e `docs/api.md`.

**Cosa abbiamo chiesto**: a Claude Code di estendere la console della #67 con
le viste per edifici, aree, varchi, dipendenti e badge, senza framework, senza
regole sui ruoli nel codice della pagina e mostrando gli errori del backend.

**Cosa abbiamo ottenuto**: schede di navigazione, una funzione `api()` unica
che gestisce token, 401 (ritorno al login) ed errori (mostra il campo `error`),
tabelle riempite con `textContent`, form di creazione e pulsanti di
eliminazione o disattivazione; 2 test nuovi.

**Cosa abbiamo verificato e come**:
- `npm run typecheck` pulito, `npm test` 136/136 (2 nuovi)
- nel browser, con un database di prova: login come amministratore sicurezza,
  creazione di un edificio ("Edificio creato." e riga in tabella), elenco dei
  varchi con il nome dell'area, assegnazione di un secondo badge a un
  dipendente → messaggio del backend "il dipendente ha già il badge
  BADGE-TEST-001: un dipendente può avere un solo badge"
- con curl: `DELETE /api/buildings/3` → 204, edificio con aree → 409 con
  messaggio, operatore `admin_tecnico` → 403 "Operazione non permessa al tuo ruolo"

**Esito**: tenuto, con una correzione.

**Cosa abbiamo tenuto o corretto, e perché**: il test che verifica l'assenza di
`innerHTML` falliva perché cercava la parola anche nei commenti che spiegano di
non usarla; ora cerca l'assegnazione (`.innerHTML =`). Il controllo che il
codice della pagina non citi nessun ruolo è un test: così una regola di
autorizzazione scritta per sbaglio nella console viene fermata.

**Dati sensibili nei prompt**: nessuno; operatori e dati di prova.

## Caso 27 — Console: autorizzazioni e filtri dello storico (T20)

**Data**: 01/12/2026 — **Chi**: Nicolò Florean

**Dove**: `public/index.html`, `public/app.js`, `tests/integration/console.test.ts`,
README e `docs/api.md`.

**Cosa abbiamo chiesto**: a Claude Code le viste per creare e revocare le
autorizzazioni e i filtri dello storico che usano i parametri della T14, senza
scrivere nella console regole sui ruoli.

**Cosa abbiamo ottenuto**: il form dei filtri (manda solo i campi compilati con
`URLSearchParams`), la scheda Autorizzazioni con creazione, revoca dalla tabella
o per id, e suggerimenti di badge e aree letti solo se il backend lo permette;
1 test nuovo.

**Cosa abbiamo verificato e come**:
- `npm run typecheck` pulito, `npm test` 137/137
- nel browser, con un database di prova e lo storico del simulatore (10/10):
  - amministratore: filtro "negati" → solo righe rosse "Negato"; creata
    l'autorizzazione badge 4 / area 3 ("Autorizzazione creata."); revocata la
    numero 1 ("revocata il 01/12/2026" in tabella)
  - responsabile dell'area 1: lo storico mostra solo eventi di `VARCO-UFF-NORD`
    (con curl: 4 eventi, tutti area 1); autorizzazione sull'area 1 creata;
    sull'area 2 il messaggio del backend "puoi gestire le autorizzazioni solo
    delle tue aree"

**Esito**: tenuto, con una correzione.

**Cosa abbiamo tenuto o corretto, e perché**: provando nel browser, dopo "Esci"
e il login del responsabile il filtro "negati" scelto dall'amministratore era
ancora impostato: l'operatore successivo vedeva lo storico filtrato senza
saperlo. Ora `mostraLogin()` azzera il form dei filtri.

**Dati sensibili nei prompt**: nessuno; operatori e dati di prova.

## Caso 28 — Dati di test e documentazione di installazione (T21)

**Data**: 01/12/2026 — **Chi**: Nicolò Florean

**Dove**: `src/seed/testData.ts`, `scripts/seed-test.ts`, `package.json`
(`seed`, `seed:test`), `tests/integration/seed.test.ts`, `docs/installazione.md`, README.

**Cosa abbiamo chiesto**: a Claude Code un comando che carichi i dati di test
(operatori di ogni ruolo, più aree, badge con permessi diversi, un badge
disattivato, un responsabile di area) riusando `dati_db_test.sql`, e una guida
di installazione da seguire da una copia pulita.

**Cosa abbiamo ottenuto**: `seedTestData()` che esegue `dati_db_test.sql` e crea
tre operatori di prova (password scritte nel codice e dichiarate solo di prova)
in una transazione; il comando si rifiuta su un database che contiene già dati;
4 test e `docs/installazione.md`.

**Cosa abbiamo verificato e come**:
- `npm run typecheck` pulito, `npm test` 141/141 (4 nuovi)
- seguita `docs/installazione.md` su un clone nuovo: `npm ci`, `npm test`
  141/141, `npm run seed:test` (caricati i dati), `npm run dev:test`
  (`/health` → `{"status":"ok"}`), `npm run simulate:test` → "Esiti come attesi: 10/10",
  con concessi e negati
- rilanciato `npm run seed:test` sullo stesso database: "Dati di test non
  caricati: il database contiene già dei dati", nessun doppione
- il test controlla anche che il responsabile di prova veda solo le aree 1 e 2

**Esito**: tenuto.

**Cosa abbiamo tenuto o corretto, e perché**: nelle prove non è emerso nessun
errore da correggere. Una scelta da far valutare: invece di saltare le righe
già presenti, il comando si rifiuta su un database non vuoto, perché
`dati_db_test.sql` usa id espliciti e mescolare dati di prova con dati veri
sarebbe peggio di un errore chiaro. La procedura della guida è stata seguita
davvero da una copia pulita; resta da farla seguire a un compagno che non l'ha
scritta, come chiede il "Fatto quando" della issue.

**Dati sensibili nei prompt**: nessuno; dati inventati e password di prova.

## Caso 29 — Criticità di sicurezza corrette (#93, laboratorio 10)

**Data**: 01/12/2026 — **Chi**: Gianmarco Tonelli

**Dove**: `src/auth/loginAttempts.ts` (nuovo), `src/auth/sessions.ts`,
`src/services/auth.service.ts`, `src/controllers/auth.controller.ts`,
`src/middleware/simulatorKey.ts`, `src/config.ts`, `src/errors.ts`,
`public/app.js`, `tests/integration/sicurezza.test.ts` (nuovo),
`tests/unit/config.test.ts`, `.env.example`, `docs/configuration.md`,
`docs/api.md`, `docs/security-review.md`.

**Cosa abbiamo chiesto**: a Claude Code di correggere tre criticità trovate
guardando la superficie esposta: la sessione restava valida dopo "Esci", il
login accettava tentativi illimitati, il confronto della chiave del lettore
usciva subito se la lunghezza era diversa. Per ognuna un test scritto prima
della correzione.

**Cosa abbiamo ottenuto**: `POST /api/auth/logout` che cancella la sessione,
chiamato dal pulsante "Esci"; un limite in memoria ai tentativi falliti per
username (429, configurabile con `LOGIN_MAX_ATTEMPTS` e `LOGIN_WINDOW_MINUTES`);
`keyMatches()` che confronta gli SHA-256 delle due chiavi con `timingSafeEqual`.

**Cosa abbiamo verificato e come**:
- prima delle correzioni `tests/integration/sicurezza.test.ts` dava 4 passati
  e 4 falliti (logout, logout senza token, 429, `keyMatches` inesistente);
  dopo, 8/8
- controprove: tolta la cancellazione della sessione fallisce il test del
  logout; disattivato il blocco fallisce il test del 429; rimesse le
  correzioni, 8/8
- `npm run typecheck` pulito, `npm test` 150/150

**Esito**: tenuto, con una correzione.

**Cosa abbiamo tenuto o corretto, e perché**: aggiungendo le due variabili a
`config.ts` è fallito un test esistente, `tests/unit/config.test.ts`, che
confrontava l'oggetto di configurazione per intero: aggiornato, e aggiunto un
test che un `LOGIN_MAX_ATTEMPTS=0` fermi l'avvio. La terza criticità non si
può dimostrare con un test funzionale: il vecchio confronto e il nuovo danno
le stesse risposte (la controprova con `===` passa comunque 8/8); cambia solo
che il tempo non rivela più la lunghezza della chiave. L'abbiamo tenuta, ma le
criticità contate per il laboratorio sono le prime due, che hanno un test che
fallisce senza la correzione. Il blocco controlla l'username prima della
password: da bloccati nemmeno la password giusta entra, così non conferma
niente a chi sta indovinando.

**Dati sensibili nei prompt**: nessuno; operatori e password di prova.
