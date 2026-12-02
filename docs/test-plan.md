# Test plan — Access Control Platform

| Progetto | Team / cliente | Data | Versione |
|---|---|---|---|
| Access Control Platform | LA PICCIONAIA / Aurea Precision Components S.p.A. | 01/12/2026 | v0.1 |

Una riga per ogni caso di test che decide qualcosa: le regole di accesso, i
casi limite e quello che il docente ci aveva già trovato rotto (esito inviato
dal client, storico modificabile). Ogni riga cita il test automatico che la
verifica. I test si eseguono con:

```bash
npm test                 # tutta la suite
npm run test:unit        # solo tests/unit/
npm run test:integration # solo tests/integration/
```

## Caso d'uso

UC1 — Valutazione di una richiesta di accesso (da `docs/use-cases.md`): il
simulatore del lettore badge invia badge, varco e orario; il server risponde
`ACCESS_GRANTED` o `ACCESS_DENIED` in base alle autorizzazioni configurate e
registra il tentativo nello storico con esito e motivazione, anche se il badge
o il varco non esistono.

## Matrice requisito → caso di test → esito

Legenda dei file:
- **U** = `tests/unit/accessDecision.test.ts`;
- **AE** = `tests/integration/access-events.test.ts`;
- **AU** = `tests/integration/authorizations.test.ts`;
- **ST** = `tests/integration/structure.test.ts`;
- **TE** = `tests/integration/tempi.test.ts`;
- **OR** = `tests/integration/orari.test.ts`;
- **CO** = `tests/integration/console.test.ts`.

Tra virgolette il nome del test.

