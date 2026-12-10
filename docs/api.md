# API — Access Control Platform

| | |
|---|---|
| **Progetto** | Access Control Platform — Aurea Precision Components S.p.A. |
| **Team** | LA PICCIONAIA — Dario D'Alessandro, Nicolò Florean, Gianmarco Tonelli |
| **Data** | 10/12/2026 |
| **Versione** | v1.0 — tutte le API: accessi, storico, struttura, dipendenti e badge, autorizzazioni, stato, login e logout |

Qui sono documentati solo gli endpoint che esistono e rispondono. Il codice
che li implementa è in `src/controllers/`, i test in `tests/unit/` e `tests/integration/`.

**Autenticazione:** `POST /api/access-events` richiede la chiave del lettore
badge (T10); `GET /api/access-events` richiede il login di un operatore con
ruolo `admin_sicurezza` o `responsabile_area` (T06, T07, T18); il responsabile
di area riceve solo gli eventi delle sue aree. Tutte le altre rotte `/api/*`
richiedono `Authorization: Bearer <token>`; i ruoli ammessi sono indicati in
ogni sezione. `GET /health` e la console (`/`) sono pubbliche.

## Convenzioni generali

Tutte le richieste e le risposte sono JSON; gli endpoint applicativi stanno
sotto `/api`. Gli errori hanno sempre la forma `{ "error": "descrizione" }`
con lo status corretto, mai un `200 OK` con l'errore nel corpo. Un accesso
negato **non** è un errore HTTP: la richiesta è valida, è stata valutata e
registrata, quindi risponde `201` con `"result": "ACCESS_DENIED"`. Date e
orari sono stringhe ISO 8601 in UTC (es. `2026-10-15T08:00:00.000Z`).

**`401` e `403`.** Il nome ufficiale di `401` è *Unauthorized*, ma il
significato è **non autenticato**: il server non sa chi sei (token o chiave del
lettore mancante, sbagliata o scaduta, credenziali errate). `403 Forbidden`
significa **non autorizzato**: il server sa chi sei, ma il tuo ruolo o la tua
area non ti permettono l'operazione.

## Endpoint

### `POST /api/auth/login`

Effettua il login di un operatore attivo. Il token restituito vale 8 ore; le
sessioni sono mantenute solo in memoria e dopo un riavvio è necessario rifare il
login. Gli operatori si creano con `npm run crea-operatore`.

**Corpo della richiesta**

```json
{ "username": "admin.sicurezza", "password": "password-di-prova" }
```

