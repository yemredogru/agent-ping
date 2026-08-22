-- Agent-Ping v3.8.0 Database Schema Migration
-- Autonomous Multi-Agent Neural Telemetry Compression Engine, Real-Time Distributed Trace Graph Synthesis & Self-Governing Swarm Mesh Policy Engine

CREATE TABLE IF NOT EXISTS neural_compression_records (
    id SERIAL PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL,
    compression_id VARCHAR(255) NOT NULL UNIQUE,
    source_agent_id VARCHAR(255) NOT NULL,
    original_size_bytes INT NOT NULL DEFAULT 0,
    compressed_size_bytes INT NOT NULL DEFAULT 0,
    compression_ratio NUMERIC(5,2) DEFAULT 1.0,
    entropy_lossiness NUMERIC(5,4) DEFAULT 0.0,
    compressed_vector_payload TEXT NOT NULL DEFAULT '',
    status VARCHAR(64) NOT NULL DEFAULT 'COMPRESSED',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_neural_comp_ws ON neural_compression_records(workspace_id);
CREATE INDEX IF NOT EXISTS idx_neural_comp_created ON neural_compression_records(created_at);

CREATE TABLE IF NOT EXISTS distributed_trace_graph_syntheses (
    id SERIAL PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL,
    synthesis_id VARCHAR(255) NOT NULL UNIQUE,
    root_trace_id VARCHAR(255) NOT NULL,
    span_count INT NOT NULL DEFAULT 1,
    graph_depth INT NOT NULL DEFAULT 1,
    cross_agent_nodes JSONB NOT NULL DEFAULT '[]'::jsonb,
    synthesis_latency_ms NUMERIC(10,2) DEFAULT 0.0,
    status VARCHAR(64) NOT NULL DEFAULT 'SYNTHESIZED',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_trace_graph_ws ON distributed_trace_graph_syntheses(workspace_id);
CREATE INDEX IF NOT EXISTS idx_trace_graph_root ON distributed_trace_graph_syntheses(root_trace_id);
CREATE INDEX IF NOT EXISTS idx_trace_graph_created ON distributed_trace_graph_syntheses(created_at);

CREATE TABLE IF NOT EXISTS swarm_mesh_policies (
    id SERIAL PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL,
    policy_id VARCHAR(255) NOT NULL UNIQUE,
    policy_name VARCHAR(255) NOT NULL,
    rule_type VARCHAR(128) NOT NULL DEFAULT 'RATE_LIMIT',
    target_agent_selector VARCHAR(255) NOT NULL DEFAULT '*',
    action VARCHAR(128) NOT NULL DEFAULT 'ALLOW',
    enforcement_status VARCHAR(64) NOT NULL DEFAULT 'ENFORCED',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_swarm_policy_ws ON swarm_mesh_policies(workspace_id);
CREATE INDEX IF NOT EXISTS idx_swarm_policy_id ON swarm_mesh_policies(policy_id);
CREATE INDEX IF NOT EXISTS idx_swarm_policy_rule ON swarm_mesh_policies(rule_type);
