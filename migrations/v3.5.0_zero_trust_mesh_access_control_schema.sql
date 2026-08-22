-- v3.5.0 Autonomous Zero-Trust Agent Mesh Security, Mutual TLS (mTLS) Attestation & Policy-Enforced Access Control Fabric Schema

-- 1. Zero-Trust Identities Table
CREATE TABLE IF NOT EXISTS zero_trust_identities (
    agent_id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL DEFAULT 'default',
    key_type VARCHAR(50) NOT NULL DEFAULT 'RSA-2048',
    fingerprint VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    expires_at TIMESTAMP WITH TIME ZONE,
    metadata TEXT NOT NULL DEFAULT '{}',
    registered_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Zero-Trust Attestations Table
CREATE TABLE IF NOT EXISTS zero_trust_attestations (
    token_id VARCHAR(255) PRIMARY KEY,
    token TEXT NOT NULL,
    issuer_agent_id VARCHAR(255) NOT NULL,
    target_agent_id VARCHAR(255) NOT NULL DEFAULT '*',
    workspace_id VARCHAR(255) NOT NULL DEFAULT 'default',
    fingerprint VARCHAR(255) NOT NULL,
    scopes TEXT NOT NULL DEFAULT '[]',
    issued_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    is_valid BOOLEAN NOT NULL DEFAULT TRUE
);

-- 3. Zero-Trust Sessions Table
CREATE TABLE IF NOT EXISTS zero_trust_sessions (
    session_id VARCHAR(255) PRIMARY KEY,
    source_agent_id VARCHAR(255) NOT NULL,
    target_agent_id VARCHAR(255) NOT NULL,
    workspace_id VARCHAR(255) NOT NULL DEFAULT 'default',
    cipher_suite VARCHAR(100) NOT NULL DEFAULT 'TLS_AES_256_GCM_SHA384',
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    established_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_active_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Mesh Access Policies Table
CREATE TABLE IF NOT EXISTS mesh_access_policies (
    policy_id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL DEFAULT 'default',
    requester_agent_id VARCHAR(255) NOT NULL DEFAULT '*',
    target_agent_id VARCHAR(255) NOT NULL DEFAULT '*',
    resource VARCHAR(255) NOT NULL DEFAULT '*',
    action VARCHAR(100) NOT NULL DEFAULT '*',
    effect VARCHAR(20) NOT NULL DEFAULT 'allow',
    priority INTEGER NOT NULL DEFAULT 10,
    description TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Mesh Access Violations Table
CREATE TABLE IF NOT EXISTS mesh_access_violations (
    violation_id VARCHAR(255) PRIMARY KEY,
    workspace_id VARCHAR(255) NOT NULL DEFAULT 'default',
    requester_agent_id VARCHAR(255) NOT NULL,
    target_agent_id VARCHAR(255) NOT NULL,
    resource VARCHAR(255) NOT NULL,
    action VARCHAR(100) NOT NULL,
    reason TEXT NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_zt_identities_workspace ON zero_trust_identities(workspace_id);
CREATE INDEX IF NOT EXISTS idx_zt_attestations_workspace ON zero_trust_attestations(workspace_id);
CREATE INDEX IF NOT EXISTS idx_zt_attestations_issuer ON zero_trust_attestations(issuer_agent_id);
CREATE INDEX IF NOT EXISTS idx_zt_sessions_workspace ON zero_trust_sessions(workspace_id);
CREATE INDEX IF NOT EXISTS idx_mesh_policies_workspace ON mesh_access_policies(workspace_id);
CREATE INDEX IF NOT EXISTS idx_mesh_violations_workspace ON mesh_access_violations(workspace_id);
