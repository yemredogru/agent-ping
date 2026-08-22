# Multi-stage Dockerfile for Agent-Ping v4.0.0 Autonomous Gateway & Protocol Router Engine
# Stage 1: Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy dependency definitions
COPY package*.json pnpm-lock.yaml* ./

# Install dependencies
RUN npm ci --ignore-scripts || pnpm install --frozen-lockfile || npm install

# Copy source code and build
COPY . .
RUN npm run build --if-present
RUN npm prune --production --ignore-scripts || true

# Stage 2: Runtime environment
FROM node:20-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV WS_PORT=8080
ENV DB_DRIVER=postgres

# Security: Create non-root system user, group, and persistent data & certs directory
RUN addgroup -S -g 1001 nodejs && \
    adduser -S -u 1001 -G nodejs agentping && \
    mkdir -p /app/data /etc/agent-ping/certs && \
    chown -R agentping:nodejs /app/data /etc/agent-ping/certs

# Copy artifacts from builder stage
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist 2>/dev/null || true
COPY --from=builder /app/src ./src 2>/dev/null || true
COPY --from=builder /app/migrations ./migrations 2>/dev/null || true

# Change ownership to non-root user
USER agentping

EXPOSE 3000 8080

HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/v4.2/health || wget --no-verbose --tries=1 --spider http://localhost:3000/v4.1/health || wget --no-verbose --tries=1 --spider http://localhost:3000/v4.0/health || wget --no-verbose --tries=1 --spider http://localhost:3000/v3.9/health || wget --no-verbose --tries=1 --spider http://localhost:3000/v3.8/health || wget --no-verbose --tries=1 --spider http://localhost:3000/v3.7/health || wget --no-verbose --tries=1 --spider http://localhost:3000/v3.6/health || wget --no-verbose --tries=1 --spider http://localhost:3000/v3.5/health || wget --no-verbose --tries=1 --spider http://localhost:3000/v3.4/health || wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1

CMD ["node", "src/server.js"]
