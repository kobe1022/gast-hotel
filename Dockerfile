# syntax=docker/dockerfile:1
ARG NODE_VERSION=26
ARG PNPM_VERSION=12.23.0

# =============================================================================
# S t a g e   1 :   b a u e n   ( T y p e S c r i p t   -   >   J S )
# =============================================================================
FROM node:${NODE_VERSION}-alpine AS build
ARG PNPM_VERSION
WORKDIR /app

RUN npm install --global pnpm@${PNPM_VERSION}

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY tsconfig.json ./
COPY scripts ./scripts
COPY src ./src
# "posttsc" kopiert zusaetzlich config.toml und das TLS-Verzeichnis nach dist/
RUN pnpm run tsc

# =============================================================================
# S t a g e   2 :   n u r   P r o d - D e p e n d e n c i e s
# =============================================================================
FROM node:${NODE_VERSION}-alpine AS deps
ARG PNPM_VERSION
WORKDIR /app

RUN npm install --global pnpm@${PNPM_VERSION}

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --prod --frozen-lockfile

# =============================================================================
# S t a g e   3 :   m i n i m a l e s   L a u f z e i t - I m a g e
# =============================================================================
FROM node:${NODE_VERSION}-alpine AS final
WORKDIR /app
ENV NODE_ENV=production

COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=deps --chown=node:node /app/node_modules ./node_modules

# Laeuft nicht als root (Image bringt den User "node" bereits mit)
USER node

EXPOSE 3000

# TLS-Zertifikat (siehe ReadMe.md) zur Laufzeit nach dist/src/config/tls
# mounten, z.B.: -v ./src/config/tls:/app/dist/src/config/tls:ro
# Secrets (DATABASE_URL, CLIENT_SECRET, ...) per -e bzw. --env-file setzen,
# nicht ins Image backen.

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD ["node", "-e", "require('https').get({hostname:'localhost',port:3000,path:'/admin/health/liveness',rejectUnauthorized:false},(res)=>process.exit(res.statusCode===200?0:1)).on('error',()=>process.exit(1))"]

CMD ["node", "dist/src/index.mjs"]
