-- Agent-Ping v2.5.0 Multi-Agent Consensus Protocol & Zero-Knowledge Trace Proof Verification Schema

CREATE TABLE IF NOT EXISTS consensus_cluster_nodes (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    node_id VARCHAR(64) NOT NULL,
    node_role VARCHAR(32) NOT NULL DEFAULT 'FOLLOWER',
    raft_term INTEGER NOT NULL DEFAULT 1,
    quorum_status VARCHAR(32) NOT NULL DEFAULT 'HEALTHY',
    lease_expires_at TIMESTAMP WITH TIME ZONE,
    last_heartbeat_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_consensus_cluster_nodes_ws_role
    ON consensus_cluster_nodes(workspace_id, node_role, quorum_status);

CREATE TABLE IF NOT EXISTS consensus_raft_leases (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    leader_node_id VARCHAR(64) NOT NULL,
    term INTEGER NOT NULL DEFAULT 1,
    lease_duration_ms INTEGER NOT NULL DEFAULT 5000,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    granted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_consensus_raft_leases_ws_status
    ON consensus_raft_leases(workspace_id, status, expires_at);

CREATE TABLE IF NOT EXISTS zk_trace_proofs (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    trace_id VARCHAR(128) NOT NULL,
    proof_hash VARCHAR(128) NOT NULL,
    verification_status VARCHAR(32) NOT NULL DEFAULT 'VERIFIED',
    verification_time_ms NUMERIC(8,3) NOT NULL DEFAULT 0.000,
    throughput_ops_sec NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_zk_trace_proofs_ws_status
    ON zk_trace_proofs(workspace_id, verification_status, created_at DESC);
