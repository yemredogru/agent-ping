-- Agent-Ping v2.9.0 Autonomous Swarm Self-Governance, Federated Telemetry Mesh & Real-Time Anomaly Synthesis Engine Migration
-- Introduces swarm_governance_proposals, federated_telemetry_peers, and anomaly_synthesis_rules tables with covered composite indexes.

CREATE TABLE IF NOT EXISTS swarm_governance_proposals (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    proposal_name VARCHAR(128) NOT NULL,
    proposal_type VARCHAR(64) NOT NULL DEFAULT 'PARAMETER_TUNING',
    voting_quorum_percentage NUMERIC(5,2) NOT NULL DEFAULT 66.67,
    proposal_status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    votes_for INTEGER NOT NULL DEFAULT 0,
    votes_against INTEGER NOT NULL DEFAULT 0,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_swarm_governance_ws_status
    ON swarm_governance_proposals(workspace_id, proposal_status, proposal_name);

CREATE TABLE IF NOT EXISTS federated_telemetry_peers (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    peer_name VARCHAR(128) NOT NULL,
    region VARCHAR(64) NOT NULL DEFAULT 'us-east',
    endpoint_url VARCHAR(256) NOT NULL,
    mesh_protocol VARCHAR(32) NOT NULL DEFAULT 'GRPC_WEBSOCKET',
    connection_status VARCHAR(32) NOT NULL DEFAULT 'CONNECTED',
    latency_ms NUMERIC(8,3) NOT NULL DEFAULT 0.000,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_federated_peers_ws_status
    ON federated_telemetry_peers(workspace_id, connection_status, peer_name);

CREATE TABLE IF NOT EXISTS anomaly_synthesis_rules (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    rule_name VARCHAR(128) NOT NULL,
    detection_pattern VARCHAR(64) NOT NULL DEFAULT 'LATENCY_BURST',
    severity VARCHAR(32) NOT NULL DEFAULT 'WARNING',
    synthesis_action VARCHAR(64) NOT NULL DEFAULT 'SYNTHESIZE_ALERT',
    active_anomalies_count INTEGER NOT NULL DEFAULT 0,
    rule_status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_anomaly_synthesis_ws_status
    ON anomaly_synthesis_rules(workspace_id, rule_status, rule_name);
