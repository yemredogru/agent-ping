-- Agent-Ping v2.4.0 Autonomous Self-Healing Agent Mesh & Real-Time Circuit Breaker Schema Migration
-- Migration Script: v2.4.0_self_healing_mesh_schema.sql

BEGIN;

-- 1. Self-Healing Dynamic Remediation Rules Table
CREATE TABLE IF NOT EXISTS self_healing_rules (
    rule_id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL,
    rule_name VARCHAR(128) NOT NULL,
    trigger_condition VARCHAR(64) NOT NULL, -- e.g. REPEATED_TOKEN_EXHAUSTION, PROMPT_LOOP, DEADLOCK_STAGNATION
    threshold INT DEFAULT 3,
    remediation_action VARCHAR(64) NOT NULL, -- e.g. RESTART_AGENT, ISOLATE_AGENT, FALLBACK_MODEL_SWAP, CIRCUIT_BREAKER_TRIP
    target_agent_id VARCHAR(64) DEFAULT '*',
    status VARCHAR(32) DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_self_healing_rules_workspace ON self_healing_rules(workspace_id, status);

-- 2. Dynamic Remediation Dispatch Audit Log Table
CREATE TABLE IF NOT EXISTS remediation_dispatch_logs (
    dispatch_id VARCHAR(64) PRIMARY KEY,
    rule_id VARCHAR(64),
    workspace_id VARCHAR(64) NOT NULL,
    agent_id VARCHAR(64) NOT NULL,
    trigger_condition VARCHAR(64) NOT NULL,
    remediation_action VARCHAR(64) NOT NULL,
    execution_status VARCHAR(32) DEFAULT 'EXECUTED',
    metadata JSONB,
    dispatched_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_remediation_logs_workspace ON remediation_dispatch_logs(workspace_id, dispatched_at DESC);

-- 3. Circuit Breaker Orchestrator State Table
CREATE TABLE IF NOT EXISTS circuit_breaker_states (
    circuit_id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL,
    service_name VARCHAR(128) NOT NULL,
    state VARCHAR(32) DEFAULT 'CLOSED', -- CLOSED, OPEN, HALF_OPEN
    failure_count INT DEFAULT 0,
    success_count INT DEFAULT 0,
    last_tripped_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_circuit_breakers_workspace ON circuit_breaker_states(workspace_id, service_name);

COMMIT;
