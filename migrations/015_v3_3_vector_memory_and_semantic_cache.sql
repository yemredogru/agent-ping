-- Agent-Ping v3.3.0 Schema Migration: Vector Memory Indexing, Semantic Cache Engine & Memory Usage Watchdog

CREATE TABLE IF NOT EXISTS vector_memory_indices (
    id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL,
    index_name VARCHAR(255) NOT NULL,
    vector_dimension INT NOT NULL DEFAULT 1536,
    index_algorithm VARCHAR(100) NOT NULL DEFAULT 'HNSW',
    memory_usage_bytes BIGINT NOT NULL DEFAULT 0,
    total_vectors INT NOT NULL DEFAULT 0,
    status VARCHAR(50) NOT NULL DEFAULT 'READY',
    metadata TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_vector_memory_indices_ws_status
    ON vector_memory_indices(workspace_id, status, index_name);

CREATE TABLE IF NOT EXISTS semantic_cache_entries (
    id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL,
    cache_key VARCHAR(255) NOT NULL,
    prompt_hash VARCHAR(255) NOT NULL,
    similarity_score NUMERIC(5,4) NOT NULL DEFAULT 0.9500,
    cached_response TEXT,
    hit_count INT NOT NULL DEFAULT 0,
    ttl_seconds INT NOT NULL DEFAULT 3600,
    status VARCHAR(50) NOT NULL DEFAULT 'HIT',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_semantic_cache_entries_ws_hash
    ON semantic_cache_entries(workspace_id, prompt_hash, status);

CREATE TABLE IF NOT EXISTS vector_index_memory_audits (
    id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL,
    index_name VARCHAR(255) NOT NULL,
    resident_memory_mb NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    cache_hit_ratio NUMERIC(5,4) NOT NULL DEFAULT 0.9900,
    query_latency_ms NUMERIC(10,2) NOT NULL DEFAULT 0.85,
    audit_status VARCHAR(50) NOT NULL DEFAULT 'OPTIMAL',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_vector_index_memory_audits_ws
    ON vector_index_memory_audits(workspace_id, index_name, audit_status);
