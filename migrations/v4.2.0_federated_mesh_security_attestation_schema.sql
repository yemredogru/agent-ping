-- Agent-Ping v4.2.0 Autonomous Federated Multi-Cloud Telemetry Mesh, Cross-Region Event Sourcing & Security Attestation Schema

CREATE TABLE IF NOT EXISTS federated_mesh_nodes (
    node_id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    cloud_provider VARCHAR(32) NOT NULL, -- aws, gcp, azure, onprem, edge
    region VARCHAR(64) NOT NULL,
    endpoint_url VARCHAR(255) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'active', -- active, degraded, offline
    latency_ms INT NOT NULL DEFAULT 0,
    vector_clock JSONB NOT NULL DEFAULT '{}'::jsonb,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    last_heartbeat TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cross_region_telemetry_events (
    event_id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    origin_node_id VARCHAR(64) REFERENCES federated_mesh_nodes(node_id) ON DELETE CASCADE,
    event_type VARCHAR(64) NOT NULL,
    payload_hash VARCHAR(128) NOT NULL,
    vector_clock JSONB NOT NULL DEFAULT '{}'::jsonb,
    quorum_verified BOOLEAN NOT NULL DEFAULT TRUE,
    synced_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS security_attestations (
    attestation_id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    agent_id VARCHAR(64) NOT NULL,
    token VARCHAR(512) NOT NULL,
    attestation_type VARCHAR(64) NOT NULL, -- jwt, mtls, sha256_proof
    is_valid BOOLEAN NOT NULL DEFAULT TRUE,
    rogue_flag BOOLEAN NOT NULL DEFAULT FALSE,
    verified_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_fed_mesh_nodes_provider ON federated_mesh_nodes(cloud_provider, region);
CREATE INDEX IF NOT EXISTS idx_cross_region_events_workspace ON cross_region_telemetry_events(workspace_id);
CREATE INDEX IF NOT EXISTS idx_security_attestations_agent ON security_attestations(agent_id, verified_at);
