-- Migration: v2.4.0 Self-Healing Mesh Infrastructure, Circuit Breaker Failover Resilience & Remediation Dispatch Schema
-- Description: Adds tables and covered composite indexes for mesh circuit breaker states, self-healing remediation dispatches, and mesh health telemetry metrics.

CREATE TABLE IF NOT EXISTS mesh_circuit_breakers (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    service_name VARCHAR(64) NOT NULL,
    circuit_state VARCHAR(32) NOT NULL DEFAULT 'CLOSED',
    failure_count INTEGER NOT NULL DEFAULT 0,
    failure_threshold INTEGER NOT NULL DEFAULT 5,
    success_count INTEGER NOT NULL DEFAULT 0,
    cooldown_ms INTEGER NOT NULL DEFAULT 5000,
    last_failure_at TIMESTAMP WITH TIME ZONE,
    last_state_change_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_mesh_circuit_breakers_ws_service 
    ON mesh_circuit_breakers(workspace_id, service_name, circuit_state);

CREATE TABLE IF NOT EXISTS self_healing_remediations (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    incident_id VARCHAR(64) NOT NULL,
    anomaly_type VARCHAR(64) NOT NULL,
    remediation_action VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'DISPATCHED',
    dispatch_latency_ms INTEGER NOT NULL DEFAULT 0,
    success_rate NUMERIC(5,2) DEFAULT 100.00,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_self_healing_remediations_ws_status 
    ON self_healing_remediations(workspace_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS mesh_health_telemetry (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    node_id VARCHAR(64) NOT NULL,
    health_status VARCHAR(32) NOT NULL DEFAULT 'HEALTHY',
    latency_ms INTEGER NOT NULL DEFAULT 0,
    error_rate NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    cpu_utilization NUMERIC(5,2) DEFAULT 0.00,
    memory_utilization NUMERIC(5,2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_mesh_health_telemetry_ws_node 
    ON mesh_health_telemetry(workspace_id, node_id, created_at DESC);
