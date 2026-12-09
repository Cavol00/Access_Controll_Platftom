# Deployment

| | |
|---|---|
| **Progetto** | Access Control Platform |
| **Team** | LA PICCIONAIA |
| **Laboratorio** | 9 · Deployment applicativo e reverse proxy (#91) |
| **Data della prova** | 09/12/2026 |

## Ambiente di esercizio

| Elemento | Scelta |
|---|---|
| Cluster | Kubernetes locale creato con **kind** (`kind create cluster --name lapiccionaia`), un nodo, su Docker Desktop. MicroK8s non era disponibile sul Mac del laboratorio; i manifest valgono per entrambi (vedi «Differenze con MicroK8s») |
| Reverse proxy | **ingress-nginx** (controller ufficiale per kind), unico punto di ingresso; il Pod non è mai esposto direttamente |
| Applicazione | Deployment `backend`, 1 replica, immagine `localhost:32000/lapiccionaia/backend:<versione>` |
| Dati | PersistentVolumeClaim `backend-data` montato su `/app/data` (file SQLite) |
| Configurazione | ConfigMap `backend-config`; chiave del lettore nel Secret `backend-secret` creato sul cluster |

## Routing

```
browser ──HTTPS──▶ Ingress (ingress-nginx, host accessi.lapiccionaia.test)
                     │  path / (Prefix)
                     ▼
                  Service backend-svc :80 ──▶ Pod backend :3000
                                               (console /, API /api, /health)
```

Chi arriva in HTTP riceve `308` verso HTTPS (annotazione `ssl-redirect`).

## DNS e hostname

Hostname: **`accessi.lapiccionaia.test`**. Il dominio `.test` è riservato ai
test (RFC 2606) e non esiste in Internet: per raggiungerlo basta una riga nel
file hosts

```
127.0.0.1  accessi.lapiccionaia.test
```

oppure `curl --resolve accessi.lapiccionaia.test:443:127.0.0.1`.

## TLS

- Certificato autofirmato generato con `openssl` per `CN=accessi.lapiccionaia.test`
  (con `subjectAltName`), valido 365 giorni.
- Caricato sul cluster come Secret di tipo TLS: `kubectl create secret tls lapiccionaia-tls --cert=tls.crt --key=tls.key`.
- **Certificato e chiave non sono nel repository**: `k8s/ingress.yaml` nomina
  solo il Secret. Il browser segnala il certificato come non attendibile perché
  è autofirmato; `curl --cacert tls.crt` lo verifica. In produzione si userebbe
  un certificato di una CA (per esempio Let's Encrypt con cert-manager).

## Strategia di rilascio

- Ogni versione è un'immagine con un tag che non cambia mai (`1.0.0`, `1.0.1`, …);
  il tag nel Deployment dice cosa gira.
- Strategia **`Recreate`**: prima si ferma il Pod vecchio, poi parte il nuovo.
  È obbligata dal volume `ReadWriteOnce` e da SQLite, che non può essere
  aperto da due Pod. Conseguenza: **qualche secondo di fermo a ogni rilascio**
  (lo si vede nella prova: `503` subito dopo il rollout).
- Ogni rilascio viene annotato con `kubernetes.io/change-cause`, così
  `kubectl rollout history` dice cosa contiene ogni revisione.
- Le probe su `/health` fanno arrivare traffico al Pod solo quando è pronto.

## Strategia di rollback

1. `kubectl rollout history deployment/backend` per vedere le revisioni.
2. `kubectl rollout undo deployment/backend` (o `--to-revision=N`).
3. `kubectl rollout status` e verifica con `curl` su `/health` e `/`.

Con `Recreate` un rilascio rotto lascia il servizio **fermo** finché non si fa
il rollback: per questo il rollback va provato prima di averne bisogno.

## Prova fatta il 09/12/2026 (output reali)

### 1. Primo rilascio (1.0.0)

```
$ openssl req -x509 ... -subj "/CN=accessi.lapiccionaia.test"
-----
$ kubectl create secret tls lapiccionaia-tls --cert=tls.crt --key=tls.key
secret/lapiccionaia-tls created
$ kubectl create secret generic backend-secret --from-literal=SIMULATOR_API_KEY=...
secret/backend-secret created
$ kubectl apply -f k8s/configmap.yaml -f k8s/pvc-backend.yaml -f k8s/deployment-backend.yaml -f k8s/service-backend.yaml -f k8s/ingress.yaml
configmap/backend-config created
persistentvolumeclaim/backend-data created
deployment.apps/backend created
service/backend-svc created
ingress.networking.k8s.io/lapiccionaia-ingress created
$ kubectl rollout status deployment/backend
Waiting for deployment "backend" rollout to finish: 0 of 1 updated replicas are available...
deployment "backend" successfully rolled out
$ kubectl get pods,svc,ingress
NAME                           READY   STATUS    RESTARTS   AGE
pod/backend-74c579f69d-7gb7f   1/1     Running   0          15s

NAME                  TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)   AGE
service/backend-svc   ClusterIP   10.96.63.153   <none>        80/TCP    15s
service/kubernetes    ClusterIP   10.96.0.1      <none>        443/TCP   108s

NAME                                             CLASS   HOSTS                       ADDRESS     PORTS     AGE
ingress.networking.k8s.io/lapiccionaia-ingress   nginx   accessi.lapiccionaia.test   localhost   80, 443   15s
```

### 2. Routing e TLS

```
$ curl --cacert tls.crt https://accessi.lapiccionaia.test/health
{"status":"ok"}
$ curl -I http://accessi.lapiccionaia.test/   (redirect a HTTPS)
HTTP/1.1 308 Permanent Redirect
Location: https://accessi.lapiccionaia.test
$ curl --cacert tls.crt https://accessi.lapiccionaia.test/   (console)
$ curl -v https://accessi.lapiccionaia.test/health  (certificato)
* SSL connection using TLSv1.3 / AEAD-AES256-GCM-SHA384 / [blank] / UNDEF
*  subject: CN=accessi.lapiccionaia.test
```

La console su `/` rispondeva **404**: il Dockerfile non copiava la cartella
`public/`, quindi nel container `express.static` non trovava i file. Bug reale
trovato da questa prova, corretto nella 1.0.1 (`COPY public ./public`).

### 3. Rilascio 1.0.1, rilascio sbagliato 1.0.2 e rollback

```
### Rilascio 1.0.1 (console inclusa nell'immagine)
$ kubectl apply -f k8s/deployment-backend.yaml
deployment.apps/backend configured
$ kubectl annotate deployment/backend kubernetes.io/change-cause="1.0.1: console inclusa nell immagine"
deployment.apps/backend annotated
$ kubectl rollout status deployment/backend
Waiting for deployment "backend" rollout to finish: 0 out of 1 new replicas have been updated...
Waiting for deployment "backend" rollout to finish: 0 out of 1 new replicas have been updated...
Waiting for deployment "backend" rollout to finish: 0 out of 1 new replicas have been updated...
Waiting for deployment "backend" rollout to finish: 0 of 1 updated replicas are available...
deployment "backend" successfully rolled out
$ curl https://accessi.lapiccionaia.test/  (console)
503
<title>503 Service Temporarily Unavailable</title>

### Rilascio sbagliato 1.0.2 (immagine che non esiste)
$ kubectl set image deployment/backend backend=localhost:32000/lapiccionaia/backend:1.0.2
deployment.apps/backend image updated
$ kubectl rollout status deployment/backend --timeout=60s
Waiting for deployment "backend" rollout to finish: 0 out of 1 new replicas have been updated...
Waiting for deployment "backend" rollout to finish: 0 out of 1 new replicas have been updated...
Waiting for deployment "backend" rollout to finish: 0 out of 1 new replicas have been updated...
Waiting for deployment "backend" rollout to finish: 0 of 1 updated replicas are available...
error: timed out waiting for the condition
$ kubectl get pods
NAME                       READY   STATUS         RESTARTS   AGE
backend-7475c557bd-ds8jt   0/1     ErrImagePull   0          60s
$ curl https://accessi.lapiccionaia.test/health  (il Pod 1.0.1 serve ancora)
<html>
<head><title>503 Service Temporarily Unavailable</title></head>
<body>
<center><h1>503 Service Temporarily Unavailable</h1></center>
<hr><center>nginx</center>
</body>
</html>


### Rollback
$ kubectl rollout history deployment/backend
deployment.apps/backend 
REVISION  CHANGE-CAUSE
1         <none>
2         1.0.1: console inclusa nell'immagine
3         1.0.2: rilascio sbagliato

$ kubectl rollout undo deployment/backend
deployment.apps/backend rolled back
$ kubectl rollout status deployment/backend
Waiting for deployment spec update to be observed...
Waiting for deployment "backend" rollout to finish: 0 out of 1 new replicas have been updated...
Waiting for deployment "backend" rollout to finish: 0 out of 1 new replicas have been updated...
Waiting for deployment "backend" rollout to finish: 0 out of 1 new replicas have been updated...
Waiting for deployment "backend" rollout to finish: 0 out of 1 new replicas have been updated...
Waiting for deployment "backend" rollout to finish: 0 of 1 updated replicas are available...
deployment "backend" successfully rolled out
$ kubectl get deployment backend -o jsonpath={..image}
localhost:32000/lapiccionaia/backend:1.0.1
$ kubectl get pods
NAME                     READY   STATUS    RESTARTS   AGE
backend-b59cbdd9-6k7lr   1/1     Running   0          11s
$ curl https://accessi.lapiccionaia.test/health
<html>
<head><title>503 Service Temporarily Unavailable</title></head>
<body>
<center><h1>503 Service Temporarily Unavailable</h1></center>
<hr><center>nginx</center>
</body>
</html>

$ curl https://accessi.lapiccionaia.test/  (console)
503
### Verifica dopo il rollback (qualche secondo dopo)
$ curl https://accessi.lapiccionaia.test/health
{"status":"ok"}
$ curl https://accessi.lapiccionaia.test/  (console)
200
<title>Console accessi</title>
$ curl -X POST https://accessi.lapiccionaia.test/api/auth/login (utente inesistente)
{"error":"credenziali non valide"}
```

Cosa si vede:
- il `503` subito dopo i rollout è il fermo dovuto a `Recreate` (l'Ingress non
  ha ancora il nuovo Pod): pochi secondi dopo risponde `200`;
- con la 1.0.2 (immagine inesistente) il Pod resta in `ErrImagePull` e,
  per `Recreate`, il vecchio Pod è già stato fermato: servizio giù;
- `kubectl rollout undo` riporta la revisione con la 1.0.1 e il servizio torna
  su, console compresa.

## Differenze con MicroK8s

| | kind (prova) | MicroK8s |
|---|---|---|
| Ingress | `ingressClassName: nginx` | `ingressClassName: public` (addon `ingress`) |
| Immagini | `kind load docker-image …` | `docker push localhost:32000/…` (addon `registry`) |
| Storage | classe predefinita `standard` | `microk8s enable hostpath-storage` |

Il PVC non fissa più una `storageClassName`, quindi usa la classe predefinita
di qualunque cluster. La procedura MicroK8s resta in `deploy-microk8s.md`.
