# Progetto: Access Control Platform  ·  Team: LA PICCIONAIA  ·  v1.0.1
#
# Immagine del backend in due fasi:
#   1. "build": installa tutte le dipendenze e compila il TypeScript in dist/;
#   2. finale: solo Node, le dipendenze di produzione e dist/. Il compilatore
#      e i sorgenti restano nella prima fase e non finiscono nell'immagine.

# ---- Fase 1: compilazione ----
# Alpine è la variante più piccola di Node; il tag è preciso (mai "latest"),
# così sappiamo sempre quale versione gira.
FROM node:24.13.1-alpine3.22 AS build
WORKDIR /app

# Prima solo i file delle dipendenze: finché non cambiano, Docker riusa la
# cache e non reinstalla tutto a ogni modifica del codice.
COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build

# ---- Fase 2: immagine finale ----
FROM node:24.13.1-alpine3.22
ENV NODE_ENV=production
WORKDIR /app

# Solo le dipendenze di produzione (express): niente typescript, tsx, @types.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=build /app/dist ./dist
# db.ts legge schema.sql dalla cartella di lavoro all'avvio.
COPY schema.sql ./
# La console web (servita da express.static): senza questa riga / risponde 404 (#91).
COPY public ./public

# La cartella del database deve essere scrivibile dall'utente non root.
RUN mkdir -p data && chown node:node data

# L'immagine node ha già l'utente non privilegiato "node" (uid 1000).
USER node

# Documentazione: il backend ascolta sulla PORT della ConfigMap, 3000.
EXPOSE 3000

# Forma exec: node è il processo principale e riceve SIGTERM da Kubernetes.
# Niente "npm start": npm starebbe in mezzo e non inoltrerebbe bene i segnali.
# Nessuna variabile d'ambiente qui: arrivano da ConfigMap e Secret.
CMD ["node", "dist/server.js"]
