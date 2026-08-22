-- Agent-Ping v2.1.0 Multi-Region Sharded Telemetry & Forecasting Schema Migration
-- Migration Script: v2.1.0_multi_region_sharded_telemetry_schema.sql

BEGIN;

-- 1. Region Ingestion Nodes Metadata Table
CREATE TABLE IF NOT EXISTS region_nodes (
    id VARCHAR(64) PRIMARY KEY,
    region VARCHAR(32) NOT NULL,
    hostname VARCHAR(255) NOT NULL,
    status VARCHAR(32) DEFAULT 'HEALTHY',
    active_sessions INT DEFAULT 0,
    last_heartbeat_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_region_nodes_region_status ON region_nodes(region, status);

-- 2. Sharded Telemetry Events Partitioned Table Template (Declarative Partitioning)
CREATE TABLE IF NOT EXISTS sharded_telemetry_events (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    workspace_id VARCHAR(64) NOT NULL,
    agent_id VARCHAR(64) NOT NULL,
    region VARCHAR(32) NOT NULL DEFAULT 'us-east-1',
    event_type VARCHAR(64) NOT NULL,
    model VARCHAR(128),
    prompt_tokens INT DEFAULT 0,
    completion_tokens INT DEFAULT 0,
    total_cost_usd NUMERIC(12, 6) DEFAULT 0.0,
    traceparent VARCHAR(255),
    payload JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);

-- Initial Monthly Partitions for Active Data Window
CREATE TABLE IF NOT EXISTS sharded_telemetry_events_y2026m08 PARTITION OF sharded_telemetry_events
    FOR VALUES FROM ('2026-08-01 00:00:00+00') TO ('2026-09-01 00:00:00+00');

CREATE TABLE IF NOT EXISTS sharded_telemetry_events_y2026m09 PARTITION OF sharded_telemetry_events
    FOR VALUES FROM ('2026-09-01 00:00:00+00') TO ('2026-10-01 00:00:00+00');

CREATE INDEX IF NOT EXISTS idx_sharded_events_workspace_created ON sharded_telemetry_events(workspace_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sharded_events_agent_created ON sharded_telemetry_events(agent_id, created_at DESC);

-- 3. Token Quota Forecasts Table
CREATE TABLE IF NOT EXISTS token_quota_forecasts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id VARCHAR(64) NOT NULL,
    current_burn_rate_usd_per_hour NUMERIC(10, 4) NOT NULL,
    projected_daily_cost_usd NUMERIC(10, 2) NOT NULL,
    estimated_budget_exhaustion_at TIMESTAMPTZ,
    risk_level VARCHAR(32) DEFAULT 'LOW',
    calculated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_token_forecasts_workspace ON token_quota_forecasts(workspace_id, calculated_at DESC);

COMMIT;
