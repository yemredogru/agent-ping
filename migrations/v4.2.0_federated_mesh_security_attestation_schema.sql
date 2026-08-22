-- Agent-Ping v4.2.0 Database Schema Migration
-- Autonomous Federated Multi-Cloud Telemetry Mesh & Real-Time Security Attestation Engine

CREATE TABLE IF NOT EXISTS federated_mesh_peers (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    node_id VARCHAR(64) NOT NULL,
    cloud_provider VARCHAR(32) NOT NULL DEFAULT 'aws',
    region VARCHAR(32) NOT NULL DEFAULT 'us-east-1',
    vector_clock JSONB NOT NULL DEFAULT '{}'::jsonb,
    sync_status VARCHAR(32) NOT NULL DEFAULT 'SYNCHRONIZED', -- SYNCHRONIZED, PENDING_SYNC, DEGRADED, ISOLATED
    latency_ms NUMERIC(8,2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS security_attestation_audits (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    node_id VARCHAR(64) NOT NULL,
    token_hash VARCHAR(128) NOT NULL,
    attestation_status VARCHAR(32) NOT NULL DEFAULT 'VERIFIED', -- VERIFIED, ROGUE_DETECTED, REVOKED, EXPIRED
    rogue_node_detected BOOLEAN NOT NULL DEFAULT FALSE,
    failover_policy VARCHAR(64) NOT NULL DEFAULT 'FAILOVER_ISOLATE', -- NONE, FAILOVER_ISOLATE, QUARANTINE_NODE, REVOKE_TOKEN
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Covered Composite Indexes for v4.2.0 Multi-Cloud Telemetry Mesh & Security Attestation Engine
CREATE INDEX IF NOT EXISTS idx_fed_mesh_peers_ws_status
    ON federated_mesh_peers(workspace_id, sync_status, cloud_provider);

CREATE INDEX IF NOT EXISTS idx_fed_mesh_peers_node_id
    ON federated_mesh_peers(workspace_id, node_id);

CREATE INDEX IF NOT EXISTS idx_sec_attest_audits_ws_status
    ON security_attestation_audits(workspace_id, attestation_status, rogue_node_detected);
