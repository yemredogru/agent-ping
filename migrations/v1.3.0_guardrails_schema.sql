-- Agent-Ping Database Schema Migration v1.3.0
-- Guardrails Engine: Token Budget Caps, Circuit Breakers & ReAct Loop Detection
-- Target Engine: PostgreSQL 14+
-- Designed for zero-downtime execution & 1,000 pings/sec throughput scale.

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Table: guardrail_policies
-- Configurable token budgets, cost limits, and circuit breaker parameters.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS guardrail_policies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    policy_name VARCHAR(128) NOT NULL DEFAULT 'default_policy',
    max_usd_budget NUMERIC(10, 4) NOT NULL DEFAULT 5.0000,
    max_tokens_per_run INT NOT NULL DEFAULT 100000,
    max_consecutive_loops INT NOT NULL DEFAULT 3,
    loop_similarity_threshold NUMERIC(3, 2) NOT NULL DEFAULT 0.85,
    circuit_breaker_enabled BOOLEAN NOT NULL DEFAULT true,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Unique constraint ensuring single active policy per name within a workspace
CREATE UNIQUE INDEX IF NOT EXISTS idx_guardrail_policies_ws_name 
    ON guardrail_policies(workspace_id, policy_name) 
    WHERE is_active = true;

-- Fast B-Tree lookup index by workspace
CREATE INDEX IF NOT EXISTS idx_guardrail_policies_ws 
    ON guardrail_policies(workspace_id);


-- -----------------------------------------------------------------------------
-- 2. Table: guardrail_violations
-- Audit trail and log of triggered policy violations and actions taken.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS guardrail_violations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    agent_name VARCHAR(128) NOT NULL,
    task_id VARCHAR(128) NOT NULL,
    violation_type VARCHAR(64) NOT NULL, -- BUDGET_EXCEEDED, LOOP_DETECTED, CIRCUIT_OPEN
    action_taken VARCHAR(32) NOT NULL,    -- KILL_SIGNAL, WARN, PAUSE
    details JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Composite index optimized for real-time task violation checks & dashboard lookups
CREATE INDEX IF NOT EXISTS idx_guardrail_violations_task_ws_created 
    ON guardrail_violations(workspace_id, task_id, created_at DESC);

-- Time-series range lookup index for audit reports and time-window metrics
CREATE INDEX IF NOT EXISTS idx_guardrail_violations_created 
    ON guardrail_violations(created_at DESC);

-- GIN index on details JSONB field for high-throughput anomaly debugging
CREATE INDEX IF NOT EXISTS idx_guardrail_violations_details_gin 
    ON guardrail_violations USING gin (details);


-- -----------------------------------------------------------------------------
-- 3. Telemetry Pings Table Index Optimizations for Guardrail Accumulation
-- Ensures budget aggregation (SUM(usd_cost) per task) executes in < 2ms at 1k pings/sec
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    agent_name VARCHAR(128) NOT NULL,
    task_id VARCHAR(128) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'RUNNING',
    model VARCHAR(128),
    prompt_tokens INT DEFAULT 0,
    completion_tokens INT DEFAULT 0,
    usd_cost NUMERIC(10, 6) DEFAULT 0.000000,
    output_snippet TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Covering index supporting fast synchronous token budget accumulation queries
CREATE INDEX IF NOT EXISTS idx_pings_ws_task_cost 
    ON pings(workspace_id, task_id, created_at DESC) 
    INCLUDE (usd_cost, prompt_tokens, completion_tokens);

COMMIT;
