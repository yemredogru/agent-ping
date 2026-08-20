# Agent-Ping SRE & Infrastructure Guide

This document outlines the DevOps architecture, containerization setup, CI/CD pipeline, backup routines, live watchdog monitoring, and zero-downtime database deployment strategy for **Agent-Ping**.

---

## 🚀 Architectural Overview & Principles

1. **Single-Command Deployment**: Clean setup for local, dev, and production using Docker & Docker Compose (`docker-compose up -d --build`).
2. **Multi-Stage Containerization**: Minimal image size based on `node:20-alpine`, separate build/runner stages, non-root user execution (`USER node`), and container-native health checks.
3. **Zero-Downtime Migration Routine**: Transaction-backed, idempotent schema migrations (`scripts/migrate.js`) with index creation and fallback handling.
4. **Automated Backup & Retention**: Daily PostgreSQL backups (`scripts/backup-db.js` / `scripts/backup-db.sh`) with 7-day automated retention cleanup.
5. **Live Telemetry & SLA Watchdog**: Real-time HTTP ping monitoring (`scripts/watchdog.js`) measuring uptime against the **99.9% SLA threshold** with alerting.

---

## 🛠️ Deployment Quickstart

### Single-Command Local & Cloud Launch

```bash
docker-compose up -d --build
```

To stop containers:
```bash
docker-compose down
```

To view live application logs:
```bash
docker logs -f agent-ping-app
```

---

## 📦 Container Specifications

### Multi-Stage `Dockerfile`
- **Builder Stage**: Installs exact dependencies using `npm ci` and prepares distribution files.
- **Runner Stage**: Operates on `node:20-alpine`, runs unprivileged as `node`, includes `wget` for health checks.
- **Healthcheck**:
  ```dockerfile
  HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget --quiet --tries=1 --spider http://localhost:3000/api/status || exit 1
  ```

### Services (`docker-compose.yml`)
- **`db`**: `postgres:16-alpine` container with `pgdata` volume mount, health check (`pg_isready`), and resource limits (512MB max memory, 0.5 CPU).
- **`app`**: Agent-Ping Node.js server with auto-restart (`unless-stopped`), log rotation (10MB max size, 3 files), and dependency on `db: service_healthy`.

---

## 🗄️ Database Migrations

Run safe zero-downtime migrations:

```bash
npm run migrate
```

Migrations check applied states against `schema_migrations` table before executing safe DDL queries (`CREATE TABLE IF NOT EXISTS`, `ALTER TABLE ADD COLUMN IF NOT EXISTS`).

---

## 💾 Automated PostgreSQL Backups

Run database backup:

```bash
npm run backup
```

Features:
- Dumps SQL contents to `./backups/agent_ping_backup_YYYY-MM-DDTHH-mm-ss-sssZ.sql`.
- Provides fallback mock metadata recording when `pg_dump` binary is absent in local dev environments.
- Automatically removes backups older than 7 days.

---

## 🩺 Live Watchdog & SLA Monitoring

Run SRE live watchdog diagnostic:

```bash
npm run watchdog
```

Monitors:
- Application HTTP endpoint (`/api/status`).
- Response latency (ms).
- Sliding uptime percentage (triggers critical alert if uptime < 99.9%).

---

## 🔄 Continuous Integration (CI) Pipeline

GitHub Actions workflow located at `.github/workflows/ci.yml`:
1. **Lint & Test**: Spins up PostgreSQL service container, installs dependencies, executes `npm test`, validates zero-downtime migration scripts (`npm run migrate`).
2. **Multi-Stage Docker Build**: Validates `Dockerfile` multi-stage build (`target: runner`) and layer cache.

---

## 📋 Release Notes for Software Architect & Content Manager

- **Infrastructure Version**: `1.0.0-sre`
- **Docker Compose Status**: Validated (`agent-ping-db` + `agent-ping-app`)
- **Uptime SLA Commitment**: 99.9%
- **Security Hardening**: Non-root container process, Docker resource constraints, sanitized log rotation.
