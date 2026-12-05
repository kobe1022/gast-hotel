# syntax=docker/dockerfile:1

# Aufruf:   docker buildx bake
#           docker build --tag gast-hotel:local .

ARG NODE_VERSION=26.13.1
ARG PNPM_VERSION=12.23.0
# Gehaertetes Laufzeit-Image ohne Shell und Paketmanager ("distroless"), ohne
# Anmeldung verfuegbar. Alternative mit "docker login dhi.io":
#   --build-arg RUNTIME_IMAGE=dhi.io/node:26-debian13
ARG RUNTIME_IMAGE=gcr.io/distroless/nodejs26-debian13:nonroot

# =============================================================================
# S t a g e   1 :   b a u e n   ( T y p e S c r i p t   -   >   J S )
# =============================================================================
FROM node:${NODE_VERSION}-trixie-slim AS build
ARG PNPM_VERSION
WORKDIR /app

RUN npm install --global pnpm@${PNPM_VERSION}

# pnpm-workspace.yaml gehoert dazu: darin stehen die Einstellungen fuer pnpm
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY tsconfig.json ./
COPY scripts ./scripts
COPY src ./src
# "posttsc" kopiert zusaetzlich config.toml und die SQL-Skripte nach dist/
RUN pnpm run tsc && find dist -name '*.test.mjs*' -delete

# =============================================================================
# S t a g e   2 :   n u r   P r o d - D e p e n d e n c i e s
# =============================================================================
FROM node:${NODE_VERSION}-trixie-slim AS dependencies
ARG PNPM_VERSION
WORKDIR /app

RUN npm install --global pnpm@${PNPM_VERSION}

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --prod --frozen-lockfile

# =============================================================================
# S t a g e   3 :   L a u f z e i t - I m a g e
# =============================================================================
FROM ${RUNTIME_IMAGE} AS final
WORKDIR /app
ENV NODE_ENV=production \
    PATH=/nodejs/bin:/usr/local/bin:/usr/bin:/bin

# Die Dateien gehoeren root, der Server kann sie nur lesen
COPY package.json ./
COPY --from=build /app/dist/src ./dist/src
COPY --from=dependencies /app/node_modules ./node_modules
# Konfiguration fuer den Betrieb im Container
COPY extras/compose/gast/config.toml ./dist/src/config/config.toml

# Laeuft nicht als root
USER 65532:65532

EXPOSE 3000

# Zur Laufzeit noetig, siehe extras/compose/gast:
#   TLS-Zertifikat des Servers   -> /app/dist/src/config/tls
#   Zertifikat der Datenbank     -> /certs
#   DB_PASSWORD(_FILE), CLIENT_SECRET(_FILE)

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --start-interval=2s --retries=3 \
    CMD ["node", "-e", "require('https').get({hostname:'localhost',port:3000,path:'/admin/health/liveness',rejectUnauthorized:false},(res)=>process.exit(res.statusCode===200?0:1)).on('error',()=>process.exit(1))"]

LABEL org.opencontainers.image.title="gast-hotel" \
    org.opencontainers.image.description="Appserver zur Verwaltung von Hotelgaesten" \
    org.opencontainers.image.version="2026.11.1"

ENTRYPOINT ["node", "dist/src/index.mjs"]
