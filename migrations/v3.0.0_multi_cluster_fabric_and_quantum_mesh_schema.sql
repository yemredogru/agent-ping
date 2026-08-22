-- Agent-Ping v3.0.0 Schema Migration
-- Verification of Deployment Manifests, Multi-Region Cluster Fabric Networking & Post-Quantum Cryptographic Key Rotation Ledgers

-- 1. Multi-Region Cluster Fabric Nodes Table
CREATE TABLE IF NOT EXISTS cluster_fabric_nodes (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    node_name VARCHAR(128) NOT NULL,
    region VARCHAR(64) NOT NULL DEFAULT 'us-east',
    fabric_status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    mesh_interconnect VARCHAR(64) NOT NULL DEFAULT 'WEBSOCKET_GRPC',
    latency_ms NUMERIC(8,3) NOT NULL DEFAULT 0.000,
    bandwidth_gbps NUMERIC(8,2) NOT NULL DEFAULT 10.00,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_cluster_fabric_ws_status
    ON cluster_fabric_nodes(workspace_id, fabric_status, node_name);

-- 2. Post-Quantum Cryptographic Key Rotation Ledgers Table
CREATE TABLE IF NOT EXISTS quantum_key_rotation_ledgers (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    key_id VARCHAR(128) NOT NULL,
    pqc_algorithm VARCHAR(64) NOT NULL DEFAULT 'CRYSTALS-Dilithium',
    rotation_version INTEGER NOT NULL DEFAULT 1,
    rotation_status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    ledger_hash VARCHAR(128) NOT NULL,
    signature_proof TEXT NOT NULL,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_quantum_key_rotation_ws_status
    ON quantum_key_rotation_ledgers(workspace_id, rotation_status, key_id);

-- 3. Verified Deployment Manifests Table
CREATE TABLE IF NOT EXISTS deployment_manifests (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    manifest_name VARCHAR(128) NOT NULL,
    deployment_target VARCHAR(64) NOT NULL DEFAULT 'KUBERNETES_MULTI_REGION',
    manifest_hash VARCHAR(128) NOT NULL,
    cluster_fabric_id VARCHAR(64) NOT NULL DEFAULT 'fabric-us-east-1',
    verification_status VARCHAR(32) NOT NULL DEFAULT 'VERIFIED',
    pod_replica_count INTEGER NOT NULL DEFAULT 3,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_deployment_manifests_ws_status
    ON deployment_manifests(workspace_id, verification_status, manifest_name);
