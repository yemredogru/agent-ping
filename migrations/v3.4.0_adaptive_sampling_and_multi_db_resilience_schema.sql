-- Agent-Ping v3.4.0 Migration: Adaptive Sampling Engine & Multi-DB Failover Resilience Schema

CREATE TABLE IF NOT EXISTS adaptive_sampling_configs (
    id VARCHAR(128) PRIMARY KEY,
    workspace_id VARCHAR(128) NOT NULL,
    target_ingest_tps INT DEFAULT 5000,
    max_drop_rate NUMERIC(5,4) DEFAULT 0.8500,
    priority_overrides JSONB DEFAULT '{}'::jsonb,
    status VARCHAR(64) DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_adaptive_sampling_configs_workspace ON adaptive_sampling_configs(workspace_id);

CREATE TABLE IF NOT EXISTS adaptive_sampling_benchmarks (
    id VARCHAR(128) PRIMARY KEY,
    workspace_id VARCHAR(128) NOT NULL,
    traffic_volume_rps INT NOT NULL,
    ingested_count INT NOT NULL,
    dropped_count INT NOT NULL,
    actual_drop_rate NUMERIC(5,4) NOT NULL,
    benchmark_status VARCHAR(64) DEFAULT 'OPTIMAL',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_adaptive_sampling_benchmarks_workspace ON adaptive_sampling_benchmarks(workspace_id);

CREATE TABLE IF NOT EXISTS multi_db_failover_audits (
    id VARCHAR(128) PRIMARY KEY,
    workspace_id VARCHAR(128) NOT NULL,
    primary_engine VARCHAR(64) NOT NULL,
    fallback_engine VARCHAR(64) NOT NULL,
    reason TEXT NOT NULL,
    status VARCHAR(64) DEFAULT 'FAILOVER_SUCCESS',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_multi_db_failover_audits_workspace ON multi_db_failover_audits(workspace_id);
