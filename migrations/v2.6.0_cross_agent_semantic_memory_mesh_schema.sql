-- Agent-Ping v2.6.0 Cross-Agent Semantic Memory Mesh Schema

CREATE TABLE IF NOT EXISTS semantic_memory_nodes (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    agent_id VARCHAR(64) NOT NULL,
    memory_key VARCHAR(128) NOT NULL,
    embedding_vector TEXT,
    semantic_tag VARCHAR(64) NOT NULL DEFAULT 'general',
    similarity_score NUMERIC(5,4) NOT NULL DEFAULT 1.0000,
    cluster_id VARCHAR(64) DEFAULT 'cluster_default',
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_semantic_memory_nodes_ws_agent
    ON semantic_memory_nodes(workspace_id, agent_id, semantic_tag);

CREATE TABLE IF NOT EXISTS semantic_vector_pools (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    pool_name VARCHAR(64) NOT NULL,
    index_type VARCHAR(32) NOT NULL DEFAULT 'HNSW',
    vector_dimension INTEGER NOT NULL DEFAULT 1536,
    node_count INTEGER NOT NULL DEFAULT 0,
    capacity_limit INTEGER NOT NULL DEFAULT 100000,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_semantic_vector_pools_ws_status
    ON semantic_vector_pools(workspace_id, index_type, status);

CREATE TABLE IF NOT EXISTS semantic_mesh_routes (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    source_agent_id VARCHAR(64) NOT NULL,
    target_agent_id VARCHAR(64) NOT NULL,
    similarity_threshold NUMERIC(5,4) NOT NULL DEFAULT 0.7500,
    routing_status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    query_latency_ms NUMERIC(8,3) NOT NULL DEFAULT 0.000,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_semantic_mesh_routes_ws_status
    ON semantic_mesh_routes(workspace_id, routing_status, source_agent_id);
