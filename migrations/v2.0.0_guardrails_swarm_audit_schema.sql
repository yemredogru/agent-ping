-- Agent-Ping v2.0.0 Database Schema Migration
-- Adaptive Guardrails, Swarm Graph Topologies & Compliance Audit Log Engine

-- 1. Adaptive Guardrail Rules Table
CREATE TABLE IF NOT EXISTS adaptive_guardrail_rules (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    rule_name VARCHAR(128) NOT NULL,
    rule_type VARCHAR(64) NOT NULL DEFAULT 'DYNAMIC_BUDGET', -- DYNAMIC_BUDGET, ADAPTIVE_RATE_LIMIT, RECURSION_DEPTH, ANOMALY_TRIGGER
    threshold NUMERIC(12, 4) NOT NULL DEFAULT 100.0000,
    action VARCHAR(32) NOT NULL DEFAULT 'THROTTLE', -- WARN, THROTTLE, KILL, ISOLATE
    is_active BOOLEAN NOT NULL DEFAULT true,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Covered Composite Indexes for Adaptive Guardrail Rules
CREATE INDEX IF NOT EXISTS idx_adaptive_guardrails_ws_active 
    ON adaptive_guardrail_rules(workspace_id, is_active, rule_name);

CREATE INDEX IF NOT EXISTS idx_adaptive_guardrails_ws_type 
    ON adaptive_guardrail_rules(workspace_id, rule_type);

-- 2. Swarm Graph Topologies Table
CREATE TABLE IF NOT EXISTS swarm_topologies (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    swarm_id VARCHAR(64) NOT NULL,
    node_id VARCHAR(64) NOT NULL,
    edge_target_id VARCHAR(64),
    weight NUMERIC(8, 4) NOT NULL DEFAULT 1.0000,
    latency_ms NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, DEGRADED, SEVERED
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Covered Composite Indexes for Swarm Topologies & Aggregations
CREATE INDEX IF NOT EXISTS idx_swarm_topologies_ws_swarm 
    ON swarm_topologies(workspace_id, swarm_id, node_id);

CREATE INDEX IF NOT EXISTS idx_swarm_edges_ws_node_target 
    ON swarm_topologies(workspace_id, node_id, edge_target_id);

-- 3. Compliance Audit Logs Table
CREATE TABLE IF NOT EXISTS compliance_audit_logs (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    agent_id VARCHAR(64) NOT NULL,
    action VARCHAR(128) NOT NULL,
    resource VARCHAR(256) NOT NULL,
    hmac_verified BOOLEAN NOT NULL DEFAULT true,
    compliance_status VARCHAR(32) NOT NULL DEFAULT 'COMPLIANT', -- COMPLIANT, NON_COMPLIANT, AUDIT_FLAGGED
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Covered Composite Indexes for Compliance Audit Logs
CREATE INDEX IF NOT EXISTS idx_compliance_audit_ws_created 
    ON compliance_audit_logs(workspace_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_compliance_audit_agent_status 
    ON compliance_audit_logs(workspace_id, agent_id, compliance_status);