| Status | Quando | Corpo |
|---|---|---|
| `200 OK` | credenziali corrette | `{ "token": "9f3c...", "username": "admin.sicurezza", "role": "admin_sicurezza", "expires_at": "2026-11-04T18:00:00.000Z" }` |
| `400 Bad Request` | username o password mancanti | `{ "error": "username e password sono obbligatori" }` |
| `401 Unauthorized` | utente inesistente, password errata o operatore inattivo | `{ "error": "credenziali non valide" }` |
| `429 Too Many Requests` | troppi tentativi falliti per lo stesso username nella finestra (#93; default 5 in 15 minuti, `LOGIN_MAX_ATTEMPTS` e `LOGIN_WINDOW_MINUTES`). Il blocco vale anche con la password giusta; un login riuscito azzera il contatore | `{ "error": "troppi tentativi di login falliti: riprova più tardi" }` |

### `POST /api/auth/logout` (#93)

Chiude la sessione sul server: il token viene cancellato e da quel momento ogni
richiesta con lo stesso token riceve `401`. Lo chiama il pulsante "Esci" della
console. Header: `Authorization: Bearer <token>`, nessun corpo.

| Status | Quando | Corpo |
|---|---|---|
| `204 No Content` | sessione chiusa | vuoto |
| `401 Unauthorized` | token mancante, sconosciuto o già chiuso | `{ "error": "login richiesto" }` |

### Autorizzazioni (T12)

Un badge viene autorizzato su un'area e l'autorizzazione può essere revocata
senza cancellarla. Richiede il login (header `Authorization: Bearer <token>`):
senza login `401`. Gli elenchi (`GET`) sono solo per `admin_sicurezza`. Creare
e revocare: `admin_sicurezza` su qualunque area, `responsabile_area` solo sulle
aree a lui assegnate (T19, RF10); su un'area non sua risponde `403` con
`{ "error": "puoi gestire le autorizzazioni solo delle tue aree" }` e non scrive
niente, né l'autorizzazione né il registro. Con un altro ruolo `403`.
Ogni creazione e ogni revoca scrivono nel registro delle modifiche
(`authorization_changes`) chi l'ha fatta e quando, nella stessa transazione.

| Metodo e percorso | Corpo | Successo | Errori |
|---|---|---|---|
| `GET /api/authorizations` | — | `200` lista (anche quelle revocate) | — |
| `POST /api/authorizations` | `{ "badge_id": 1, "area_id": 2, "valid_from": "2026-01-01T00:00:00Z", "valid_to": "2026-12-31T23:59:59Z" }` (le date sono facoltative) | `201` autorizzazione creata | `400` badge o area inesistenti, date non valide o fine prima dell'inizio · `403` responsabile su un'area non sua · `409` il badge ha già un'autorizzazione su quell'area |
| `POST /api/authorizations/:id/revoke` | — | `200` autorizzazione con `revoked_at`; la richiesta successiva riceve `ACCESS_DENIED` | `400` id non valido · `403` responsabile su un'autorizzazione di un'area non sua · `404` autorizzazione inesistente · `409` già revocata |
| `GET /api/authorizations/changes` | — | `200` registro: `authorization_id`, `action` (`CREATED`/`REVOKED`), `changed_by`, `changed_at` | — |

### `GET /health`

Dice se il backend è attivo. Serve all'amministratore tecnico e alla verifica
dopo l'avvio.

**Risposte**

| Status | Quando | Corpo (esempio) |
|---|---|---|
| `200 OK` | il backend risponde | `{ "status": "ok" }` |

### `GET /api/status` (T17)

Stato dettagliato del sistema, per l'amministratore tecnico: dice se il database
risponde e quando è arrivato l'ultimo evento dal simulatore. Richiede il login con
ruolo `admin_tecnico` o `admin_sicurezza`. Il controllo pubblico resta `GET /health`.

| Status | Quando | Corpo (esempio) |
|---|---|---|
| `200 OK` | login con un ruolo ammesso | `{ "backend": "attivo", "database": "raggiungibile", "last_event_at": "2026-11-18 09:00:00", "checked_at": "2026-11-18T09:05:00.000Z" }` |
| `200 OK` | il database non risponde | `{ "backend": "attivo", "database": "non raggiungibile", "last_event_at": null, ... }` |
| `401 Unauthorized` | senza login | `{ "error": "login richiesto" }` |
| `403 Forbidden` | ruolo non ammesso (es. `responsabile_area`) | `{ "error": "Operazione non permessa al tuo ruolo" }` |

### `POST /api/access-events`

Il lettore badge (oggi il simulatore) chiede l'accesso indicando solo badge e
varco: il server cerca il badge, il varco e la sua area, controlla le
autorizzazioni valide in quel momento, decide l'esito e registra il tentativo
nello storico. Un campo `result` inviato dal client viene ignorato.

**Corpo della richiesta**

```json
{ "badge_code": "BADGE-TEST-001", "door_code": "VARCO-LAB-01", "requested_at": "2026-10-15T08:00:00Z" }
```

| Nome | In | Tipo | Obbligatorio | Descrizione |
|---|---|---|---|---|
| `X-API-Key` | header | testo | sì | chiave del lettore badge, uguale a `SIMULATOR_API_KEY` del backend (in locale `config/dev.env`) |
| `badge_code` | body | testo | sì | codice del badge letto |
| `door_code` | body | testo | sì | codice del varco da cui arriva la richiesta |
| `requested_at` | body | data ISO 8601 | no | orario della lettura; se manca vale l'orario del server |

**Risposte**

| Status | Quando | Corpo (esempio) |
|---|---|---|
| `201 Created` | badge attivo con autorizzazione valida sull'area del varco | `{ "id": 1, "badge_code": "BADGE-TEST-001", "door_code": "VARCO-LAB-01", "area_id": 2, "requested_at": "2026-10-15T08:00:00.000Z", "result": "ACCESS_GRANTED", "reason": "autorizzazione valida", "recorded_at": "2026-10-15 08:00:00" }` |
| `201 Created` | badge o varco sconosciuto, badge disattivato, dipendente non attivo, nessuna autorizzazione valida (scaduta, revocata, su un'altra area) | `{ "id": 2, "badge_code": "BADGE-TEST-006", "door_code": "VARCO-UFF-NORD", "area_id": 1, "result": "ACCESS_DENIED", "reason": "badge disattivato", ... }` |
| `401 Unauthorized` | manca l'header `X-API-Key`, oppure la chiave è sbagliata: la richiesta non viene valutata né registrata | `{ "error": "chiave del lettore badge mancante o non valida" }` |
| `400 Bad Request` | manca `badge_code` o `door_code`, o è vuoto | `{ "error": "badge_code e door_code sono obbligatori" }` |
| `400 Bad Request` | `requested_at` non è una data | `{ "error": "requested_at deve essere una data ISO 8601" }` |
| `400 Bad Request` | il corpo non è JSON valido | `{ "error": "Corpo della richiesta non è JSON valido" }` |
| `500 Internal Server Error` | errore imprevisto, es. database non disponibile | `{ "error": "Errore interno del server" }` |

Motivazioni possibili in `reason`: `autorizzazione valida`, `badge sconosciuto`,
`varco sconosciuto`, `badge disattivato`, `dipendente non attivo`,
`nessuna autorizzazione valida sull'area del varco`.

### `GET /api/access-events`

Restituisce lo storico dei tentativi di accesso, dal più recente. Ruoli
ammessi:
- `admin_sicurezza`: tutto lo storico;
- `responsabile_area` (T18, RF7): solo gli eventi dei varchi delle aree a lui
  assegnate (tabella `area_managers`). Il filtro è fatto nella query SQL, quindi
  vale anche chiamando l'API a mano. Un responsabile senza aree riceve `[]`; gli
  eventi su un varco sconosciuto (`area_id` vuoto) non gli arrivano mai.

**Parametri**

| Nome | In | Tipo | Obbligatorio | Descrizione |
|---|---|---|---|---|
| `Authorization` | header | testo | sì | `Bearer <token>`, con il token ricevuto da `POST /api/auth/login` |
| `badge` | query | testo | no | solo gli eventi di questo codice badge (uguaglianza esatta) |
| `door` | query | testo | no | solo gli eventi di questo codice varco |
| `area` | query | numero | no | solo gli eventi dei varchi di quest'area (id intero positivo) |
| `from` | query | data ISO 8601 | no | solo gli eventi con `requested_at` uguale o successivo |
| `to` | query | data ISO 8601 | no | solo gli eventi con `requested_at` uguale o precedente; con la sola data (`2026-11-03`) vale fino alla fine di quel giorno, in UTC |
| `result` | query | testo | no | `ACCESS_GRANTED` oppure `ACCESS_DENIED` |

**Filtri (T14).** Sono tutti facoltativi e si combinano in AND, per esempio
`?badge=BADGE-TEST-001&result=ACCESS_DENIED&from=2026-11-01`. Per un
`responsabile_area` si sommano alla restrizione sulle sue aree: un'area non sua
dà `[]`, non un errore. I valori vanno nei parametri della query SQL, mai
concatenati nel testo. Un filtro sconosciuto, ripetuto o vuoto dà `400`
invece di essere ignorato: con un errore di battitura (`?resul=...`) lo storico
completo sembrerebbe filtrato.

**Risposte**

| Status | Quando | Corpo (esempio) |
|---|---|---|
| `200 OK` | sempre, anche con storico vuoto | `[ { "id": 2, "badge_code": "BADGE-TEST-006", "result": "ACCESS_DENIED", ... }, { "id": 1, ... } ]` |
| `401 Unauthorized` | token mancante, inventato o scaduto | `{ "error": "login richiesto" }` |
| `200 OK` | `responsabile_area` senza aree assegnate | `[]` |
| `200 OK` | nessun evento soddisfa i filtri | `[]` |
| `400 Bad Request` | filtro non valido: data non ISO, `from` dopo `to`, `result` diverso dai due valori, `area` non numerica, filtro sconosciuto, ripetuto o vuoto | `{ "error": "result deve essere ACCESS_GRANTED o ACCESS_DENIED" }` |
| `403 Forbidden` | token valido, ma il ruolo è `admin_tecnico` | `{ "error": "Operazione non permessa al tuo ruolo" }` |
| `500 Internal Server Error` | database non disponibile | `{ "error": "Errore interno del server" }` |

Lo storico non si modifica: `PUT`, `PATCH` e `DELETE` su `/api/access-events`
non esistono e rispondono `404` con `{ "error": "Risorsa non trovata" }`.
Anche il database rifiuta `UPDATE` e `DELETE` sulla tabella `access_events`.

### Edifici, aree e varchi (T08)

Struttura fisica della sede. Tutte le rotte richiedono il login con ruolo
`admin_sicurezza` (header `Authorization: Bearer <token>`): senza login `401`,
con un altro ruolo `403`.

| Metodo e percorso | Corpo | Successo | Errori |
|---|---|---|---|
| `GET /api/buildings` | — | `200` lista | — |
| `POST /api/buildings` | `{ "name": "Sede Nord", "address": "Via Industriale 1" }` (`address` facoltativo) | `201` edificio creato | `400` senza `name` |
| `DELETE /api/buildings/{id}` | — | `204` | `404` non esiste · `409` ha ancora aree |
| `GET /api/areas` | — | `200` lista | — |
| `POST /api/areas` | `{ "building_id": 1, "name": "Laboratorio" }` | `201` area creata | `400` senza `name` o edificio inesistente |
| `DELETE /api/areas/{id}` | — | `204` | `404` non esiste · `409` ha varchi, autorizzazioni o eventi nello storico |
| `GET /api/doors` | — | `200` lista | — |
| `POST /api/doors` | `{ "area_id": 2, "code": "VARCO-LAB-03" }` | `201` varco creato | `400` area inesistente · `409` codice già usato |
| `DELETE /api/doors/{id}` | — | `204` | `404` non esiste |

Un'area che compare nello storico non si elimina: lo storico resta com'è. Un
varco invece si può eliminare, perché lo storico ne conserva il codice come testo.

### Dipendenti e badge (T09)

Tutte le rotte richiedono il login con ruolo `admin_sicurezza`: senza login
`401`, con un altro ruolo `403`. Un dipendente ha **al massimo un badge** e un
codice badge è unico. Un badge non si cancella: si disattiva, e da quel momento
le richieste di accesso con quel badge sono negate con `badge disattivato`.

| Metodo e percorso | Corpo | Successo | Errori |
|---|---|---|---|
| `GET /api/employees` | — | `200` lista, ognuno con `badge` (o `null`) | — |
| `POST /api/employees` | `{ "name": "Mario Rossi", "email": "mario.rossi@example.test", "badge_code": "BADGE-0042" }` (`badge_code` facoltativo) | `201` dipendente creato, con il badge se indicato | `400` senza `name` o `email`, email non valida · `409` email già usata o codice badge già usato |
| `POST /api/employees/{id}/badge` | `{ "code": "BADGE-0043" }` | `201` badge assegnato | `400` senza `code` · `404` dipendente inesistente · `409` il dipendente ha già un badge, o codice già usato |
| `POST /api/badges/{id}/deactivate` | — | `200` badge con `"active": false` | `404` badge inesistente |

Esempio di risposta di `POST /api/employees`:

```json
{
  "id": 1,
  "name": "Mario Rossi",
  "email": "mario.rossi@example.test",
  "active": true,
  "badge": { "id": 1, "code": "BADGE-0042", "employee_id": 1, "active": true }
}
```

Il secondo badge per lo stesso dipendente risponde `409` con
`{ "error": "il dipendente ha già il badge BADGE-0042: un dipendente può avere un solo badge" }`.
Dipendente e badge si salvano nella stessa transazione: se il codice badge è
già usato, non resta un dipendente senza badge creato a metà.

## Console web

`GET /` (e i file `/app.js`, `/style.css`) restituisce la console web in
`public/`, servita dallo stesso server con `express.static`: stessa origine
delle API, quindi niente CORS. La pagina usa solo gli endpoint documentati
sopra: `POST /api/auth/login` e poi `GET /api/access-events` con l'header
`Authorization: Bearer <token>`. Mostra all'operatore `credenziali non valide`
(401 al login), la sessione scaduta (401 sullo storico, torna al login) e il
ruolo non ammesso (403).

Configurazione (T15): le schede della console usano `GET`/`POST`/`DELETE` su
`/api/buildings`, `/api/areas`, `/api/doors`, e `GET`/`POST /api/employees`,
`POST /api/employees/{id}/badge`, `POST /api/badges/{id}/deactivate`. Ogni
errore (`400`, `403`, `404`, `409`) viene mostrato con il campo `error` della
risposta; la console non decide niente da sola.

Autorizzazioni e storico (T20): la scheda Autorizzazioni usa
`GET /api/authorizations`, `POST /api/authorizations` e
`POST /api/authorizations/{id}/revoke`; i suggerimenti di badge e aree arrivano
da `GET /api/employees` e `GET /api/areas` solo se il ruolo può leggerli. I
filtri dello storico mandano a `GET /api/access-events` solo i campi compilati
(`badge`, `door`, `area`, `result`, `from`, `to`), perché un filtro vuoto è un 400.

## Test collegati

- Console web (#67) → `tests/integration/console.test.ts` › la pagina HTML con il form di
  login, script e foglio di stile serviti, 401 sullo storico senza login, 404
  JSON sulle rotte inesistenti

Si lanciano con `npm test`.

- Criticità di sicurezza (#93) → `tests/integration/sicurezza.test.ts` › token
  rifiutato dopo il logout, logout senza token 401, 429 dopo i tentativi
  falliti anche con la password giusta, contatore azzerato da un login
  riuscito, chiave del lettore giusta, sbagliata e di lunghezza diversa

- Autorizzazioni (T12) → `tests/integration/authorizations.test.ts` › badge su due aree
  concesso su entrambe, negato dopo la data di fine, registro delle modifiche
  con autore e data, coppia duplicata 409, badge inesistente 400 senza righe
  nel registro, date invertite 400, elenco, 401 e 403
- Revoca delle autorizzazioni (T13) → `tests/integration/authorizations.test.ts` › prima
  richiesta dopo la revoca negata, storico precedente identico, registro con
  chi ha revocato quale autorizzazione e quando, 409/404/400, 401 e 403

- `GET /health` → `tests/integration/access-events.test.ts` › "risponde 200 con status ok"
- `POST /api/access-events` → `tests/integration/access-events.test.ts` › "badge autorizzato
  sull'area del varco: 201 e ACCESS_GRANTED", "stesso badge su un varco di
  un'altra area", "badge sconosciuto", "varco sconosciuto", "badge disattivato",
  "autorizzazione revocata", "l'esito inviato dal client viene ignorato",
  "senza badge_code: 400", "con requested_at non valido: 400", "con JSON
  malformato: 400, non 500", "senza X-API-Key: 401 e nessuna riga nello
  storico", "con una X-API-Key sbagliata: 401"
- `GET /api/access-events` → "N richieste producono N righe nuove nello
  storico", "se il database non è disponibile … risponde 500"
- Ruoli sullo storico (T07) → "senza login: 401", "con un token inventato: 401",
  "con un ruolo non ammesso (admin_tecnico): 403", "con il ruolo giusto
  (admin_sicurezza): 200"
- Responsabile di area: autorizzazioni (T19) →
  `tests/integration/responsabile-autorizzazioni.test.ts` › crea sulla sua area (201,
  accesso concesso, registro con il suo nome), area non sua 403 senza scritture,
  revoca sulla sua area valida dalla richiesta successiva, revoca su area non
  sua 403, l'admin sicurezza gestisce qualunque area
- Responsabile di area (T18) → `tests/integration/responsabile-storico.test.ts` › vede solo
  gli eventi della sua area, senza aree riceve `[]`, non vede gli eventi su
  varco sconosciuto, l'admin sicurezza vede ancora tutto, admin tecnico 403,
  senza login 401
- Storico con filtri (T14) → `tests/integration/storico-filtri.test.ts` › senza filtri
  tutto lo storico; badge, varco, area, periodo (anche aperto da un lato e con
  la sola data in `to`), solo negati e solo concessi; filtri combinati; nessuna
  corrispondenza `[]`; un valore con SQL dentro trattato come testo; il
  responsabile filtra solo nelle sue aree e un'area non sua dà `[]`; 400 per
  date non valide, periodo al contrario, esito inventato, area non numerica,
  filtro sconosciuto, ripetuto o vuoto; 401 senza login
- Storico non modificabile → "PUT e DELETE sull'API rispondono 404", "anche dal
  database UPDATE e DELETE vengono rifiutati"
- Regole di decisione, senza HTTP né database → `tests/unit/accessDecision.test.ts`
- Stato del sistema (T17) → `tests/integration/status.test.ts` › /health pubblico, 401 senza
  login, 403 con ruolo non ammesso, database raggiungibile, ora dell'ultimo evento,
  database non raggiungibile
- Tempi e storico sotto carico (T16) → `tests/integration/tempi.test.ts` › esito entro 5
  secondi, 50 richieste insieme entro 5 secondi, N richieste insieme → N righe,
  storico non modificabile

- Edifici, aree e varchi (T08) → `tests/integration/structure.test.ts` › creazione, elenco,
  varco su area inesistente 400, codice duplicato 409, varco nuovo valutato
  dalle richieste di accesso, eliminazioni bloccate 409, eliminazioni 204,
  401 senza login, 403 con un ruolo non ammesso
- Dipendenti e badge (T09) → `tests/integration/employees.test.ts` › dipendente creato con
  il suo badge, badge assegnato dopo, elenco, secondo badge 409 con messaggio,
  codice già usato 409, nessun dipendente creato a metà, email già usata 409,
  dati non validi 400, dipendente inesistente 404, badge disattivato e accesso
  successivo negato, 404 sulla disattivazione, 401 senza login, 403 con un
  ruolo non ammesso

## Prova a mano

Con il backend avviato e i dati di `dati_db_test.sql` caricati:

```bash
curl -X POST http://localhost:3000/api/access-events \
  -H "Content-Type: application/json" \
  -H "X-API-Key: LA-CHIAVE-DI-config/dev.env" \
  -d '{"badge_code":"BADGE-TEST-001","door_code":"VARCO-LAB-01"}'
```

Risponde `201` con `"result": "ACCESS_GRANTED"`. Con `"badge_code":"BADGE-TEST-006"`
e `"door_code":"VARCO-UFF-NORD"` (badge disattivato) risponde `201` con
`"result": "ACCESS_DENIED"`.
