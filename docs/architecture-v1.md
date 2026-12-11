# Architettura v1 — Access Control Platform / Aurea Precision Components S.p.A.

| | |
|---|---|
| **Team** | LA PICCIONAIA — Dario D'Alessandro, Nicolò Florean, Gianmarco Tonelli |
| **Cliente** | Aurea Precision Components S.p.A. |
| **Data** | 18/11/2026 (prima versione 23/09/2026) |
| **Versione** | v1.1 — rivista sul sistema reale; la confronterete con la v2 a dicembre |

*Il documento descrive componenti e responsabilità; lo stack scelto è nella
sezione "Scelte di stack". La colonna "Stato" dice cosa esiste davvero nel
repository oggi.*

## Componenti

| Componente | Risponde di | Non risponde di | Stato |
|---|---|---|---|
| **Simulatore lettore badge** | generare e inviare richieste di accesso (badge, varco, orario) come se provenissero da varchi reali | decidere se l'accesso è concesso | presente: `simulator/`, `npm run simulate` (T11) |
| **Console web (frontend)** | presentare edifici, badge, autorizzazioni e storico agli operatori; raccogliere l'input; mostrare gli errori | decidere chi può accedere dove | in sviluppo: console minima con login e storico (#67); configurazione e autorizzazioni da console in T15, T20 |
| **Access Control API (backend)** | valutare ogni richiesta di accesso con le regole configurate, gestire la configurazione, autenticare e autorizzare gli operatori, registrare ogni tentativo | come i dati appaiono a schermo | presente: richiesta di accesso con chiave del lettore (T10), login (T06) e ruoli (T07), stato del sistema (T17); configurazione di edifici, aree e varchi (T08), creazione e revoca delle autorizzazioni con registro delle modifiche (T12, T13); da fare: dipendenti e badge (T09) |
| **Database** | conservare in modo coerente dipendenti, badge, edifici, aree, varchi, autorizzazioni, operatori e storico | le regole di autorizzazione | presente: SQLite, tabelle in `schema.sql` |

*Nota: valutazione delle richieste e configurazione dei permessi restano nello
stesso componente (Access Control API) perché condividono lo stesso motivo di
cambiamento — le regole di accesso — sullo stesso modello dati; si potranno
separare in una v2 se emerge un motivo concreto (es. scalabilità indipendente).*

## Livelli del backend

| Livello | Dove | Risponde di | Non risponde di |
|---|---|---|---|
| Controller | `src/controllers/` | tradurre HTTP ↔ servizio, scegliere lo status | regole, SQL |
| Middleware | `src/middleware/` | controlli prima delle rotte: chiave del lettore, login e ruolo | regole di accesso, SQL |
| Servizio | `src/services/` | validare l'input, mettere in fila i passi | SQL, HTTP |
| Dominio | `src/domain/` | decidere ACCESS_GRANTED o ACCESS_DENIED (funzione pura) | leggere o scrivere dati |
| Repository | `src/repositories/` | tutto l'SQL | regole, HTTP |

Gli errori applicativi (`src/errors.ts`) portano con sé lo status HTTP; un
gestore centralizzato in `src/app.ts` li trasforma in JSON.

## Diagramma

```mermaid
flowchart LR
  AmmSic[Amministratore sicurezza] -->|HTTP| Console[Console web - public/]
  AmmTec[Amministratore tecnico] -->|HTTP| Console
  RespArea[Responsabile di area] -->|HTTP| Console
  Console -->|HTTP/JSON + token| API[Access Control API]
  Simulatore[Simulatore lettore badge] -->|HTTP/JSON + X-API-Key| API
  API -->|SQL| DB[(Database SQLite)]
  API -.->|previsto: eventi| Export[Servizio esportazione eventi]
  Simulatore -.->|previsto: sostituito da| Lettori[Lettori badge fisici]
```

In locale si usa HTTP; su Vercel il traffico è HTTPS e su Kubernetes l'Ingress
termina TLS con il certificato nel Secret `lapiccionaia-tls` (#91, vedi `deployment.md`).

## Confini di fiducia

Ogni freccia che attraversa un confine porta dati di cui il backend non si fida
finché non li ha controllati.

| Confine | Chi sta fuori | Come il backend si protegge |
|---|---|---|
| Lettore badge → backend | il lettore (oggi il simulatore) | chiave `X-API-Key` confrontata a tempo costante; badge e varco validati; decisione fail-closed: qualsiasi dato mancante o sconosciuto dà `ACCESS_DENIED` |
| Browser → backend | l'operatore e chiunque raggiunga la console | login con password hashate, limite ai tentativi, token Bearer con scadenza; ruolo controllato dal server su ogni rotta; la console non decide niente |
| Backend → database | il file SQLite | solo i repository parlano col database, sempre con query parametrizzate; il file sta fuori dal repository (`data/`, volume in Kubernetes) |
| Internet → cluster (Ingress) | tutto il traffico esterno | entra solo dall'Ingress verso `backend-svc`; il Pod non è esposto direttamente; HTTPS sull'Ingress con il certificato nel Secret `lapiccionaia-tls` (#91); segreti in un Secret del cluster |

Dentro il backend i livelli si fidano l'uno dell'altro: i controlli si fanno una
volta sola, al confine (controller e service).

## Dipendenze

| Componente | Dipende da | Se si ferma |
|---|---|---|
| Console web | Access Control API | l'operatore vede un errore, nessuna configurazione viene modificata due volte |
| Simulatore lettore badge | Access Control API | se il backend non risponde entro 5 secondi il simulatore lascia il varco chiuso (fail-closed, implementato nella T11; da confermare col cliente, domanda #2) |
| Access Control API | Database | il sistema non può valutare nuove richieste né mostrare lo storico; `GET /api/status` lo segnala all'amministratore tecnico (T17) |

## Scelte di stack

| Scelta | Perché |
|---|---|
| Node.js + TypeScript + Express | un solo linguaggio per backend, simulatore e test; i tipi aiutano a mantenere il contratto tra i livelli |
| SQLite con `node:sqlite` | nessun server da installare, il database è un file; per un solo backend basta. Con più sedi si passerà a un database server (es. PostgreSQL) cambiando solo `src/db.ts` e i repository |
| `node:test` | i test girano con Node senza librerie aggiuntive, su un database in memoria |

## Fuori dal perimetro

- Lettori badge fisici e relativa integrazione hardware (previsti in futuro,
  sostituiti oggi dal simulatore software)
- Sistemi di sicurezza o reporting esterni verso cui esportare gli eventi
  (integrazione futura dichiarata dal cliente, punto 8 della richiesta)
- Servizio di notifica automatica agli amministratori in caso di anomalie
  (non richiesto esplicitamente, possibile evoluzione)
