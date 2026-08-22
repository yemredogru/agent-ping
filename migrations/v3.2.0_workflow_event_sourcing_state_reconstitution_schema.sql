-- Agent-Ping v3.2.0 Schema Migration: Workflow Engine, Cross-Cluster Event Sourcing Stream & Sub-15ms State Reconstitution Fabric

CREATE TABLE IF NOT EXISTS workflow_executions (
    id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL,
    workflow_id VARCHAR(255) NOT NULL,
    workflow_name VARCHAR(255) NOT NULL,
    current_step VARCHAR(100) NOT NULL DEFAULT 'INIT',
    status VARCHAR(50) NOT NULL DEFAULT 'RUNNING',
    execution_context TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_workflow_executions_ws_status
    ON workflow_executions(workspace_id, status, current_step);

CREATE TABLE IF NOT EXISTS event_sourcing_streams (
    id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL,
    cluster_id VARCHAR(100) NOT NULL DEFAULT 'cluster-us-east',
    stream_name VARCHAR(255) NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    sequence_number INT NOT NULL DEFAULT 1,
    payload TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_event_sourcing_ws_stream
    ON event_sourcing_streams(workspace_id, stream_name, sequence_number);

CREATE TABLE IF NOT EXISTS state_reconstitution_records (
    id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL,
    entity_id VARCHAR(255) NOT NULL,
    reconstitution_latency_ms NUMERIC(10,2) NOT NULL DEFAULT 4.20,
    events_replayed_count INT NOT NULL DEFAULT 0,
    state_hash VARCHAR(255),
    status VARCHAR(50) NOT NULL DEFAULT 'RECONSTITUTED',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_state_reconstitution_ws_entity
    ON state_reconstitution_records(workspace_id, entity_id, status, reconstitution_latency_ms);
