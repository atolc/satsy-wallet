# ============================================
# Stage 1: Dependencies
# ============================================
FROM node:22-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci

# ============================================
# Stage 2: Builder
# ============================================
FROM node:22-alpine AS builder
WORKDIR /app

# Copiar dependencias
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Variables de entorno para el build (ARG no persisten en la imagen final)
ARG DATABASE_URL
ARG NEXT_PUBLIC_APP_URL

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

# Prisma generate (necesario para el build)
RUN npx prisma generate

# Build de Next.js
RUN npm run build

# ============================================
# Stage 3: Runner (imagen final optimizada)
# ============================================
FROM node:22-alpine AS runner
WORKDIR /app

# Usuario no-root para seguridad
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copiar build standalone de Next.js
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Variables de entorno que deben pasarse en runtime (ver abajo)
ENV DATABASE_URL=""
ENV AUTH_SESSION_SECRET=""
ENV APP_URL=""
ENV POSTGRES_HOST=""
ENV POSTGRES_PORT=""
ENV POSTGRES_USER=""
ENV POSTGRES_PASSWORD=""
ENV POSTGRES_DB=""
ENV BITCOIN_RPC_HOST=""
ENV BITCOIN_RPC_PORT=""
ENV BITCOIN_RPC_URL=""
ENV BITCOIN_RPC_USERNAME=""
ENV BITCOIN_RPC_PASSWORD=""
ENV BITCOIN_RPC_WALLET=""
ENV LND_GRPC_HOST=""
ENV LIGHTNING_URL=""
ENV LND_TLS_CERT_BASE64=""
ENV LND_MACAROON_BASE64=""
ENV AUTH_SESSION_TTL_DAYS="30"
ENV DEMO_USER_EMAIL=""
ENV DEMO_USER_PASSWORD=""
ENV DEMO_USER_NAME=""

CMD ["node", "server.js"]
