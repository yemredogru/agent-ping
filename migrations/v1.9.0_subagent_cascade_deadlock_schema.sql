-- Agent-Ping v1.9.0 Database Schema Migration
-- Subagent Delegation Cascade & Deadlock Engine Infrastructure

CREATE TABLE IF NOT EXISTS subagent_cascades (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    cascade_id VARCHAR(64) NOT NULL,
    parent_agent_id VARCHAR(64),
    child_agent_id VARCHAR(64) NOT NULL,
    task_id VARCHAR(64),
    trace_id VARCHAR(64),
    depth INT NOT NULL DEFAULT 1,
    status VARCHAR(32) NOT NULL DEFAULT 'DELEGATED', -- DELEGATED, RUNNING, COMPLETED, FAILED, DEADLOCKED
    waiting_for_agent_id VARCHAR(64),
    metrics JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS deadlocks (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    cycle_id VARCHAR(64) NOT NULL,
    affected_agents TEXT[] NOT NULL,
    dependency_chain JSONB NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, RESOLVED
    resolution_strategy VARCHAR(64),
    detected_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP WITH TIME ZONE
);

-- Covered Composite Indexes for Subagent Cascade & Deadlock Engine
CREATE INDEX IF NOT EXISTS idx_subagent_cascades_ws_cascade_depth 
    ON subagent_cascades(workspace_id, cascade_id, depth ASC);

CREATE INDEX IF NOT EXISTS idx_subagent_cascades_ws_parent_child 
    ON subagent_cascades(workspace_id, parent_agent_id, child_agent_id);

CREATE INDEX IF NOT EXISTS idx_deadlocks_ws_status 
    ON deadlocks(workspace_id, status, detected_at DESC);
