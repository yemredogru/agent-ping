-- Migration: v2.3.0 Telemetry Compression Engine, Delta Stream Protocol & Edge Gateway Cache Schema
-- Description: Schema and non-blocking covered B-tree indexes for payload compression, delta stream tracking, and edge gateway cache bloom filter deduplication

CREATE TABLE IF NOT EXISTS telemetry_compression_cache (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    payload_hash VARCHAR(128) NOT NULL,
    algorithm VARCHAR(32) NOT NULL DEFAULT 'gzip',
    original_size INTEGER NOT NULL,
    compressed_size INTEGER NOT NULL,
    compression_ratio NUMERIC(6,2) NOT NULL DEFAULT 1.00,
    compressed_payload TEXT,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_telemetry_compression_ws_hash 
    ON telemetry_compression_cache(workspace_id, payload_hash);

CREATE TABLE IF NOT EXISTS telemetry_delta_streams (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    agent_id VARCHAR(64) NOT NULL,
    sequence_number BIGINT NOT NULL DEFAULT 1,
    base_payload_hash VARCHAR(128),
    delta_payload TEXT NOT NULL,
    delta_size INTEGER NOT NULL,
    compression_ratio NUMERIC(6,2) NOT NULL DEFAULT 1.00,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_delta_stream_ws_seq 
    ON telemetry_delta_streams(workspace_id, agent_id, sequence_number DESC);

CREATE TABLE IF NOT EXISTS edge_gateway_cache (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    cache_key VARCHAR(128) NOT NULL,
    bloom_filter_hash VARCHAR(128) NOT NULL,
    is_hit BOOLEAN NOT NULL DEFAULT true,
    memory_bytes INTEGER NOT NULL DEFAULT 0,
    ttl_seconds INTEGER NOT NULL DEFAULT 3600,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_edge_cache_ws_bloom 
    ON edge_gateway_cache(workspace_id, cache_key, is_hit);
