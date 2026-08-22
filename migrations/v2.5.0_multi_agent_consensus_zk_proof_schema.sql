-- Agent-Ping v2.5.0 Multi-Agent Consensus Protocol, Zero-Knowledge Trace Proof Verification & Cluster Quorum Engine Schema Migration
-- Migration Script: v2.5.0_multi_agent_consensus_zk_proof_schema.sql

BEGIN;

-- 1. Cluster Quorum Nodes Table
CREATE TABLE IF NOT EXISTS consensus_nodes (
    node_id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT '*',
    address VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'FOLLOWER', -- LEADER, FOLLOWER, CANDIDATE, OBSERVER
    status VARCHAR(32) DEFAULT 'ONLINE', -- ONLINE, DEGRADED, OFFLINE
    term INT DEFAULT 1,
    last_heartbeat TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_consensus_nodes_workspace ON consensus_nodes(workspace_id, status);

-- 2. Multi-Agent State & Telemetry Proposals Table
CREATE TABLE IF NOT EXISTS consensus_proposals (
    proposal_id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    span_id VARCHAR(64) NOT NULL,
    state_data JSONB,
    term INT DEFAULT 1,
    votes_count INT DEFAULT 1,
    quorum_needed INT DEFAULT 2,
    total_nodes INT DEFAULT 3,
    status VARCHAR(32) DEFAULT 'PENDING', -- PENDING, COMMITTED, REJECTED
    commit_index INT,
    proof_id VARCHAR(64),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_consensus_proposals_workspace ON consensus_proposals(workspace_id, created_at DESC);

-- 3. Zero-Knowledge HMAC Trace Proofs Table
CREATE TABLE IF NOT EXISTS zk_trace_proofs (
    proof_id VARCHAR(64) PRIMARY KEY,
    span_id VARCHAR(64) NOT NULL,
    state_hash VARCHAR(64) NOT NULL,
    zk_merkle_root VARCHAR(64) NOT NULL,
    signature VARCHAR(128) NOT NULL,
    term INT DEFAULT 1,
    verified BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_zk_trace_proofs_span ON zk_trace_proofs(span_id);

COMMIT;
