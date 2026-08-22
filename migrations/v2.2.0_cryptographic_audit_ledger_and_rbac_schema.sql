-- Agent-Ping v2.2.0 Database Schema Migration
-- Enterprise Cryptographic Telemetry Audit Ledger, Merkle Tree Verification & Zero-Trust RBAC Control Engine

-- 1. Cryptographic Audit Ledger Table
CREATE TABLE IF NOT EXISTS cryptographic_audit_ledger (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    agent_id VARCHAR(64) NOT NULL,
    sequence_number BIGINT NOT NULL DEFAULT 1,
    payload_hash VARCHAR(128) NOT NULL,
    prev_block_hash VARCHAR(128) NOT NULL DEFAULT '0000000000000000000000000000000000000000000000000000000000000000',
    merkle_root VARCHAR(128) NOT NULL,
    crypto_signature TEXT NOT NULL,
    verification_status VARCHAR(32) NOT NULL DEFAULT 'VERIFIED', -- VERIFIED, TAMPERED, PENDING
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Covered Composite Indexes for Cryptographic Audit Ledger
CREATE INDEX IF NOT EXISTS idx_crypto_audit_ws_seq 
    ON cryptographic_audit_ledger(workspace_id, sequence_number DESC);

CREATE INDEX IF NOT EXISTS idx_crypto_audit_ws_status 
    ON cryptographic_audit_ledger(workspace_id, verification_status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_crypto_audit_agent 
    ON cryptographic_audit_ledger(workspace_id, agent_id);

-- 2. Zero-Trust RBAC Roles Table
CREATE TABLE IF NOT EXISTS zero_trust_rbac_roles (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    role_name VARCHAR(128) NOT NULL,
    permissions JSONB NOT NULL DEFAULT '[]',
    description VARCHAR(256),
    is_system_role BOOLEAN NOT NULL DEFAULT false,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Covered Composite Indexes for Zero-Trust RBAC Roles
CREATE INDEX IF NOT EXISTS idx_rbac_roles_ws_name 
    ON zero_trust_rbac_roles(workspace_id, role_name);

-- 3. Key-Scoped Telemetry Ingestion Tokens Table
CREATE TABLE IF NOT EXISTS key_scoped_ingestion_tokens (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    key_id VARCHAR(64) NOT NULL,
    role_id VARCHAR(64) NOT NULL DEFAULT 'telemetry-ingestor',
    allowed_agents JSONB NOT NULL DEFAULT '["*"]',
    allowed_event_types JSONB NOT NULL DEFAULT '["*"]',
    rate_limit_per_min INTEGER NOT NULL DEFAULT 6000,
    is_active BOOLEAN NOT NULL DEFAULT true,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Covered Composite Indexes for Key-Scoped Ingestion Tokens
CREATE INDEX IF NOT EXISTS idx_key_scoped_tokens_ws_key 
    ON key_scoped_ingestion_tokens(workspace_id, key_id, is_active);
