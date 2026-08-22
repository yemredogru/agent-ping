-- Agent-Ping v2.1.0 Database Schema Migration
-- Multi-Region Edge Ingestion Node Mesh & PostgreSQL Sharded Storage Partitioning Infrastructure

-- 1. Edge Mesh Nodes Table
CREATE TABLE IF NOT EXISTS edge_mesh_nodes (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    region VARCHAR(32) NOT NULL DEFAULT 'us-east',
    node_name VARCHAR(128) NOT NULL,
    endpoint_url VARCHAR(256) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'HEALTHY', -- HEALTHY, DEGRADED, SYNCING, OFFLINE
    latency_ms NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    last_heartbeat TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Covered Composite Indexes for Edge Mesh Nodes
CREATE INDEX IF NOT EXISTS idx_edge_mesh_nodes_ws_region 
    ON edge_mesh_nodes(workspace_id, region, status);

CREATE INDEX IF NOT EXISTS idx_edge_mesh_nodes_status 
    ON edge_mesh_nodes(status, last_heartbeat DESC);

-- 2. Sharded Storage Partitions Table
CREATE TABLE IF NOT EXISTS sharded_storage_partitions (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    shard_id VARCHAR(64) NOT NULL,
    region VARCHAR(32) NOT NULL DEFAULT 'us-east',
    partition_name VARCHAR(128) NOT NULL,
    total_records BIGINT NOT NULL DEFAULT 0,
    storage_size_bytes BIGINT NOT NULL DEFAULT 0,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, MIGRATING, READ_ONLY, ARCHIVED
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Covered Composite Indexes for Sharded Storage Partitions
CREATE INDEX IF NOT EXISTS idx_sharded_partitions_ws_region 
    ON sharded_storage_partitions(workspace_id, region, shard_id);

CREATE INDEX IF NOT EXISTS idx_sharded_partitions_status 
    ON sharded_storage_partitions(workspace_id, status);

-- 3. Region Routing Rules Table
CREATE TABLE IF NOT EXISTS region_routing_rules (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    primary_region VARCHAR(32) NOT NULL DEFAULT 'us-east',
    failover_region VARCHAR(32) NOT NULL DEFAULT 'us-west',
    shard_key VARCHAR(64) NOT NULL DEFAULT 'workspace_id',
    is_active BOOLEAN NOT NULL DEFAULT true,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Covered Composite Indexes for Region Routing Rules
CREATE INDEX IF NOT EXISTS idx_region_routing_ws_active 
    ON region_routing_rules(workspace_id, is_active, primary_region);
