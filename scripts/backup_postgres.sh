#!/bin/bash
# Automated PostgreSQL Backup Script for Agent-Ping v4.2.0 (Supports Primary & Sharded PostgreSQL Databases)
# Usage: ./scripts/backup_postgres.sh [backup_dir]

set -euo pipefail

BACKUP_DIR="${1:-./backups}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
RETENTION_DAYS=7

# DB Connection Variables (Defaults to Docker Compose values if unset)
DB_HOST="${POSTGRES_HOST:-localhost}"
DB_PORT="${POSTGRES_PORT:-5432}"
DB_NAME="${POSTGRES_DB:-agent_ping}"
DB_USER="${POSTGRES_USER:-ping_user}"
PGPASSWORD="${POSTGRES_PASSWORD:-ping_password}"

SHARD_2_HOST="${POSTGRES_SHARD_2_HOST:-localhost}"
SHARD_2_PORT="${POSTGRES_SHARD_2_PORT:-5433}"
SHARD_2_DB="${POSTGRES_SHARD_2_DB:-agent_ping_shard_2}"

mkdir -p "${BACKUP_DIR}"

echo "[$(date +'%T')] Starting PostgreSQL backup for primary database: ${DB_NAME}..."
PRIMARY_BACKUP_FILE="${BACKUP_DIR}/agent_ping_primary_${TIMESTAMP}.sql.gz"
PGPASSWORD="${PGPASSWORD}" pg_dump -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" -d "${DB_NAME}" -F c -b -v -f "${PRIMARY_BACKUP_FILE}" || echo "[$(date +'%T')] Primary DB backup skipped (no connection)."

if [ -f "${PRIMARY_BACKUP_FILE}" ]; then
    echo "[$(date +'%T')] Primary DB backup completed: ${PRIMARY_BACKUP_FILE} ($(du -h "${PRIMARY_BACKUP_FILE}" | cut -f1))"
fi

echo "[$(date +'%T')] Starting PostgreSQL backup for shard database: ${SHARD_2_DB}..."
SHARD_BACKUP_FILE="${BACKUP_DIR}/agent_ping_${SHARD_2_DB}_${TIMESTAMP}.sql.gz"
PGPASSWORD="${PGPASSWORD}" pg_dump -h "${SHARD_2_HOST}" -p "${SHARD_2_PORT}" -U "${DB_USER}" -d "${SHARD_2_DB}" -F c -b -v -f "${SHARD_BACKUP_FILE}" 2>/dev/null || echo "[$(date +'%T')] Shard DB backup skipped (no connection)."

if [ -f "${SHARD_BACKUP_FILE}" ]; then
    echo "[$(date +'%T')] Shard DB backup completed: ${SHARD_BACKUP_FILE} ($(du -h "${SHARD_BACKUP_FILE}" | cut -f1))"
fi

# Purge backups older than RETENTION_DAYS
echo "[$(date +'%T')] Pruning backups older than ${RETENTION_DAYS} days..."
find "${BACKUP_DIR}" -type f -name "agent_ping_*.sql.gz" -mtime +"${RETENTION_DAYS}" -delete

echo "[$(date +'%T')] PostgreSQL backup & retention routine completed."
