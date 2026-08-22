-- Agent-Ping v2.2.0 Enterprise Cryptographic Audit Ledger & Zero-Trust RBAC Schema Migration
-- Migration Script: v2.2.0_enterprise_audit_ledger_rbac_schema.sql

BEGIN;

-- 1. RBAC Key & Role Management Table
CREATE TABLE IF NOT EXISTS rbac_api_keys (
    key_id VARCHAR(64) PRIMARY KEY,
    key_hash VARCHAR(128) NOT NULL,
    workspace_id VARCHAR(64) NOT NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'telemetry_writer',
    rate_limit_rpm INT DEFAULT 1200,
    status VARCHAR(32) DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_rbac_keys_workspace ON rbac_api_keys(workspace_id, status);

-- 2. Cryptographic Telemetry Audit Ledger Table
CREATE TABLE IF NOT EXISTS telemetry_audit_ledger (
    ledger_id VARCHAR(64) PRIMARY KEY,
    sequence_number BIGINT NOT NULL,
    workspace_id VARCHAR(64) NOT NULL,
    batch_size INT NOT NULL DEFAULT 1,
    payload_hash VARCHAR(64) NOT NULL,
    prev_merkle_root VARCHAR(64) NOT NULL,
    merkle_root VARCHAR(64) NOT NULL,
    signature VARCHAR(256) NOT NULL,
    verified BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_ledger_workspace_seq ON telemetry_audit_ledger(workspace_id, sequence_number DESC);

COMMIT;
