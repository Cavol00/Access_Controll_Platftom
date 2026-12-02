# Installazione e verifica

Progetto: Access Control Platform · Team: LA PICCIONAIA

Questa guida porta da una copia pulita del repository a un sistema avviato e
verificato. Si segue dall'alto in basso, senza saltare passi. Tutti i dati
usati sono **di prova**: nessun dato reale.

## 1. Requisiti

- **Node.js 24** o successivo: il database usa `node:sqlite`, incluso in Node. Controllo: `node --version`.
- **npm**, che si installa insieme a Node.
- **git**.
- Un browser, per la console.
- Facoltativo: **Docker**, per il container (sezione 7).

## 2. Scaricare il progetto e installare le dipendenze

```bash
git clone https://github.com/Cavol00/Access_Controll_Platftom.git
cd Access_Controll_Platftom
npm ci
```

`npm ci` installa esattamente le versioni di `package-lock.json`.

Controllo:

```bash
npm test
```

Deve finire con `fail 0`. I test usano un database in memoria e non creano file.

## 3. Configurazione

Le variabili sono spiegate in [`configuration.md`](./configuration.md). In breve:

- **TEST**: `config/test.env` è già nel repository. Contiene solo valori di prova, con il backend sulla porta 3100 e il database `data/test.sqlite`.
- **DEV**: `config/dev.env` è solo vostro e git lo ignora. Si crea dal modello:

  ```bash
  cp .env.example config/dev.env
  ```

  Poi aprite `config/dev.env` e sostituite `cambiami-con-una-chiave-casuale` con una chiave lunga a piacere.

Il resto di questa guida usa l'ambiente **TEST**, che funziona senza modificare
niente.

## 4. Caricare i dati di test

```bash
npm run seed:test
```

Il comando crea `data/test.sqlite` e lo riempie con questi dati:

- 2 edifici, 6 aree e 7 varchi;
- 7 dipendenti con il loro badge, di cui uno disattivato e uno di un dipendente non attivo;
- autorizzazioni diverse: più aree per lo stesso badge, un periodo di validità, una revocata;
- tre **operatori di prova**, uno per ruolo. Le password sono **solo di prova**: non usatele mai su un database vero.

| Username | Ruolo | Password di prova | Cosa può fare |
|---|---|---|---|
| `admin.sicurezza` | amministratore sicurezza | `prova-sicurezza-1` | tutto: configurazione, autorizzazioni, storico |
| `admin.tecnico` | amministratore tecnico | `prova-tecnico-1` | stato del sistema; per il resto riceve 403 |
| `resp.sedenord` | responsabile di area | `prova-responsabile-1` | storico e autorizzazioni delle sole aree Uffici e Laboratorio |

Se il database contiene già dei dati, il comando si rifiuta e non tocca niente:

```
Dati di test non caricati: il database contiene già dei dati
```

Per ricominciare da zero cancellate il file e rilanciate il comando:

```bash
rm data/test.sqlite
```

## 5. Avviare il backend

```bash
npm run dev:test
```

Deve stampare `Server avviato su http://localhost:3100`. Lasciate questo
terminale aperto.

Controllo, in un secondo terminale:

```bash
curl http://localhost:3100/health
```

Deve rispondere `{"status":"ok"}`.

## 6. Verifica

### 6.1 Il simulatore del lettore badge

In un secondo terminale:

```bash
npm run simulate:test
```

Il simulatore manda 10 richieste di accesso e confronta ogni esito con quello
atteso. Deve finire con:

```
Esiti come attesi: 10/10
```

Tra gli esiti ci sono sia `ACCESS_GRANTED` sia `ACCESS_DENIED`. I negati sono:
area non autorizzata, badge disattivato, dipendente non attivo, badge e varco
sconosciuti.

Se dice "backend non raggiungibile", il backend del punto 5 non è acceso,
oppure `PORT` e `SIMULATOR_URL` in `config/test.env` non coincidono (vedi il
guasto descritto in [`configuration.md`](./configuration.md)).

### 6.2 La console

Aprite `http://localhost:3100` nel browser.

1. Entrate come `admin.sicurezza`. La scheda **Storico** mostra i 10 tentativi del simulatore, con i negati in rosso.
2. Nei filtri scegliete Esito **negati** e premete **Filtra**: restano solo righe "Negato".
3. **Dipendenti e badge**:
   - assegnate un secondo badge a Mario Rossi: compare il messaggio del backend "il dipendente ha già il badge BADGE-TEST-001…";
   - create un dipendente nuovo: compare "Dipendente creato.".
4. **Autorizzazioni**:
   - create un'autorizzazione, per esempio badge `5`, area `1`;
   - revocatela con **Revoca**: in tabella risulta "revocata".
5. Premete **Esci** ed entrate come `resp.sedenord`.
   - Lo storico mostra solo eventi dei varchi di Uffici e Laboratorio.
   - In Autorizzazioni, una nuova autorizzazione sull'area `4` riceve "puoi gestire le autorizzazioni solo delle tue aree".
6. Premete **Esci** ed entrate come `admin.tecnico`. Lo storico risponde con il messaggio di ruolo non ammesso.

Se tutti i passi danno questi risultati, l'installazione è verificata.

## 7. Con il container (facoltativo)

Con Docker avviato:

```bash
docker build -t lapiccionaia/backend:1.0.0 .
docker run --rm -p 3100:3100 --env-file config/test.env -e DB_PATH=/app/data/test.sqlite lapiccionaia/backend:1.0.0
```

Il database del container è nuovo e vuoto. Per avere i dati di test anche lì,
seguite la pubblicazione su MicroK8s, con il disco persistente, in
[`deploy-microk8s.md`](./deploy-microk8s.md).

## 8. Problemi frequenti

| Sintomo | Causa probabile | Cosa fare |
|---|---|---|
| `Configurazione non valida: …` all'avvio | manca una variabile o ha un valore sbagliato | il messaggio dice quale; vedere `configuration.md` |
| `npm ci` fallisce | versione di Node troppo vecchia | `node --version` deve dire 24 o più |
| il login risponde "credenziali non valide" | dati di test non caricati, o password sbagliata | punto 4 |
| lo storico è vuoto | il simulatore non è stato lanciato | punto 6.1 |
