# Modello dati — Access Control Platform

| | |
|---|---|
| Team | LA PICCIONAIA — Dario D'Alessandro, Nicolò Florean, Gianmarco Tonelli |
| Cliente | Aurea Precision Components S.p.A. |
| Data | gg/mm/2026 |
| Versione | v2 — allineato a `schema.sql` (riscontro del 03/11) |

Questo documento descrive le tabelle che esistono davvero in `schema.sql`.
Se cambia lo schema, cambia anche questo file, nella stessa PR.

## Da dove vengono le entità

Le entità vengono dai casi d'uso (`use-cases.md`). Sono le cose che devono
esistere anche dopo un riavvio del backend.

| Caso d'uso / requisito | Entità | Tabella |
|---|---|---|
| UC1 · il simulatore invia badge, varco e orario | Badge, Varco, EventoAccesso | `badges`, `doors`, `access_events` |
| UC2 · l'amministratore configura dipendenti, badge e autorizzazioni | Dipendente, Badge, Autorizzazione | `employees`, `badges`, `authorizations` |
| RF2 · definire edifici, aree e varchi | Edificio, Area, Varco | `buildings`, `areas`, `doors` |
| UC3 · consultare lo storico | EventoAccesso | `access_events` |
| UC4 · revocare un'autorizzazione | colonna `revoked_at` di Autorizzazione | `authorizations` |
| RNF5 · modifiche ai permessi tracciate | ModificaAutorizzazione | `authorization_changes` |
| RNF3 · operatori autenticati con un ruolo | Operatore | `operators` |

## Corrispondenza nome logico ↔ tabella

Nel codice e nello schema i nomi sono in inglese. Nei documenti usiamo i nomi
italiani. Questa è la corrispondenza:

| Nome logico | Tabella | Colonne (nome logico → colonna) |
|---|---|---|
| Dipendente | `employees` | nome → `name`, attivo → `active` |
| Badge | `badges` | codice → `code`, dipendente → `employee_id` |
| Edificio | `buildings` | nome → `name`, indirizzo → `address` |
| Area | `areas` | edificio → `building_id` |
| Varco | `doors` | codice → `code`, area → `area_id` |
| Autorizzazione | `authorizations` | valida dal → `valid_from`, valida fino → `valid_to`, revocata il → `revoked_at` |
| EventoAccesso | `access_events` | codice badge → `badge_code`, codice varco → `door_code`, richiesto il → `requested_at`, esito → `result`, motivazione → `reason`, registrato il → `recorded_at` |
| ModificaAutorizzazione | `authorization_changes` | azione → `action`, fatta da → `changed_by`, fatta il → `changed_at` |
| Operatore | `operators` | ruolo → `role`, hash della password → `password_hash` |
| AreaDiCompetenza (T18) | `area_managers` | operatore → `operator_id`, area → `area_id` |

## Le tabelle, colonna per colonna

Tipi SQLite: `INTEGER` è un numero intero; `TEXT` è testo. Date e orari
sono testo in formato ISO 8601. In SQLite i valori sì/no sono `INTEGER`
0 o 1, con un `CHECK`. Ogni tabella ha `id INTEGER PRIMARY KEY
AUTOINCREMENT`, tranne dove indicato.

### `employees` — dipendenti

| Colonna | Tipo | Vincoli |
|---|---|---|
| `id` | INTEGER | chiave primaria |
| `name` | TEXT | obbligatorio |
| `email` | TEXT | obbligatorio, **unico** |
| `active` | INTEGER | obbligatorio, predefinito 1, solo 0 o 1 |

### `badges` — badge virtuali

| Colonna | Tipo | Vincoli |
|---|---|---|
| `id` | INTEGER | chiave primaria |
| `code` | TEXT | obbligatorio, **unico** |
| `employee_id` | INTEGER | obbligatorio, **unico**, → `employees(id)` |
| `active` | INTEGER | obbligatorio, predefinito 1, solo 0 o 1 |

`employee_id` è unico: un dipendente ha al massimo un badge e ogni badge
appartiene a un solo dipendente (relazione uno a uno).

### `buildings` — edifici

| Colonna | Tipo | Vincoli |
|---|---|---|
| `id` | INTEGER | chiave primaria |
| `name` | TEXT | obbligatorio |
| `address` | TEXT | facoltativo |

### `areas` — aree

| Colonna | Tipo | Vincoli |
|---|---|---|
| `id` | INTEGER | chiave primaria |
| `building_id` | INTEGER | obbligatorio, → `buildings(id)` |
| `name` | TEXT | obbligatorio |

