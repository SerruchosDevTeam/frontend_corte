# ── Etapa 1: Dependencias ──────────────────────────────────────────
FROM node:20-alpine AS deps

RUN corepack enable && corepack prepare pnpm@9.15.9 --activate

WORKDIR /app

# Copiar solo los archivos de dependencias para aprovechar la caché de Docker
COPY package.json pnpm-lock.yaml ./

RUN pnpm install --frozen-lockfile --prod=false

# ── Etapa 2: Build ────────────────────────────────────────────────
FROM node:20-alpine AS builder

RUN corepack enable && corepack prepare pnpm@9.15.9 --activate

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Variables de entorno para el build (NEXT_PUBLIC_* se embeben en tiempo de build)
ARG NEXT_PUBLIC_API_URL=https://api.cerveceria-cuellonegro.cl
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

# Desactivar telemetría de Next.js
ENV NEXT_TELEMETRY_DISABLED=1

RUN pnpm build

# ── Etapa 3: Runtime (imagen mínima) ─────────────────────────────
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Crear usuario no-root por seguridad
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copiar archivos estáticos públicos
COPY --from=builder /app/public ./public

# Crear directorio de caché con permisos correctos
RUN mkdir .next
RUN chown nextjs:nodejs .next

# Copiar el build standalone (incluye el servidor Node.js mínimo)
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
