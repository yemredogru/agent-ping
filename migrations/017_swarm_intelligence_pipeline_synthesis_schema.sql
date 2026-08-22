-- Agent-Ping v3.7.0 Database Schema Migration (017)
-- Swarm Intelligence Orchestrator, Dynamic Agent Pipeline Synthesis & Self-Optimizing Telemetry Mesh Fabric

CREATE TABLE IF NOT EXISTS swarm_pipeline_syntheses (
    id SERIAL PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL,
    pipeline_id VARCHAR(255) NOT NULL UNIQUE,
    dag_structure JSONB NOT NULL DEFAULT '{}'::jsonb,
    step_count INT NOT NULL DEFAULT 1,
    target_sla_ms INT NOT NULL DEFAULT 50,
    status VARCHAR(64) NOT NULL DEFAULT 'SYNTHESIZED',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_swarm_pipeline_ws ON swarm_pipeline_syntheses(workspace_id);
CREATE INDEX IF NOT EXISTS idx_swarm_pipeline_created ON swarm_pipeline_syntheses(created_at);

CREATE TABLE IF NOT EXISTS mesh_optimization_logs (
    id SERIAL PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL,
    log_id VARCHAR(255) NOT NULL UNIQUE,
    metrics_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
    tuning_actions JSONB NOT NULL DEFAULT '[]'::jsonb,
    latency_reduction_pct NUMERIC(5,2) DEFAULT 0.0,
    memory_reclaimed_mb NUMERIC(10,2) DEFAULT 0.0,
    status VARCHAR(64) NOT NULL DEFAULT 'OPTIMIZED',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_mesh_optimization_ws ON mesh_optimization_logs(workspace_id);
CREATE INDEX IF NOT EXISTS idx_mesh_optimization_created ON mesh_optimization_logs(created_at);

CREATE TABLE IF NOT EXISTS agent_capability_attestations (
    id SERIAL PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL,
    agent_id VARCHAR(255) NOT NULL,
    skill_hash VARCHAR(255) NOT NULL,
    tools_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    capability_score NUMERIC(5,2) DEFAULT 100.0,
    attestation_status VARCHAR(64) NOT NULL DEFAULT 'VERIFIED',
    verified_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unq_agent_capability UNIQUE (workspace_id, agent_id)
);

CREATE INDEX IF NOT EXISTS idx_agent_capability_ws ON agent_capability_attestations(workspace_id);
CREATE INDEX IF NOT EXISTS idx_agent_capability_score ON agent_capability_attestations(capability_score);
