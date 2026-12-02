# Access Control Platform

| | |
|---|---|
| **Cliente** | Aurea Precision Components S.p.A. |
| **Team** | *LA PICCIONAIA* |
| **Membri** | Dario D'Alessandro<br>Nicolò Florean<br>Gianmarco Tonelli |
| **Data** | 30/09/2026 |
| **Versione** | v0.1 |

## Cosa fa questo progetto

Sistema centralizzato per gestire chi può entrare in quali aree dell'azienda
(uffici, reparti, laboratori, magazzino, sala sistemi): valuta ogni richiesta
di accesso di un badge a un varco, concede o nega l'ingresso in base ai
permessi configurati e conserva lo storico di tutti i tentativi per analisi e
audit. Dettagli in [`docs/requirements.md`](./docs/requirements.md).

## Il problema

Aurea Precision Components S.p.A., azienda di produzione meccanica di
precisione, gestisce oggi i permessi di accesso alle sue aree (uffici, reparti
produttivi, laboratori, magazzino, sala sistemi) in modo frammentato. Alcune di
queste aree devono essere accessibili solo a personale autorizzato. Senza un
sistema centrale non si può garantire che entri solo chi ne ha diritto, né
ricostruire dopo chi ha tentato di accedere, dove e quando.

L'azienda chiede una piattaforma centralizzata che:

- gestisca utenti, badge, edifici, aree, varchi e autorizzazioni;
- valuti ogni richiesta di accesso (badge, varco, timestamp) e risponda
  `ACCESS_GRANTED` o `ACCESS_DENIED` secondo regole configurate;
- registri ogni tentativo con esito e motivazione, e permetta agli
  amministratori di consultare lo storico e vedere i tentativi negati.

### Vincoli principali

- Nella prima fase non ci sono lettori badge reali: un simulatore software
  invia le richieste come se arrivassero dai varchi.
- I badge devono essere dati di test.
- La dimostrazione deve includere utenti con permessi diversi e più aree.
- La decisione di concedere o negare l'accesso deve restare completamente
  deterministica, basata sulle regole configurate. L'AI può solo supportare
  gli operatori, ad esempio sintetizzando pattern anomali.
- L'architettura deve restare modulare e pronta a più sedi, più varchi e
  futuri dispositivi reali.

## Stack

| | |
|---|---|
| **Backend** | Node.js 22.9 o superiore (sviluppato su Node 24), TypeScript, Express 5 |
| **Database** | SQLite tramite il modulo `node:sqlite` integrato in Node: nessun server da installare |
| **Test** | `node:test` eseguito con `tsx` |
| **Frontend** | console web minima in `public/` (HTML, CSS e JavaScript senza framework), servita dal backend |

## Come si esegue

La procedura completa, da una copia pulita fino alla verifica con i dati di
test, è in [`docs/installazione.md`](./docs/installazione.md). In breve:

```bash
npm install
cp .env.example config/dev.env   # una volta sola: config/dev.env non è nel repository;
                                 # poi cambiate SIMULATOR_API_KEY con una chiave casuale
npm run dev              # avvia il backend in DEV (config/dev.env), dal TypeScript
npm run dev:test         # stesso codice, ambiente TEST (config/test.env, porta 3100)
npm run seed:test        # dati di test e operatori di prova nel database di TEST
```

Le variabili, i due ambienti e il guasto diagnosticato sono in
[`docs/configuration.md`](./docs/configuration.md).

Per avviare la versione compilata, il TypeScript va prima tradotto in `dist/`:

```bash
npm run build            # compila src/ in dist/
npm start                # avvia dist/server.js con le variabili già nell'ambiente
                         # (così parte nel container); in locale:
node --env-file=config/dev.env dist/server.js
```

Altri comandi:

```bash
npm test                 # tutti i test automatici (database in memoria, non tocca data/)
npm run test:unit        # solo i test unitari: logica pura, senza database né server
npm run test:integration # solo i test di integrazione: API e database
npm run typecheck        # controllo dei tipi su src/ e tests/, senza generare file
npm run simulate         # con il backend avviato: il simulatore del lettore badge
                         # manda gli scenari di simulator/scenari.json e stampa gli esiti
npm run simulate:test    # lo stesso, contro il backend avviato con npm run dev:test
npm run crea-operatore -- <username> <ruolo>   # crea un operatore di prova (chiede la password)
```

Verifica rapida: con il backend avviato, `curl http://localhost:3000/health`
deve rispondere `{"status":"ok"}`. Le API sono descritte in
[`docs/api.md`](./docs/api.md).

### Console web

Con il backend avviato, aprite `http://localhost:3000` nel browser: compare la
pagina di login della console. Per vederla funzionare:

```bash
npm run crea-operatore -- admin.sicurezza admin_sicurezza   # chiede la password
npm run simulate                                            # riempie lo storico
```

