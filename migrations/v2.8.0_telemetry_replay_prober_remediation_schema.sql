-- v2.8.0 Telemetry Replay, Synthetic Probing & Anomaly Remediation Engine Schema

CREATE TABLE IF NOT EXISTS replay_sessions (
    session_id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL DEFAULT 'default',
    session_name VARCHAR(255) NOT NULL,
    events_count INTEGER NOT NULL DEFAULT 0,
    recorded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    payload TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS synthetic_probes (
    probe_id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL DEFAULT 'default',
    target_url VARCHAR(1024) NOT NULL,
    agent_name VARCHAR(255) NOT NULL,
    interval_ms INTEGER NOT NULL DEFAULT 60000,
    expected_status INTEGER NOT NULL DEFAULT 200,
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    last_run_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS remediation_policies (
    policy_id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL DEFAULT 'default',
    condition_type VARCHAR(100) NOT NULL,
    threshold DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    action VARCHAR(100) NOT NULL,
    cooldown_ms INTEGER NOT NULL DEFAULT 30000,
    last_triggered_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS remediation_history (
    action_id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL DEFAULT 'default',
    policy_id VARCHAR(255) NOT NULL,
    action_type VARCHAR(100) NOT NULL,
    details TEXT NOT NULL DEFAULT '{}',
    executed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_replay_sessions_workspace ON replay_sessions(workspace_id);
CREATE INDEX IF NOT EXISTS idx_synthetic_probes_workspace ON synthetic_probes(workspace_id);
CREATE INDEX IF NOT EXISTS idx_remediation_policies_workspace ON remediation_policies(workspace_id);
CREATE INDEX IF NOT EXISTS idx_remediation_history_workspace ON remediation_history(workspace_id);