### `doors` — varchi

| Colonna | Tipo | Vincoli |
|---|---|---|
| `id` | INTEGER | chiave primaria |
| `area_id` | INTEGER | obbligatorio, → `areas(id)` |
| `code` | TEXT | obbligatorio, **unico** |

Ogni varco appartiene a una sola area. È così che il server ricava l'area da
controllare a partire dal varco della richiesta.

### `authorizations` — autorizzazioni badge ↔ area

| Colonna | Tipo | Vincoli |
|---|---|---|
| `id` | INTEGER | chiave primaria |
| `badge_id` | INTEGER | obbligatorio, → `badges(id)` |
| `area_id` | INTEGER | obbligatorio, → `areas(id)` |
| `valid_from` | TEXT | facoltativo: vuoto = valida da sempre |
| `valid_to` | TEXT | facoltativo: vuoto = senza scadenza |
| `revoked_at` | TEXT | facoltativo: vuoto = non revocata |
| | | **unico** sulla coppia (`badge_id`, `area_id`) |

### `access_events` — storico dei tentativi di accesso

| Colonna | Tipo | Vincoli |
|---|---|---|
| `id` | INTEGER | chiave primaria |
| `badge_code` | TEXT | obbligatorio (codice, **non** chiave esterna) |
| `door_code` | TEXT | obbligatorio (codice, **non** chiave esterna) |
| `area_id` | INTEGER | facoltativo, → `areas(id)`; vuoto se il varco non esiste |
| `requested_at` | TEXT | obbligatorio: orario della richiesta (ISO 8601) |
| `result` | TEXT | obbligatorio, solo `ACCESS_GRANTED` o `ACCESS_DENIED` |
| `reason` | TEXT | obbligatorio: motivazione dell'esito |
| `recorded_at` | TEXT | obbligatorio, predefinito `strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`: ISO 8601 UTC come `requested_at` (#68) |

Trigger:
- `access_events_no_update`: rifiuta ogni `UPDATE`;
- `access_events_no_delete`: rifiuta ogni `DELETE`.

Messaggio dei due trigger: "lo storico degli accessi non è modificabile".

### `authorization_changes` — registro delle modifiche alle autorizzazioni

| Colonna | Tipo | Vincoli |
|---|---|---|
| `id` | INTEGER | chiave primaria |
| `authorization_id` | INTEGER | obbligatorio, → `authorizations(id)` |
| `action` | TEXT | obbligatorio, solo `CREATED` o `REVOKED` |
| `changed_by` | TEXT | obbligatorio: username dell'operatore |
| `changed_at` | TEXT | obbligatorio, predefinito `strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`: ISO 8601 UTC (#68) |

Trigger:
- `authorization_changes_no_update`: rifiuta ogni `UPDATE`;
- `authorization_changes_no_delete`: rifiuta ogni `DELETE`.

Messaggio dei due trigger: "il registro delle modifiche non è modificabile".

### `operators` — operatori della console

| Colonna | Tipo | Vincoli |
|---|---|---|
| `id` | INTEGER | chiave primaria |
| `username` | TEXT | obbligatorio, **unico** |
| `password_hash` | TEXT | obbligatorio, formato `scrypt$<sale>$<hash>` |
| `role` | TEXT | obbligatorio, solo `admin_sicurezza`, `admin_tecnico`, `responsabile_area` |
| `active` | INTEGER | obbligatorio, predefinito 1, solo 0 o 1 |

### `area_managers` — aree di competenza dei responsabili (T18)

| Colonna | Tipo | Vincoli |
|---|---|---|
| `operator_id` | INTEGER | obbligatorio, → `operators.id` |
| `area_id` | INTEGER | obbligatorio, → `areas.id` |

Chiave primaria sulla coppia (`operator_id`, `area_id`): la stessa area non si
assegna due volte allo stesso operatore, ma un operatore può avere più aree e
un'area più responsabili. Un `responsabile_area` senza righe qui vede uno
storico vuoto. Per ora le aree si assegnano con SQL (test e dati di prova): un
endpoint per assegnarle non fa parte della T18.

All'inizio dello schema c'è `PRAGMA foreign_keys = ON`. Senza, SQLite non
controllerebbe le chiavi esterne indicate con →.

## Diagramma ER

```mermaid
erDiagram
  buildings ||--o{ areas : contiene
  areas ||--o{ doors : ha
  employees ||--o| badges : possiede
  badges ||--o{ authorizations : riceve
  areas ||--o{ authorizations : riguarda
  areas |o--o{ access_events : "area del varco, se esiste"
  authorizations ||--o{ authorization_changes : "registra"
  operators ||--o{ area_managers : "gestisce"
  areas ||--o{ area_managers : "assegnata a"

  employees {
    INTEGER id PK
    TEXT name
    TEXT email UK
    INTEGER active
  }
  badges {
    INTEGER id PK
    TEXT code UK
    INTEGER employee_id FK, UK
    INTEGER active
  }
  buildings {
    INTEGER id PK
    TEXT name
    TEXT address
  }
  areas {
    INTEGER id PK
    INTEGER building_id FK
    TEXT name
  }
  doors {
    INTEGER id PK
    INTEGER area_id FK
    TEXT code UK
  }
  authorizations {
    INTEGER id PK
    INTEGER badge_id FK
    INTEGER area_id FK
    TEXT valid_from
    TEXT valid_to
    TEXT revoked_at
  }
  access_events {
    INTEGER id PK
    TEXT badge_code
    TEXT door_code
    INTEGER area_id FK
    TEXT requested_at
    TEXT result
    TEXT reason
    TEXT recorded_at
  }
  authorization_changes {
    INTEGER id PK
    INTEGER authorization_id FK
    TEXT action
    TEXT changed_by
    TEXT changed_at
  }
  operators {
    INTEGER id PK
    TEXT username UK
    TEXT password_hash
    TEXT role
    INTEGER active
  }
  area_managers {
    INTEGER operator_id PK, FK
    INTEGER area_id PK, FK
  }
```

`operators` è collegato solo ad `area_managers` (T18). Per il resto un operatore
non ha chiavi esterne verso le altre tabelle. Il registro `authorization_changes` salva il suo
username come testo (`changed_by`), così il nome resta leggibile anche se
l'operatore viene disattivato.

## Le scelte, e perché

**Badge e varco come testo nello storico.** In `access_events`, `badge_code`
e `door_code` sono codici e non chiavi esterne. Anche un badge o un varco
sconosciuto deve lasciare una riga nello storico (RF5), e una chiave esterna
lo impedirebbe. Inoltre la riga resta leggibile anche se un domani il badge
viene eliminato.

**Lo storico non si modifica.** I trigger rifiutano `UPDATE` e `DELETE` su
`access_events` direttamente nel database. Il rifiuto vale anche per una
query scritta a mano, non solo per l'API (riscontro del 15/10, voce 2). Il
registro `authorization_changes` ha la stessa protezione (RNF5).

**Autorizzazioni revocate, non cancellate.** Una revoca imposta
`revoked_at`; la riga resta. Così si sa che un badge era autorizzato e da
quando non lo è più. Le richieste già registrate non cambiano (RF9), e il
registro può puntare all'autorizzazione con una chiave esterna.

**Password solo come hash.** `operators.password_hash` contiene sale e hash
calcolati con scrypt (`src/auth/passwords.ts`), mai la password in chiaro.
Un test lo verifica (`tests/integration/auth.test.ts`, "nel database non
c'è nessuna password in chiaro").

**Il server decide l'esito.** `result` può valere solo `ACCESS_GRANTED` o
`ACCESS_DENIED` (`CHECK`). Lo scrive il server dopo la decisione del motore
(`src/domain/accessDecision.ts`), mai il client.

## Sostantivi scartati

| Sostantivo | Perché non è una tabella |
|---|---|
| storico accessi | è l'insieme delle righe di `access_events`: una query |
| tentativi negati | query su `access_events` con `result = 'ACCESS_DENIED'` |
| esito, motivazione | colonne di `access_events` |
| permesso | sinonimo di autorizzazione |
| simulatore, lettore badge | componenti del sistema, non dati da conservare |
| sessione dell'operatore collegato | stato temporaneo: vive in memoria (`src/auth/sessions.ts`) |

## Cosa va nel database

| Dato | In memoria | Nel database |
|---|---|---|
| Sessione dell'operatore collegato (dopo un riavvio si rifà il login) | ✓ | |
| Edifici, aree, varchi, dipendenti, badge | | ✓ |
| Autorizzazioni, anche quelle revocate | | ✓ |
| Eventi di accesso | | ✓ |
| Modifiche alle autorizzazioni | | ✓ |
| Operatori (con l'hash della password) | | ✓ |

Il cliente non prevede file allegati, quindi non serve uno storage per file.
