-- v2.7.0 Autonomous Telemetry Event Bus, Swarm Auto-Scaling Policy Engine & Dynamic Pipeline Dispatcher Schema

CREATE TABLE IF NOT EXISTS pipeline_stages (
    stage_id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL DEFAULT 'default',
    stage_name VARCHAR(255) NOT NULL,
    stage_type VARCHAR(100) NOT NULL DEFAULT 'FILTER',
    priority INTEGER NOT NULL DEFAULT 10,
    config TEXT NOT NULL DEFAULT '{}',
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS autoscale_policies (
    policy_id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL UNIQUE,
    min_workers INTEGER NOT NULL DEFAULT 1,
    max_workers INTEGER NOT NULL DEFAULT 50,
    target_events_per_sec DOUBLE PRECISION NOT NULL DEFAULT 1000.0,
    scale_up_threshold DOUBLE PRECISION NOT NULL DEFAULT 0.85,
    scale_down_threshold DOUBLE PRECISION NOT NULL DEFAULT 0.25,
    cooldown_ms INTEGER NOT NULL DEFAULT 30000,
    last_scaled_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pipeline_stages_workspace ON pipeline_stages(workspace_id);
CREATE INDEX IF NOT EXISTS idx_autoscale_policies_workspace ON autoscale_policies(workspace_id);
