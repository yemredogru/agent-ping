-- Agent-Ping v4.1.0 Database Schema Migration
-- Autonomous Swarm Governance Loop Control & Deadlock Prevention Infrastructure

CREATE TABLE IF NOT EXISTS swarm_governance_loops (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    loop_id VARCHAR(64) NOT NULL,
    agent_chain TEXT[] NOT NULL,
    call_depth INT NOT NULL DEFAULT 1,
    loop_detected BOOLEAN NOT NULL DEFAULT FALSE,
    failover_triggered BOOLEAN NOT NULL DEFAULT FALSE,
    failover_target_agent VARCHAR(64),
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, RESOLVED, TERMINATED, FAILED_OVER
    metrics JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS swarm_deadlock_prevention_audits (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    chain_id VARCHAR(64) NOT NULL,
    participating_agents TEXT[] NOT NULL,
    cycle_detected BOOLEAN NOT NULL DEFAULT FALSE,
    memory_footprint_mb NUMERIC(8,2) NOT NULL DEFAULT 0.00,
    failover_action VARCHAR(64) NOT NULL DEFAULT 'NONE', -- NONE, REROUTE, BREAK_LOOP, HALT_CHAIN
    resolution_status VARCHAR(32) NOT NULL DEFAULT 'HEALTHY', -- HEALTHY, RESOLVED, RECOVERED
    execution_time_ms NUMERIC(8,3) NOT NULL DEFAULT 0.000,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Covered Composite Indexes for v4.1.0 Swarm Governance & Loop Deadlock Engine
CREATE INDEX IF NOT EXISTS idx_swarm_gov_loops_ws_status
    ON swarm_governance_loops(workspace_id, status, loop_detected);

CREATE INDEX IF NOT EXISTS idx_swarm_gov_loops_ws_loop_id
    ON swarm_governance_loops(workspace_id, loop_id);

CREATE INDEX IF NOT EXISTS idx_swarm_deadlock_audits_ws_status
    ON swarm_deadlock_prevention_audits(workspace_id, resolution_status, cycle_detected);
