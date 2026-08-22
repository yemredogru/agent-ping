-- v3.3.0 Autonomous Multi-Agent Vector Memory Retrieval Engine, Distributed Context Snapshot Mirroring & Real-Time Semantic Cache Fabric Schema

-- 1. Vector Memories Table
CREATE TABLE IF NOT EXISTS vector_memories (
    memory_id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL DEFAULT 'default',
    agent_id VARCHAR(255) NOT NULL DEFAULT 'system',
    text TEXT NOT NULL DEFAULT '',
    vector TEXT NOT NULL DEFAULT '[]',
    metadata TEXT NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Context Snapshots Table
CREATE TABLE IF NOT EXISTS context_snapshots (
    snapshot_id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL DEFAULT 'default',
    source_agent_id VARCHAR(255) NOT NULL,
    target_workspace_ids TEXT NOT NULL DEFAULT '[]',
    context_state TEXT NOT NULL DEFAULT '{}',
    state_vector TEXT NOT NULL DEFAULT '[]',
    mirrored_count INTEGER NOT NULL DEFAULT 0,
    status VARCHAR(50) NOT NULL DEFAULT 'mirrored',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Real-Time Semantic Cache Table
CREATE TABLE IF NOT EXISTS semantic_cache (
    key VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL DEFAULT 'default',
    agent_id VARCHAR(255) NOT NULL DEFAULT 'system',
    prompt TEXT NOT NULL DEFAULT '',
    response TEXT NOT NULL DEFAULT '{}',
    vector TEXT NOT NULL DEFAULT '[]',
    metadata TEXT NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL
);

-- Indexes for vector memory, snapshot mirroring, and semantic cache operations
CREATE INDEX IF NOT EXISTS idx_vector_memories_workspace ON vector_memories(workspace_id);
CREATE INDEX IF NOT EXISTS idx_vector_memories_agent ON vector_memories(agent_id);
CREATE INDEX IF NOT EXISTS idx_context_snapshots_workspace ON context_snapshots(workspace_id);
CREATE INDEX IF NOT EXISTS idx_context_snapshots_source_agent ON context_snapshots(source_agent_id);
CREATE INDEX IF NOT EXISTS idx_semantic_cache_workspace ON semantic_cache(workspace_id);
CREATE INDEX IF NOT EXISTS idx_semantic_cache_expires ON semantic_cache(expires_at);