Entrate con l'operatore appena creato: vedete lo storico degli accessi, con i
tentativi negati evidenziati in rosso. Un operatore `admin_tecnico` entra ma
riceve il messaggio di ruolo non ammesso. Il token del login resta solo nella
pagina: ricaricandola si rifà il login.

Le schede **Edifici**, **Aree**, **Varchi** e **Dipendenti e badge** (T15)
elencano, creano ed eliminano (o disattivano, per i badge) gli elementi. Gli
errori del backend, per esempio il badge doppio (409), compaiono in alto con il
loro messaggio. La console non contiene regole sui ruoli: se un ruolo non è
ammesso è il backend a rispondere 403.

Nella scheda **Storico** (T20) ci sono i filtri per badge, varco, area, esito e
periodo (i parametri di `GET /api/access-events`); i negati restano in rosso.
La scheda **Autorizzazioni** crea e revoca le autorizzazioni. Un responsabile di
area vede solo lo storico delle sue aree e gestisce solo le loro autorizzazioni:
lo decide il backend.

## Container e Kubernetes

Il backend ha un `Dockerfile` e i manifest per MicroK8s in `k8s/`:

```bash
docker build -t lapiccionaia/backend:1.0.0 .
docker run --rm -p 3000:3000 -e DB_PATH=/app/data/access-control.sqlite \
  -e SIMULATOR_API_KEY=chiave-di-prova lapiccionaia/backend:1.0.0
```

Pubblicazione sul registry di MicroK8s, `kubectl apply` dei manifest e
verifica sono in [`docs/deploy-microk8s.md`](./docs/deploy-microk8s.md).

## Struttura del repository

```
.
├── README.md             questo file
├── CONTRIBUTING.md       branch, commit, review, Definition of Done
├── package.json          dipendenze e comandi
├── tsconfig.json         controllo dei tipi (src/ e tests/)
├── tsconfig.build.json   compilazione di src/ in dist/
├── .env.example          tutte le variabili d'ambiente, senza valori veri
├── config/               test.env (versionato); dev.env lo crea ognuno, non è versionato
├── schema.sql            tabelle del database
├── dati_db_test.sql      dati di prova, solo inventati
├── public/             console web: index.html, style.css, app.js
├── src/
│   ├── server.ts         avvia l'app sulla porta letta da PORT
│   ├── app.ts            monta le rotte e il gestore degli errori
│   ├── config.ts         legge la configurazione da variabili d'ambiente
│   ├── db.ts             apre il database e applica schema.sql
│   ├── auth/             hash delle password e sessioni degli operatori
│   ├── controllers/      traduzione HTTP ↔ servizio
│   ├── services/         regole e validazione
│   ├── domain/           motore di decisione degli accessi (funzione pura)
│   ├── middleware/       controlli prima delle rotte (chiave del lettore badge)
│   ├── repositories/     unico punto che contiene SQL
│   └── seed/             dati di test (T21)
├── Dockerfile          immagine del backend (vedi docs/deploy-microk8s.md)
├── k8s/                manifest Kubernetes per MicroK8s
├── scripts/              comandi di servizio (crea-operatore, seed-test)
├── simulator/            simulatore del lettore badge (scenari in scenari.json)
├── tests/
│   ├── unit/             test della logica pura (motore di decisione)
│   └── integration/      test delle API con il database
└── docs/                 requisiti, casi d'uso, architettura, backlog,
                          modello dati, API, uso dell'AI
```

## Backlog e attività

Il backlog è in [`docs/backlog.md`](./docs/backlog.md). Le attività sono
issue su GitHub, ciascuna con un assegnatario, e il loro stato si segue sulla
[board del progetto](https://github.com/users/Cavol00/projects/1)
(da fare → in corso → in revisione → fatto).

## Come contribuire

Branch strategy, convenzioni di commit e Definition of Done sono in
[`CONTRIBUTING.md`](./CONTRIBUTING.md) — leggetelo prima di aprire il primo
branch.

## Demo online (Vercel)

Una demo pubblica della console gira su **https://lapiccionaia-access-control.vercel.app**
(operatori di prova: vedi [`docs/installazione.md`](./docs/installazione.md)).

- `api/index.ts` adatta l'app Express a una funzione serverless di Vercel;
  `vercel.json` manda tutte le richieste lì e include console, schema e dati di prova.
- Il database di demo sta in `/tmp` e viene ricreato con i dati di test e i 10 scenari
  del simulatore a ogni avvio a freddo: **le modifiche non sono permanenti**.
- Le sessioni sono in memoria: se Vercel risponde da un'istanza nuova bisogna rifare il login.
- Solo dati e password di prova. Pubblicazione: `npx vercel deploy --prod`.
