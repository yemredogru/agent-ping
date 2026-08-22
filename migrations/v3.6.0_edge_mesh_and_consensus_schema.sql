-- Agent-Ping v3.6.0 Database Migration: Multi-Cluster Edge Mesh Federation, Distributed Trace Aggregation & Health Consensus Quorum Schema

CREATE TABLE IF NOT EXISTS edge_mesh_nodes (
    id SERIAL PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL,
    cluster_id VARCHAR(255) NOT NULL,
    node_name VARCHAR(255) NOT NULL,
    region VARCHAR(100) NOT NULL,
    mesh_role VARCHAR(50) DEFAULT 'WORKER_NODE',
    endpoint_url VARCHAR(512),
    status VARCHAR(50) DEFAULT 'ACTIVE',
    latency_ms DOUBLE PRECISION DEFAULT 0.0,
    last_seen_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_edge_mesh_nodes_ws_cluster ON edge_mesh_nodes(workspace_id, cluster_id);
CREATE INDEX IF NOT EXISTS idx_edge_mesh_nodes_status ON edge_mesh_nodes(status);

CREATE TABLE IF NOT EXISTS edge_mesh_syncs (
    id SERIAL PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL,
    sync_id VARCHAR(255) NOT NULL,
    source_cluster_id VARCHAR(255) NOT NULL,
    target_cluster_id VARCHAR(255) NOT NULL,
    sync_type VARCHAR(100) NOT NULL,
    payload_hash VARCHAR(255),
    status VARCHAR(50) DEFAULT 'COMPLETED',
    latency_ms DOUBLE PRECISION DEFAULT 0.0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_edge_mesh_syncs_ws_sync ON edge_mesh_syncs(workspace_id, sync_id);

CREATE TABLE IF NOT EXISTS trace_collector_spans (
    id SERIAL PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL,
    span_id VARCHAR(255) NOT NULL,
    trace_id VARCHAR(255) NOT NULL,
    parent_span_id VARCHAR(255),
    cluster_id VARCHAR(255) NOT NULL,
    node_id VARCHAR(255) NOT NULL,
    operation_name VARCHAR(255) NOT NULL,
    duration_ms DOUBLE PRECISION NOT NULL,
    status_code VARCHAR(50) DEFAULT 'OK',
    attributes_json TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_trace_collector_spans_ws_trace ON trace_collector_spans(workspace_id, trace_id);
CREATE INDEX IF NOT EXISTS idx_trace_collector_spans_span ON trace_collector_spans(span_id);

CREATE TABLE IF NOT EXISTS trace_aggregations (
    id SERIAL PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL,
    trace_id VARCHAR(255) NOT NULL,
    root_cluster_id VARCHAR(255) NOT NULL,
    total_spans INT DEFAULT 1,
    total_duration_ms DOUBLE PRECISION DEFAULT 0.0,
    participating_clusters_json TEXT,
    anomaly_detected BOOLEAN DEFAULT FALSE,
    anomaly_reason VARCHAR(512),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_trace_aggregations_ws_trace ON trace_aggregations(workspace_id, trace_id);

CREATE TABLE IF NOT EXISTS health_consensus_votes (
    id SERIAL PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL,
    vote_id VARCHAR(255) NOT NULL,
    cluster_id VARCHAR(255) NOT NULL,
    target_node_id VARCHAR(255) NOT NULL,
    reporter_node_id VARCHAR(255) NOT NULL,
    vote_status VARCHAR(50) NOT NULL,
    term INT DEFAULT 1,
    signature VARCHAR(512),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_health_consensus_votes_ws_target ON health_consensus_votes(workspace_id, target_node_id);

CREATE TABLE IF NOT EXISTS health_consensus_quorums (
    id SERIAL PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL,
    quorum_id VARCHAR(255) NOT NULL,
    target_node_id VARCHAR(255) NOT NULL,
    total_nodes INT DEFAULT 0,
    healthy_votes INT DEFAULT 0,
    unhealthy_votes INT DEFAULT 0,
    degraded_votes INT DEFAULT 0,
    quorum_percentage DOUBLE PRECISION DEFAULT 0.0,
    decision_state VARCHAR(50) DEFAULT 'QUORUM_REACHED',
    leader_cluster_id VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_health_consensus_quorums_ws_target ON health_consensus_quorums(workspace_id, target_node_id);
