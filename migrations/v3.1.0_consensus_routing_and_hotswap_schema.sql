-- Agent-Ping v3.1.0 Schema Migration: Multi-Agent Consensus Mesh, Dynamic Provider Routing Matrix & Sub-Second Hot-Swapping Engine

CREATE TABLE IF NOT EXISTS consensus_mesh_syncs (
    id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL,
    node_id VARCHAR(255) NOT NULL,
    mesh_state VARCHAR(50) NOT NULL DEFAULT 'SYNCED',
    state_version INT NOT NULL DEFAULT 1,
    synced_keys_count INT NOT NULL DEFAULT 0,
    consensus_threshold NUMERIC(5,4) NOT NULL DEFAULT 0.6667,
    state_hash VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_consensus_mesh_ws_state
    ON consensus_mesh_syncs(workspace_id, mesh_state, state_version);

CREATE TABLE IF NOT EXISTS routing_matrix_rules (
    id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL,
    rule_name VARCHAR(255) NOT NULL,
    target_provider VARCHAR(100) NOT NULL,
    priority INT NOT NULL DEFAULT 1,
    cost_efficiency_score NUMERIC(5,4) NOT NULL DEFAULT 0.9500,
    predicted_latency_ms INT NOT NULL DEFAULT 45,
    fallback_chain TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_routing_matrix_ws_provider
    ON routing_matrix_rules(workspace_id, target_provider, priority);

CREATE TABLE IF NOT EXISTS agent_hotswap_records (
    id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL,
    active_agent_id VARCHAR(255) NOT NULL,
    standby_agent_id VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'COMPLETED',
    swap_reason VARCHAR(255) NOT NULL DEFAULT 'PREDICTIVE_LATENCY_SPIKE',
    swap_latency_ms NUMERIC(10,2) NOT NULL DEFAULT 18.50,
    dropped_connections INT NOT NULL DEFAULT 0,
    state_integrity_hash VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_agent_hotswap_ws_status
    ON agent_hotswap_records(workspace_id, status, swap_latency_ms);
