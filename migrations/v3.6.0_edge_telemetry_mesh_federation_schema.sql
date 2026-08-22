-- v3.6.0 Autonomous Edge Telemetry Mesh Federation, Real-Time Distributed Trace Aggregation & Multi-Agent Health Consensus Fabric Schema

-- 1. Edge Mesh Nodes Table
CREATE TABLE IF NOT EXISTS edge_mesh_nodes (
    node_id VARCHAR(255) PRIMARY KEY,
    cluster_id VARCHAR(255) NOT NULL DEFAULT 'default-cluster',
    region VARCHAR(100) NOT NULL DEFAULT 'us-east-1',
    ip_address VARCHAR(100) NOT NULL DEFAULT '127.0.0.1',
    capabilities TEXT NOT NULL DEFAULT '[]',
    status VARCHAR(50) NOT NULL DEFAULT 'healthy',
    workspace_id VARCHAR(255) NOT NULL DEFAULT 'default',
    metadata TEXT NOT NULL DEFAULT '{}',
    registered_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_heartbeat_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Edge Mesh Syncs Table
CREATE TABLE IF NOT EXISTS edge_mesh_syncs (
    sync_id SERIAL PRIMARY KEY,
    cluster_id VARCHAR(255) NOT NULL DEFAULT 'default-cluster',
    workspace_id VARCHAR(255) NOT NULL DEFAULT 'default',
    active_agents INTEGER NOT NULL DEFAULT 0,
    total_pings BIGINT NOT NULL DEFAULT 0,
    latency_ms DOUBLE PRECISION NOT NULL DEFAULT 10.0,
    sync_token VARCHAR(255) NOT NULL,
    synced_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Distributed Trace Spans Table
CREATE TABLE IF NOT EXISTS distributed_trace_spans (
    span_id VARCHAR(255) PRIMARY KEY,
    trace_id VARCHAR(255) NOT NULL,
    parent_span_id VARCHAR(255),
    cluster_id VARCHAR(255) NOT NULL DEFAULT 'default-cluster',
    agent_id VARCHAR(255) NOT NULL DEFAULT 'unknown-agent',
    service_name VARCHAR(255) NOT NULL DEFAULT 'agent-service',
    operation VARCHAR(255) NOT NULL DEFAULT 'execution_step',
    duration_ms DOUBLE PRECISION NOT NULL DEFAULT 15.0,
    status VARCHAR(50) NOT NULL DEFAULT 'ok',
    workspace_id VARCHAR(255) NOT NULL DEFAULT 'default',
    metadata TEXT NOT NULL DEFAULT '{}',
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Health Consensus Votes Table
CREATE TABLE IF NOT EXISTS health_consensus_votes (
    vote_id VARCHAR(255) PRIMARY KEY,
    target_agent_id VARCHAR(255) NOT NULL,
    voter_agent_id VARCHAR(255) NOT NULL,
    vote VARCHAR(50) NOT NULL DEFAULT 'healthy',
    latency_ms DOUBLE PRECISION NOT NULL DEFAULT 20.0,
    error_rate DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    workspace_id VARCHAR(255) NOT NULL DEFAULT 'default',
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_edge_mesh_nodes_workspace ON edge_mesh_nodes(workspace_id);
CREATE INDEX IF NOT EXISTS idx_edge_mesh_nodes_cluster ON edge_mesh_nodes(cluster_id);
CREATE INDEX IF NOT EXISTS idx_edge_mesh_syncs_cluster ON edge_mesh_syncs(cluster_id);
CREATE INDEX IF NOT EXISTS idx_dist_spans_trace ON distributed_trace_spans(trace_id);
CREATE INDEX IF NOT EXISTS idx_dist_spans_workspace ON distributed_trace_spans(workspace_id);
CREATE INDEX IF NOT EXISTS idx_health_votes_target ON health_consensus_votes(target_agent_id);
CREATE INDEX IF NOT EXISTS idx_health_votes_workspace ON health_consensus_votes(workspace_id);
