# ==========================================
# Stage 1: Build & Dependencies (Builder)
# ==========================================
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package management files for layer caching
COPY package*.json ./

# Install dependencies (ci for exact lockfile reproducible builds)
RUN npm ci

# Copy application source code
COPY src/ ./src/
COPY public/ ./public/

# ==========================================
# Stage 2: Production Runtime (Runner)
# ==========================================
FROM node:20-alpine AS runner

WORKDIR /app

# Set production environment variables
ENV NODE_ENV=production \
    PORT=3000 \
    MOCK_MODE=false

# Install security updates and wget for healthchecks
RUN apk add --no-cache wget

# Create app directory with proper permissions
RUN chown -R node:node /app

# Copy dependencies and application from builder stage
COPY --chown=node:node --from=builder /app/package*.json ./
COPY --chown=node:node --from=builder /app/node_modules ./node_modules
COPY --chown=node:node --from=builder /app/src ./src
COPY --chown=node:node --from=builder /app/public ./public

# Run container as unprivileged non-root user
USER node

# Expose port
EXPOSE 3000

# Container Healthcheck (pings local HTTP API every 30s)
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:3000/api/status || exit 1

# Start monitoring server
CMD ["node", "src/server.js"]
