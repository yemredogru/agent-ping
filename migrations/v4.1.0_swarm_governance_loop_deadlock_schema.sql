-- Agent-Ping v4.1.0 Autonomous Distributed Swarm Governance & Loop Deadlock Prevention Schema

CREATE TABLE IF NOT EXISTS swarm_governance_rules (
    rule_id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    rule_name VARCHAR(128) NOT NULL,
    rule_type VARCHAR(64) NOT NULL, -- recursion_depth, rate_limit, payload_cycle
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    config JSONB NOT NULL DEFAULT '{}'::jsonb,
    action VARCHAR(32) NOT NULL DEFAULT 'circuit_break',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS swarm_loop_deadlocks (
    deadlock_id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    agent_id VARCHAR(64) NOT NULL,
    parent_agent_id VARCHAR(64),
    trace_id VARCHAR(128) NOT NULL,
    reason TEXT NOT NULL,
    recursion_depth INT NOT NULL DEFAULT 1,
    duplicate_count INT NOT NULL DEFAULT 1,
    status VARCHAR(32) NOT NULL DEFAULT 'active', -- active, resolved, ignored
    detected_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP WITH TIME ZONE
);

CREATE TABLE IF NOT EXISTS swarm_governance_events (
    event_id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    agent_id VARCHAR(64) NOT NULL,
    parent_agent_id VARCHAR(64),
    trace_id VARCHAR(128),
    status VARCHAR(32) NOT NULL,
    action VARCHAR(32) NOT NULL,
    recursion_depth INT NOT NULL DEFAULT 1,
    tokens_used_window INT NOT NULL DEFAULT 0,
    cost_usd_window NUMERIC(10, 6) NOT NULL DEFAULT 0.000000,
    deadlock_id VARCHAR(64) REFERENCES swarm_loop_deadlocks(deadlock_id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_swarm_gov_rules_workspace ON swarm_governance_rules(workspace_id);
CREATE INDEX IF NOT EXISTS idx_swarm_deadlocks_status ON swarm_loop_deadlocks(status);
CREATE INDEX IF NOT EXISTS idx_swarm_gov_events_agent ON swarm_governance_events(agent_id, created_at);
