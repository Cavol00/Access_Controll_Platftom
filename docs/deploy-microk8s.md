# Container e MicroK8s

Come costruire l'immagine del backend e farla girare su MicroK8s (lezione 5).
I file sono `Dockerfile`, `.dockerignore` e la cartella `k8s/`.

## Cosa gira nel cluster

| Oggetto | File | A cosa serve |
|---|---|---|
| Deployment `backend` | `k8s/deployment-backend.yaml` | 1 Pod con l'immagine `localhost:32000/lapiccionaia/backend:1.0.0` |
| Service `backend-svc` | `k8s/service-backend.yaml` | indirizzo stabile dentro il cluster, porta 80 → 3000 del container |
| ConfigMap `backend-config` | `k8s/configmap.yaml` | `PORT`, `DB_PATH` (non sensibili) |
| Secret `backend-secret` | `k8s/secret-example.yaml` | `SIMULATOR_API_KEY` (nel repo solo un valore di esempio) |
| PVC `backend-data` | `k8s/pvc-backend.yaml` | disco per il file SQLite, sopravvive ai riavvii del Pod |
| Ingress `lapiccionaia-ingress` | `k8s/ingress.yaml` | host `accessi.lapiccionaia.test` → `backend-svc` |

**Perché una sola replica.** SQLite è un unico file con un solo scrittore, su
un disco `ReadWriteOnce`. Due Pod scriverebbero sullo stesso file. Per lo
stesso motivo il Deployment usa `strategy: Recreate`: il Pod vecchio si ferma
prima che parta il nuovo. Per scalare servirebbe un database con un server.

## Prerequisiti

MicroK8s avviato con gli addon:

```bash
microk8s status --wait-ready
microk8s enable dns hostpath-storage registry ingress
```

Su Mac MicroK8s gira dentro una macchina virtuale Multipass (`microk8s-vm`):
il registry `localhost:32000` e l'Ingress sono *dentro la VM*. L'IP della VM:

```bash
multipass info microk8s-vm | grep IPv4
```

## 1 · Immagine

```bash
docker build -t lapiccionaia/backend:1.0.0 .
docker run --rm lapiccionaia/backend:1.0.0 whoami     # deve stampare "node", non "root"
```

Pubblicarla sul registry di MicroK8s. Su Linux, con MicroK8s sulla stessa
macchina:

```bash
docker tag lapiccionaia/backend:1.0.0 localhost:32000/lapiccionaia/backend:1.0.0
docker push localhost:32000/lapiccionaia/backend:1.0.0
```

Su Mac il registry è nella VM: in Docker Desktop → Settings → Docker Engine
aggiungete `"insecure-registries": ["<IP-VM>:32000"]`, Apply & restart, poi:

```bash
docker tag lapiccionaia/backend:1.0.0 <IP-VM>:32000/lapiccionaia/backend:1.0.0
docker push <IP-VM>:32000/lapiccionaia/backend:1.0.0
```

Dentro la VM lo stesso registry si chiama `localhost:32000`, quindi il
manifest resta `localhost:32000/lapiccionaia/backend:1.0.0`. Verifica:
`curl http://<IP-VM>:32000/v2/_catalog`.

## 2 · Manifest

```bash
microk8s kubectl apply -f k8s/configmap.yaml -f k8s/pvc-backend.yaml
# Secret vero (la chiave non va nel repository):
microk8s kubectl create secret generic backend-secret \
  --from-literal=SIMULATOR_API_KEY="$(openssl rand -hex 32)"
microk8s kubectl apply -f k8s/deployment-backend.yaml -f k8s/service-backend.yaml -f k8s/ingress.yaml
```

Dopo aver cambiato la ConfigMap o il Secret: `apply` e poi
`microk8s kubectl rollout restart deploy/backend` (le variabili si leggono
all'avvio).

## 3 · Verifica

```bash
microk8s kubectl get pods                       # backend-... Running, 0 restart
microk8s kubectl get svc backend-svc            # ClusterIP, porta 80
microk8s kubectl get endpoints backend-svc      # NON vuoto: selector = label
microk8s kubectl describe pod -l app=backend    # Environment: da backend-config e backend-secret
microk8s kubectl get ingress                    # ADDRESS presente
microk8s kubectl logs deploy/backend            # "Server avviato su ..."
curl --resolve accessi.lapiccionaia.test:80:<IP-VM> http://accessi.lapiccionaia.test/health   # {"status":"ok"}
```

Senza Ingress basta il port-forward:
`microk8s kubectl port-forward svc/backend-svc 8080:80`, poi
`curl localhost:8080/health`.

## Problemi tipici

- `ImagePullBackOff`: l'immagine non è sul registry o il tag non combacia.
- `CrashLoopBackOff`: leggete `microk8s kubectl logs deploy/backend`. Il
  messaggio "Variabile d'ambiente mancante" vuol dire ConfigMap o Secret non
  creati o con il nome sbagliato.
- Endpoint vuoti: label del Pod e selector del Service diversi.
- Ingress senza ADDRESS: addon `ingress` non abilitato.
- PVC `Pending`: addon `hostpath-storage` non abilitato.
