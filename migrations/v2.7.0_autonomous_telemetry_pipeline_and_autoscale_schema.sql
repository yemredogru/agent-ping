-- Agent-Ping v2.7.0 Autonomous Telemetry Event Bus & Swarm Auto-Scaling Policy Engine Migration
-- Introduces telemetry_pipelines, swarm_autoscale_policies, and pipeline_dispatch_routes tables with covered composite indexes.

CREATE TABLE IF NOT EXISTS telemetry_pipelines (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    pipeline_name VARCHAR(128) NOT NULL,
    stage_count INTEGER NOT NULL DEFAULT 1,
    active_stages JSONB,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    error_rate_pct NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_telemetry_pipelines_ws_status
    ON telemetry_pipelines(workspace_id, status, pipeline_name);

CREATE TABLE IF NOT EXISTS swarm_autoscale_policies (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    policy_name VARCHAR(128) NOT NULL,
    min_agents INTEGER NOT NULL DEFAULT 1,
    max_agents INTEGER NOT NULL DEFAULT 100,
    target_cpu_utilization INTEGER NOT NULL DEFAULT 75,
    current_agent_count INTEGER NOT NULL DEFAULT 1,
    auto_scale_status VARCHAR(32) NOT NULL DEFAULT 'NORMAL',
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_swarm_autoscale_policies_ws_status
    ON swarm_autoscale_policies(workspace_id, auto_scale_status, policy_name);

CREATE TABLE IF NOT EXISTS pipeline_dispatch_routes (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    source_stage VARCHAR(64) NOT NULL,
    target_stage VARCHAR(64) NOT NULL,
    dispatch_latency_ms NUMERIC(8,3) NOT NULL DEFAULT 0.000,
    dispatch_status VARCHAR(32) NOT NULL DEFAULT 'HEALTHY',
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pipeline_dispatch_routes_ws_status
    ON pipeline_dispatch_routes(workspace_id, dispatch_status, source_stage);
