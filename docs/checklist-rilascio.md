# Checklist di rilascio

Compilata con il rilascio vero del 09/12/2026 (versione **1.0.1**, poi prova di
un rilascio sbagliato 1.0.2 e rollback). Output completi in `deployment.md`.

## Prima del rilascio

| | Controllo | Esito |
|---|---|---|
| ☑ | `npm test` verde sul branch | 150/150 |
| ☑ | Versione nuova con tag che non esiste già (`1.0.1`) | ok |
| ☑ | Immagine costruita (`docker build -t …:1.0.1 .`) e caricata nel cluster | ok |
| ☑ | Tag aggiornato in `k8s/deployment-backend.yaml` | ok |
| ☑ | Segreti presenti sul cluster (`backend-secret`, `lapiccionaia-tls`), nessun segreto nel repo | ok |
| ☑ | Annotata la versione in esercizio prima del rilascio (rollback possibile) | revisione 1 = 1.0.0 |

## Durante

| | Controllo | Esito |
|---|---|---|
| ☑ | `kubectl apply -f k8s/deployment-backend.yaml` | configured |
| ☑ | `kubectl annotate … kubernetes.io/change-cause="1.0.1: …"` | ok |
| ☑ | `kubectl rollout status deployment/backend` | successfully rolled out |

## Dopo

| | Controllo | Esito |
|---|---|---|
| ☑ | `curl https://accessi.lapiccionaia.test/health` → `{"status":"ok"}` | ok (dopo pochi secondi di 503, previsto con Recreate) |
| ☑ | Console su `/` → `200`, titolo «Console accessi» | ok (era 404 nella 1.0.0) |
| ☑ | HTTP rimanda su HTTPS (`308`) | ok |
| ☑ | Certificato con `CN=accessi.lapiccionaia.test` | ok |
| ☑ | Login con credenziali sbagliate → `401 credenziali non valide` | ok |

## Rollback (provato)

| | Controllo | Esito |
|---|---|---|
| ☑ | Rilascio sbagliato 1.0.2: Pod in `ErrImagePull`, rollout in timeout | servizio giù (Recreate) |
| ☑ | `kubectl rollout history` mostra le revisioni con il change-cause | 1, 2 (1.0.1), 3 (1.0.2) |
| ☑ | `kubectl rollout undo deployment/backend` | rolled back |
| ☑ | Immagine dopo il rollback: `…/backend:1.0.1` | ok |
| ☑ | `/health` e console di nuovo `200` | ok |

## Note per il prossimo rilascio

- Con `Recreate` c'è sempre un breve fermo: rilasciare in un momento di poco traffico.
- Prima di cambiare il tag, controllare che l'immagine sia davvero nel cluster
  (`docker exec lapiccionaia-control-plane crictl images | grep backend`):
  è l'errore simulato con la 1.0.2.
