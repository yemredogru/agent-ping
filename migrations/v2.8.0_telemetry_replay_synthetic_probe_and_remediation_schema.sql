-- Agent-Ping v2.8.0 Autonomous Telemetry Stream Replay, Synthetic Agent Probing & Chaos Remediation Engine Migration
-- Introduces telemetry_replays, synthetic_agent_probes, and anomaly_remediation_policies tables with covered composite indexes.

CREATE TABLE IF NOT EXISTS telemetry_replays (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    replay_name VARCHAR(128) NOT NULL,
    session_id VARCHAR(128) NOT NULL,
    replay_speed_multiplier NUMERIC(4,2) NOT NULL DEFAULT 1.00,
    status VARCHAR(32) NOT NULL DEFAULT 'COMPLETED',
    events_replayed INTEGER NOT NULL DEFAULT 0,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_telemetry_replays_ws_status
    ON telemetry_replays(workspace_id, status, replay_name);

CREATE TABLE IF NOT EXISTS synthetic_agent_probes (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    probe_name VARCHAR(128) NOT NULL,
    probe_type VARCHAR(64) NOT NULL DEFAULT 'HTTP_PING',
    endpoint_url VARCHAR(256) NOT NULL,
    interval_seconds INTEGER NOT NULL DEFAULT 60,
    probe_status VARCHAR(32) NOT NULL DEFAULT 'HEALTHY',
    last_latency_ms NUMERIC(8,3) NOT NULL DEFAULT 0.000,
    consecutive_failures INTEGER NOT NULL DEFAULT 0,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_synthetic_probes_ws_status
    ON synthetic_agent_probes(workspace_id, probe_status, probe_name);

CREATE TABLE IF NOT EXISTS anomaly_remediation_policies (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    policy_name VARCHAR(128) NOT NULL,
    anomaly_type VARCHAR(64) NOT NULL,
    remediation_action VARCHAR(64) NOT NULL,
    threshold_breach_count INTEGER NOT NULL DEFAULT 1,
    policy_status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_anomaly_remediation_ws_status
    ON anomaly_remediation_policies(workspace_id, policy_status, policy_name);
