# Front HRM (Next.js 16) — image standalone pour le serveur de prod.
# Build multi-étapes : deps -> build -> runner minimal (node server.js).

# ---------- deps ----------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---------- build ----------
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Variables PUBLIQUES figées au build (NEXT_PUBLIC_*). Passées en build-args par le CI.
ARG NEXT_PUBLIC_APP_URL=https://hrm.yowyob.com
ARG NEXT_PUBLIC_APP_NAME="HR Core"
ARG NEXT_PUBLIC_DEFAULT_CURRENCY=XAF
ARG NEXT_PUBLIC_DEFAULT_LOCALE=fr
ARG NEXT_PUBLIC_SUPPORTED_LOCALES=fr,en
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL \
    NEXT_PUBLIC_APP_NAME=$NEXT_PUBLIC_APP_NAME \
    NEXT_PUBLIC_DEFAULT_CURRENCY=$NEXT_PUBLIC_DEFAULT_CURRENCY \
    NEXT_PUBLIC_DEFAULT_LOCALE=$NEXT_PUBLIC_DEFAULT_LOCALE \
    NEXT_PUBLIC_SUPPORTED_LOCALES=$NEXT_PUBLIC_SUPPORTED_LOCALES

# Valeurs FACTICES pour passer la validation d'env serveur (src/env.ts) PENDANT le build.
# Aucune connexion n'est faite au build ; les vraies valeurs sont injectées au runtime (.env serveur).
ENV KSM_BASE_URL=http://build.invalid \
    KSM_CLIENT_ID=build \
    KSM_API_KEY=build \
    SESSION_SECRET=build_build_build_build_build_build_32 \
    NEXT_TELEMETRY_DISABLED=1

RUN npm run build

# ---------- runner ----------
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup -g 1001 -S nodejs && adduser -S nextjs -u 1001
# Sortie standalone : server.js + node_modules minimal, static, public.
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
