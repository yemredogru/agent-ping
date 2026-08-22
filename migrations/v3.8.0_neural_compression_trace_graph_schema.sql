-- Agent-Ping v3.8.0 Neural Compression, Trace Graph Synthesis & Swarm Mesh Policy Schema

CREATE TABLE IF NOT EXISTS neural_compression_records (
    compression_id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    model_hint VARCHAR(64) NOT NULL DEFAULT 'standard',
    uncompressed_bytes INT NOT NULL,
    compressed_bytes INT NOT NULL,
    compression_ratio_pct NUMERIC(5,2) NOT NULL,
    compressed_data TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_neural_comp_workspace ON neural_compression_records(workspace_id);
CREATE INDEX IF NOT EXISTS idx_neural_comp_created ON neural_compression_records(created_at);

CREATE TABLE IF NOT EXISTS trace_graph_syntheses (
    synthesis_id VARCHAR(64) PRIMARY KEY,
    trace_id VARCHAR(128) NOT NULL,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    node_count INT NOT NULL,
    edge_count INT NOT NULL,
    total_duration_ms INT NOT NULL,
    total_tokens INT NOT NULL,
    bottleneck_node VARCHAR(64),
    bottleneck_score NUMERIC(5,2),
    graph_topology JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_trace_graph_trace ON trace_graph_syntheses(trace_id);
CREATE INDEX IF NOT EXISTS idx_trace_graph_workspace ON trace_graph_syntheses(workspace_id);

CREATE TABLE IF NOT EXISTS swarm_mesh_policies (
    policy_id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(128) NOT NULL,
    scope VARCHAR(64) NOT NULL DEFAULT 'global',
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    status VARCHAR(32) NOT NULL DEFAULT 'active',
    rules JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_swarm_policy_workspace ON swarm_mesh_policies(workspace_id);
