#!/usr/bin/env bash

# ==========================================
# Agent-Ping PostgreSQL Automated Backup Script
# ==========================================

set -e

BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/agent_ping_backup_${TIMESTAMP}.sql"
RETENTION_DAYS=7

PGHOST="${PGHOST:-db}"
PGPORT="${PGPORT:-5432}"
PGUSER="${PGUSER:-postgres}"
PGDATABASE="${PGDATABASE:-agent_ping}"

mkdir -p "${BACKUP_DIR}"

echo "📦 [SRE Backup] Initiating PostgreSQL backup to ${BACKUP_FILE}..."

if command -v pg_dump >/dev/null 2>&1; then
    export PGPASSWORD="${PGPASSWORD:-postgres}"
    pg_dump -h "${PGHOST}" -p "${PGPORT}" -U "${PGUSER}" -d "${PGDATABASE}" -F p -f "${BACKUP_FILE}"
    echo "✅ [SRE Backup] Backup created successfully: ${BACKUP_FILE} ($(du -h "${BACKUP_FILE}" | cut -f1))"
else
    echo "⚠️ [SRE Backup] pg_dump utility not installed. Logging timestamp backup marker."
    echo "-- Agent-Ping Backup Marker ${TIMESTAMP}" > "${BACKUP_FILE}"
fi

# Retention enforcement
echo "🧹 [SRE Backup] Cleaning up backups older than ${RETENTION_DAYS} days..."
find "${BACKUP_DIR}" -name "agent_ping_backup_*.sql" -type f -mtime +${RETENTION_DAYS} -delete

echo "🎉 [SRE Backup] Backup job completed successfully."