| # | Requisito / vincolo | Caso di test | Input / precondizioni | Risultato atteso | Tipo | Test | Esito |
|---|---|---|---|---|---|---|---|
| 1 | RF4 · badge autorizzato entra | happy path | badge attivo, autorizzazione valida sull'area del varco | `ACCESS_GRANTED` | unit | U "badge attivo con autorizzazione valida: ACCESS_GRANTED" | passa (01/12) |
| 2 | RF4 + RF5 · la stessa richiesta via API | happy path | come #1, con `X-API-Key` corretta | 201, `ACCESS_GRANTED`, riga nello storico | integration | AE "badge autorizzato sull'area del varco: 201 e ACCESS_GRANTED" | passa (01/12) |
| 3 | RF3 · l'autorizzazione vale solo per la sua area | area sbagliata | stesso badge su un varco di un'altra area | `ACCESS_DENIED` | integration | AE "stesso badge su un varco di un'altra area: ACCESS_DENIED" | passa (01/12) |
| 4 | RF5 · anche un badge sconosciuto lascia traccia | badge sconosciuto | codice badge che non esiste | 201, `ACCESS_DENIED`, motivazione "badge sconosciuto", riga registrata | unit + integration | U "badge sconosciuto: ACCESS_DENIED"; AE "badge sconosciuto: 201, ACCESS_DENIED e tentativo registrato" | passa (01/12) |
| 5 | RF5 · varco sconosciuto | varco sconosciuto | codice varco che non esiste | `ACCESS_DENIED`, motivazione "varco sconosciuto" | unit + integration | U "varco sconosciuto: ACCESS_DENIED"; AE "varco sconosciuto: ACCESS_DENIED" | passa (01/12) |
| 6 | RF1 · badge disattivato | badge disattivato | badge con `active = 0`, autorizzazione valida | `ACCESS_DENIED` | unit + integration | U "badge disattivato: ACCESS_DENIED anche con autorizzazione valida"; AE "badge disattivato: ACCESS_DENIED" | passa (01/12) |
| 7 | RF3 · nessuna autorizzazione | autorizzazione mancante | badge attivo senza autorizzazioni sull'area | `ACCESS_DENIED` | unit | U "nessuna autorizzazione sull'area: ACCESS_DENIED" | passa (01/12) |
| 8 | RF9 · revoca applicata alle richieste successive | autorizzazione revocata | `revoked_at` valorizzato | `ACCESS_DENIED`; le righe già registrate restano identiche | unit + integration | U "autorizzazione revocata: ACCESS_DENIED"; AE "autorizzazione revocata: ACCESS_DENIED"; AU "dopo la revoca l'accesso è negato, lo storico precedente resta identico…" | passa (01/12) |
| 9 | RF3 · periodo di validità | autorizzazione scaduta o non ancora iniziata | `valid_to` nel passato / `valid_from` nel futuro | `ACCESS_DENIED` | unit + integration | U "autorizzazione scaduta: ACCESS_DENIED", "autorizzazione non ancora iniziata: ACCESS_DENIED"; AU "dopo la data di fine l'accesso è negato" | passa (01/12) |
| 10 | RNF6 + riscontro 15/10 · decide il server | esito inviato dal client | corpo con `result: "ACCESS_GRANTED"` per un badge non autorizzato | `ACCESS_DENIED`: il campo del client è ignorato | integration | AE "l'esito inviato dal client viene ignorato: decide il server" | passa (01/12) |
| 11 | RNF6 · decisione deterministica | stessa richiesta due volte | stessi dati e stesso orario | stesso esito e stessa motivazione | unit | U "stessa richiesta, stesso esito" | passa (01/12) |
| 12 | T10 · solo il lettore badge invia richieste | chiave del lettore mancante | nessun header `X-API-Key` | 401 e nessuna riga nello storico | integration | AE "senza X-API-Key: 401 e nessuna riga nello storico" | passa (01/12) |
| 13 | T10 · chiave sbagliata | chiave errata | `X-API-Key` diversa da quella configurata | 401 | integration | AE "con una X-API-Key sbagliata: 401" | passa (01/12) |
| 14 | dati minimi obbligatori | campo obbligatorio assente | corpo senza `badge_code` | 400 | integration | AE "senza badge_code: 400" | passa (01/12) |
| 15 | formato dell'orario | input malformato | `requested_at` che non è una data | 400 | integration | AE "con requested_at non valido: 400" | passa (01/12) |
| 16 | robustezza | JSON malformato | corpo che non è JSON valido | 400, non 500 | integration | AE "con JSON malformato: 400, non 500" | passa (01/12) |
| 17 | RNF1 · esito entro 5 secondi | tempi di risposta | 1 richiesta, poi 50 richieste insieme | ogni esito arriva entro 5 s | integration | TE "una richiesta di accesso riceve l'esito entro 5 secondi", "50 richieste insieme…" | passa (01/12) |
| 18 | RF5 · ogni richiesta registrata | N richieste, N righe | N richieste, anche in contemporanea | esattamente N righe nuove | integration | AE "N richieste producono N righe nuove nello storico"; TE "N richieste producono esattamente N righe nuove…" | passa (01/12) |
| 19 | voce 2 del riscontro 15/10 · storico non modificabile | modifica dello storico | PUT/DELETE sull'API; UPDATE/DELETE scritti a mano nel database | 404 sull'API; il database rifiuta | integration | AE "PUT e DELETE sull'API rispondono 404", "anche dal database UPDATE e DELETE vengono rifiutati" | passa (01/12) |
| 20 | RF2 · un varco nuovo funziona subito | varco creato dall'API | varco creato con `POST /api/doors`, poi richiesta su quel varco | valutata (non "varco sconosciuto") | integration | ST "una richiesta di accesso sul varco appena creato viene valutata…" | passa (01/12) |
| 21 | errore interno senza dettagli | database non disponibile | database chiuso prima della richiesta | 500 senza stack trace né SQL nella risposta | integration | AE "se il database non è disponibile GET /api/access-events risponde 500 senza dettagli interni" | passa (01/12) |
| 22 | #68 · orari coerenti | orari scritti dal database | evento, stato e registro delle modifiche appena creati | `recorded_at`, `last_event_at`, `changed_at` in ISO 8601 UTC con la `Z` | integration | OR "recorded_at dello storico è ISO 8601 UTC…", "last_event_at…", "changed_at…" | passa (01/12) |
| 23 | #67 · la console non scavalca la sicurezza | storico senza login | `GET /api/access-events` senza token | 401 `login richiesto` | integration | CO "la pagina non apre lo storico: senza login l'API risponde 401" | passa (01/12) |

Righe negative: dalla #3 alla #23, tranne la #11, che è un controllo di
determinismo. La colonna **Esito** si aggiorna solo dopo aver eseguito davvero
`npm test`, con la data dell'esecuzione.

Quando la T18 (#69) è unita, si aggiungono le sue righe:
- un responsabile di area vede solo gli eventi delle sue aree;
- un responsabile senza aree vede uno storico vuoto;
- l'amministratore sicurezza continua a vedere tutto.

## Note

Cosa è emerso scrivendo i test, e non era chiaro leggendo solo i requisiti:

- **Badge o varco sconosciuto: errore o esito?** I requisiti non dicevano se
  rispondere con un errore (404) o con un esito. Abbiamo scelto 201 con
  `ACCESS_DENIED` e la riga nello storico: il tentativo con un badge che non
  esiste è proprio quello che la sicurezza vuole vedere (RF8).
- **L'orario della richiesta è facoltativo.** Se il simulatore non lo manda,
  il server usa la sua ora. Non è scritto nei requisiti: da confermare col
  cliente se il lettore badge manda sempre l'orario.
- **Gli orari dello storico non avevano lo stesso formato.** `requested_at` era
  ISO 8601 con fuso (`...Z`), `recorded_at` usciva da `CURRENT_TIMESTAMP`
  senza fuso. Corretto nella #68 (`docs/bug-report-01.md`), coperto dalla riga 22.
