-- v3.2.0 Autonomous Distributed Agent Workflow Engine, Cross-Cluster Event Sourcing & Real-Time State Reconstitution Fabric Schema

-- 1. Workflow Engine DAG Executions Table
CREATE TABLE IF NOT EXISTS workflows (
    workflow_id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL DEFAULT 'default',
    workflow_name VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    total_steps INTEGER NOT NULL DEFAULT 0,
    completed_steps INTEGER NOT NULL DEFAULT 0,
    failed_steps INTEGER NOT NULL DEFAULT 0,
    steps TEXT NOT NULL DEFAULT '[]',
    metadata TEXT NOT NULL DEFAULT '{}',
    cancellation_reason VARCHAR(255),
    executed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Cross-Cluster Event Sourcing Commit Log Table
CREATE TABLE IF NOT EXISTS event_commit_log (
    offset SERIAL PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL DEFAULT 'default',
    agent_id VARCHAR(255) NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    payload TEXT NOT NULL DEFAULT '{}',
    cluster_id VARCHAR(255) NOT NULL DEFAULT 'cluster-primary',
    prev_hash VARCHAR(64) NOT NULL,
    hash VARCHAR(64) NOT NULL,
    timestamp BIGINT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Point-in-Time Agent State Snapshots Table
CREATE TABLE IF NOT EXISTS state_snapshots (
    snapshot_id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL DEFAULT 'default',
    agent_id VARCHAR(255) NOT NULL,
    state_data TEXT NOT NULL DEFAULT '{}',
    version VARCHAR(50) NOT NULL DEFAULT '3.2.0',
    checksum VARCHAR(64) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    timestamp BIGINT NOT NULL
);

-- 4. State Reconstitution Audit & Health Logs Table
CREATE TABLE IF NOT EXISTS rehydration_logs (
    rehydration_id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL DEFAULT 'default',
    agent_id VARCHAR(255) NOT NULL,
    base_snapshot_id VARCHAR(255),
    rehydration_latency_ms INTEGER NOT NULL DEFAULT 0,
    state_keys_count INTEGER NOT NULL DEFAULT 0,
    rehydrated_state TEXT NOT NULL DEFAULT '{}',
    status VARCHAR(50) NOT NULL DEFAULT 'REHYDRATION_SUCCESSFUL',
    timestamp BIGINT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for high-throughput cross-cluster querying
CREATE INDEX IF NOT EXISTS idx_workflows_workspace ON workflows(workspace_id);
CREATE INDEX IF NOT EXISTS idx_workflows_status ON workflows(status);
CREATE INDEX IF NOT EXISTS idx_event_commit_log_workspace ON event_commit_log(workspace_id);
CREATE INDEX IF NOT EXISTS idx_event_commit_log_agent ON event_commit_log(agent_id);
CREATE INDEX IF NOT EXISTS idx_state_snapshots_workspace_agent ON state_snapshots(workspace_id, agent_id);
CREATE INDEX IF NOT EXISTS idx_rehydration_logs_workspace_agent ON rehydration_logs(workspace_id, agent_id);
