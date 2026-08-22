-- Agent-Ping Database Schema Migration v1.8.0
-- Feature: Telemetry Analytics, Webhook Alerting Engine & Trace DAG Infrastructure
-- Target Engine: PostgreSQL 14+ / PgBouncer

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Table: webhook_subscriptions
-- Multi-tenant notification webhook registration endpoint configurations
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS webhook_subscriptions (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    url TEXT NOT NULL,
    events TEXT[] DEFAULT '{GUARDRAIL_ALERT,CIRCUIT_OPEN,HIGH_LATENCY,MODEL_FALLBACK}',
    secret VARCHAR(128),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_webhook_subscriptions_ws 
    ON webhook_subscriptions(workspace_id) 
    WHERE is_active = TRUE;

-- -----------------------------------------------------------------------------
-- 2. Table: webhook_deliveries
-- Audit log and retry queue for outgoing alert webhook payloads
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS webhook_deliveries (
    id VARCHAR(64) PRIMARY KEY,
    subscription_id VARCHAR(64) NOT NULL,
    workspace_id VARCHAR(64) NOT NULL,
    event_type VARCHAR(64) NOT NULL,
    payload JSONB NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING', -- 'PENDING', 'SUCCESS', 'RETRYING', 'FAILED'
    attempts INT NOT NULL DEFAULT 0,
    max_attempts INT NOT NULL DEFAULT 3,
    response_code INT,
    error_message TEXT,
    next_retry_at TIMESTAMP WITH TIME ZONE,
    delivered_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_sub_created 
    ON webhook_deliveries(subscription_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_retry 
    ON webhook_deliveries(status, next_retry_at) 
    WHERE status = 'RETRYING';

CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_ws_created 
    ON webhook_deliveries(workspace_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 3. Telemetry Analytics & Trace DAG Covered Composite Indexes
-- Ensures sub-5ms aggregations and recursive DAG queries under 10k+ pings/sec
-- -----------------------------------------------------------------------------
ALTER TABLE telemetry_events ADD COLUMN IF NOT EXISTS parent_span_id VARCHAR(128);
ALTER TABLE telemetry_events ADD COLUMN IF NOT EXISTS span_id VARCHAR(128);
ALTER TABLE telemetry_events ADD COLUMN IF NOT EXISTS span_name VARCHAR(128);

-- Multi-tenant analytics aggregation covered B-Tree index on pings
CREATE INDEX IF NOT EXISTS idx_pings_ws_created_model_cost 
    ON pings(workspace_id, created_at DESC) 
    INCLUDE (model, usd_cost, prompt_tokens, completion_tokens, status);

-- Multi-tenant event type aggregation covered index on telemetry_events
CREATE INDEX IF NOT EXISTS idx_telemetry_events_ws_type_created 
    ON telemetry_events(workspace_id, event_type, created_at DESC);

-- Composite Trace DAG parent-child span hierarchy lookup index
CREATE INDEX IF NOT EXISTS idx_telemetry_events_trace_dag 
    ON telemetry_events(workspace_id, trace_id, parent_span_id, created_at ASC);

COMMIT;
