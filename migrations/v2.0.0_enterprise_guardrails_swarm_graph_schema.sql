-- Agent-Ping Database Schema Migration v2.0.0
-- Enterprise Swarm Control, Adaptive Guardrails & Topology Graph Engine
-- Target Engine: PostgreSQL 14+ / SQLite3 compatible

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Table: adaptive_guardrail_rules
-- Dynamic token bucket parameters, toxicity limits, and max recursion depth.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS adaptive_guardrail_rules (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    rule_name VARCHAR(128) NOT NULL,
    max_prompt_tokens INT NOT NULL DEFAULT 8192,
    max_cost_per_query_usd NUMERIC(10, 4) NOT NULL DEFAULT 1.0000,
    max_subagent_recursion_depth INT NOT NULL DEFAULT 5,
    rate_limit_capacity INT NOT NULL DEFAULT 100,
    rate_limit_refill_rate_per_sec INT NOT NULL DEFAULT 10,
    action_on_breach VARCHAR(32) NOT NULL DEFAULT 'block', -- allow, warn, block, trigger_fallback
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_adaptive_guardrails_ws 
    ON adaptive_guardrail_rules(workspace_id, is_active);

-- -----------------------------------------------------------------------------
-- 2. Table: compliance_audit_logs
-- Cryptographic SHA-256 HMAC signed event logs for multi-tenant compliance.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS compliance_audit_logs (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    trace_id VARCHAR(128),
    event_type VARCHAR(64) NOT NULL,
    agent_id VARCHAR(128) NOT NULL,
    severity VARCHAR(16) NOT NULL DEFAULT 'INFO',
    payload JSONB NOT NULL DEFAULT '{}',
    hmac_signature VARCHAR(128) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_compliance_audit_logs_ws_trace 
    ON compliance_audit_logs(workspace_id, trace_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_compliance_audit_logs_created 
    ON compliance_audit_logs(created_at DESC);

COMMIT;
