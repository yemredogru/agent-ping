-- v2.6.0 Cross-Agent Semantic Memory Mesh, Vector Telemetry Indexing & Context Correlation Engine Schema

CREATE TABLE IF NOT EXISTS memory_frames (
    memory_id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL DEFAULT 'default',
    agent_id VARCHAR(255) NOT NULL DEFAULT 'unnamed-agent',
    memory_key VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    vector_embedding TEXT NOT NULL DEFAULT '[]',
    tags TEXT NOT NULL DEFAULT '[]',
    importance_score DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    access_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_memory_frames_workspace ON memory_frames(workspace_id);
CREATE INDEX IF NOT EXISTS idx_memory_frames_agent ON memory_frames(agent_id);
CREATE INDEX IF NOT EXISTS idx_memory_frames_key ON memory_frames(memory_key);
