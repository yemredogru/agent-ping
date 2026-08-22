-- Agent-Ping v1.7.0 W3C Trace Context & Model Fallback Infrastructure Schema Migration
-- Database: PostgreSQL 16+ / PgBouncer

-- 1. Extend telemetry_events and pings tables with trace_id and traceparent W3C context headers
ALTER TABLE telemetry_events ADD COLUMN IF NOT EXISTS trace_id VARCHAR(128);
ALTER TABLE telemetry_events ADD COLUMN IF NOT EXISTS traceparent VARCHAR(256);
ALTER TABLE pings ADD COLUMN IF NOT EXISTS trace_id VARCHAR(128);
ALTER TABLE pings ADD COLUMN IF NOT EXISTS traceparent VARCHAR(256);

-- 2. Create Multi-Tenant Composite Indexes for Trace ID Lookups
-- Enables fast O(log N) lookup per workspace for trace context propagation analysis
CREATE INDEX IF NOT EXISTS idx_telemetry_events_ws_trace_id 
    ON telemetry_events(workspace_id, trace_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_pings_ws_trace_id 
    ON pings(workspace_id, trace_id, created_at DESC);

-- 3. Create W3C Traceparent Header Covered Index
CREATE INDEX IF NOT EXISTS idx_telemetry_events_traceparent 
    ON telemetry_events(workspace_id, traceparent);

-- 4. Create Model Fallback & Circuit Breaker Audit Index
CREATE INDEX IF NOT EXISTS idx_guardrail_violations_ws_fallback 
    ON guardrail_violations(workspace_id, violation_type, created_at DESC);
