# Configurazione — Access Control Platform

| | |
|---|---|
| **Progetto** | Access Control Platform (controllo accessi per edifici e aree riservate) |
| **Team** | LA PICCIONAIA |
| **Data** | 2026-11 |
| **Versione** | v1 |

Il codice è lo stesso in ogni ambiente: cambia solo il file di variabili che
gli passiamo. Tutte le variabili sono lette in un solo punto,
[`src/config.ts`](../src/config.ts) (backend), più due righe del simulatore in
[`simulator/simulate.ts`](../simulator/simulate.ts). L'elenco completo, senza
valori veri, è [`.env.example`](../.env.example).

## Variabili d'ambiente

"Obbligatoria" = il processo si ferma se manca.

| Variabile | Chi la legge | Scopo | Default | Obbligatoria | Ambiente(i) |
|---|---|---|---|---|---|
| `PORT` | backend (`config.ts`), simulatore se manca `SIMULATOR_URL` | porta su cui il backend resta in ascolto | `3000` (anche se è vuota) | No, ma se c'è deve essere un intero tra 1 e 65535 | DEV `3000`, TEST `3100` |
| `DB_PATH` | backend (`config.ts`, usata in `db.ts`) | file SQLite; la cartella viene creata se non esiste; `:memory:` = database in memoria | nessuno | Sì | DEV `./data/dev.sqlite`, TEST `./data/test.sqlite` |
| `SIMULATOR_API_KEY` | backend (`middleware/simulatorKey.ts`) e simulatore | chiave che il lettore badge manda nell'header `X-API-Key`; backend e simulatore devono avere la stessa | nessuno | Sì (backend e simulatore) | diversa in ogni ambiente; **secret** |
| `SIMULATOR_URL` | solo simulatore | indirizzo del backend a cui il simulatore manda le richieste | `http://localhost:<PORT>` | No | DEV non impostata, TEST `http://localhost:3100` |
| `LOGIN_MAX_ATTEMPTS` | backend (`config.ts`, usata in `auth/loginAttempts.ts`) | tentativi di login falliti ammessi per username nella finestra; oltre, il login risponde 429 (#93) | `5` | No, ma se c'è deve essere un intero maggiore di 0 | tutti, default |
| `LOGIN_WINDOW_MINUTES` | backend (`config.ts`, usata in `auth/loginAttempts.ts`) | durata in minuti della finestra dei tentativi (#93) | `15` | No, ma se c'è deve essere un intero maggiore di 0 | tutti, default |

Non ci sono altre variabili: un `grep -rn "process.env" src simulator scripts`
trova solo queste. Non abbiamo una variabile per il livello di log perché il
codice non ne usa: documentarla sarebbe sbagliato.

## Dove vive la configurazione, per ambiente

### DEV

`config/dev.env`, **non versionato** (è in `.gitignore`). Ognuno lo crea una
volta con `cp .env.example config/dev.env` e mette una chiave casuale. Si usa
con:

- `npm run dev` (backend dal TypeScript);
- `npm run simulate` e `npm run crea-operatore`;
- `node --env-file=config/dev.env dist/server.js` (versione compilata);
- `docker run --env-file config/dev.env -p 3000:3000 <immagine>` (container).

Database locale `data/dev.sqlite`, dati finti.

### TEST

`config/test.env`, **versionato**: contiene solo valori di prova, e la sua
chiave protegge soltanto l'ambiente di test. Rispetto a DEV cambiano la porta
(3100), il file del database (`data/test.sqlite`), la chiave e l'indirizzo
esplicito del simulatore. Si usa con:

- `npm run dev:test` e `npm run simulate:test`;
- `docker run --env-file config/test.env -p 3100:3100 <immagine>`, cioè la
  stessa immagine di DEV con un altro file.

Dati di prova (badge e varchi inventati di `dati_db_test.sql`), da caricare
una volta con il backend TEST avviato, perché le tabelle le crea lui:

```bash
node --env-file=config/test.env -e "const fs=require('fs');const {DatabaseSync}=require('node:sqlite');new DatabaseSync(process.env.DB_PATH).exec(fs.readFileSync('dati_db_test.sql','utf8'))"
```

Con questi dati `npm run simulate:test` dà `Esiti come attesi: 10/10`; a
database vuoto 7/10, perché tre scenari si aspettano badge che esistono.

### Test automatici (`npm test`)

Non usano né `dev.env` né `test.env`: ogni file di test imposta
`DB_PATH=:memory:` e una chiave finta **prima** di importare l'app. Così i
test non toccano mai `data/` e non dipendono da cosa c'è nel PC di chi li
lancia.

### Formato dei file

Valgono sia per `node --env-file` sia per `docker --env-file`:

- una variabile per riga;
- niente virgolette, perché Docker le terrebbe come parte del valore;
- commenti solo su righe proprie.

## Secret

L'unico secret è `SIMULATOR_API_KEY`: chi la conosce può registrare passaggi
come se fosse un lettore badge. Dove vive:

- **DEV**: in `config/dev.env`, non versionato.
- **TEST locale**: in `config/test.env`, con un valore dichiaratamente di prova.
- **Cluster (MicroK8s, lezione 5)**: va passata come Secret Kubernetes montato
  come variabile d'ambiente nel Deployment, mai scritta nell'immagine. Per
  questo `npm start` non legge nessun file e prende le variabili dall'ambiente
  del container.

Le password degli operatori non sono configurazione: stanno nel database come
hash scrypt (vedi `src/auth/`).

## Comportamento all'avvio

`config.ts` controlla tutte le variabili prima che il server parta. Se ne
manca una obbligatoria, o `PORT` non è valida, scrive **tutti** i problemi su
stderr ed esce con codice 1, senza mettersi in ascolto. Esempio reale
(`PORT=abc`, senza `DB_PATH` e senza `SIMULATOR_API_KEY`):

```
Configurazione non valida:
  - PORT vale "abc": serve un numero intero tra 1 e 65535
  - manca DB_PATH
  - manca SIMULATOR_API_KEY
Partite da .env.example: in locale copiatelo in config/dev.env e valorizzatelo.
```

Il comportamento è coperto da `tests/unit/config.test.ts`.

Prima di questa versione:

- una `PORT=` vuota (come nel modello del corso) faceva ascoltare il server su
  una porta casuale (`Server avviato su http://localhost:0`);
- `PORT=abc` faceva crollare `app.listen` con `ERR_SOCKET_BAD_PORT`;
- una variabile mancante produceva uno stack trace con una sola variabile alla
  volta.

**Vincolo noto:** `db.ts` legge `schema.sql` dalla cartella da cui si avvia il
processo. Il backend va quindi avviato dalla radice del progetto (nel container
è `WORKDIR /app`).

## Guasto diagnosticato

Il guasto è stato introdotto apposta in `config/test.env` (ambiente TEST)
durante la preparazione con Claude Code, e poi diagnosticato un controllo alla
volta. Gli output qui sotto sono quelli ottenuti davvero.

- **Sintomo**: lanciando il simulatore contro TEST (`npm run simulate:test`)
  nessun passaggio veniva registrato, e il simulatore si fermava subito con:
  ```
  Simulatore lettore badge → http://localhost:3100 (10 scenari)
  Errore: backend non raggiungibile (è avviato?) su http://localhost:3100. Varco lasciato chiuso, simulazione interrotta.
  ```
- **Ipotesi**: il percorso della richiesta è simulatore → rete (`SIMULATOR_URL`)
  → backend (`PORT`) → database. L'errore è "non raggiungibile", non un 401 né
  un 500. Quindi la richiesta non arriva al backend: o il backend è spento, o
  ascolta da un'altra parte. La chiave e il database non c'entrano ancora.
- **Verifica**, un controllo alla volta:
  1. `curl -s http://localhost:3100/health` non risponde (`curl exit=7`,
     connessione rifiutata): su 3100 non c'è nessuno.
  2. Il log del backend TEST dice `Server avviato su http://localhost:3200`:
     il backend è acceso, ma su un'altra porta.
  3. `curl -s http://localhost:3200/health` risponde `{"status":"ok"}`.
  4. `grep -E "^(PORT|SIMULATOR_URL)=" config/test.env` mostra `PORT=3200` e
     `SIMULATOR_URL=http://localhost:3100`.
- **Causa**: in `config/test.env` era stata cambiata `PORT` da 3100 a 3200
  senza cambiare `SIMULATOR_URL`. È il primo punto della catena diverso
  dall'atteso: backend e simulatore leggono lo stesso file, ma due righe non
  erano più d'accordo.
- **Correzione**: rimessa `PORT=3100` in `config/test.env`, l'unica modifica.
  Riverifica: backend TEST riavviato, `curl http://localhost:3100/health`
  risponde `{"status":"ok"}`, e `npm run simulate:test` arriva in fondo ai 10
  scenari, con gli esiti registrati nel database `data/test.sqlite`.
  Lezione per il futuro: chi cambia `PORT` in un ambiente deve cambiare anche
  `SIMULATOR_URL`. Il commento sopra `SIMULATOR_URL` in `config/test.env` lo
  ricorda.
