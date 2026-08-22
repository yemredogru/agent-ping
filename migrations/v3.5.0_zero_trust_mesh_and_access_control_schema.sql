-- Agent-Ping v3.5.0 Migration: Zero-Trust Mesh & Access Control Infrastructure Schema

CREATE TABLE IF NOT EXISTS mtls_certificates (
    id VARCHAR(128) PRIMARY KEY,
    workspace_id VARCHAR(128) NOT NULL,
    agent_id VARCHAR(128) NOT NULL,
    fingerprint VARCHAR(128) NOT NULL UNIQUE,
    serial_number VARCHAR(128) NOT NULL,
    subject_cn VARCHAR(255) NOT NULL,
    issuer VARCHAR(255) NOT NULL,
    status VARCHAR(64) DEFAULT 'ACTIVE',
    secret_mount_path VARCHAR(255) DEFAULT '/etc/agent-ping/certs',
    valid_from TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    valid_until TIMESTAMPTZ,
    rotated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_mtls_certificates_workspace ON mtls_certificates(workspace_id);
CREATE INDEX IF NOT EXISTS idx_mtls_certificates_agent ON mtls_certificates(agent_id);
CREATE INDEX IF NOT EXISTS idx_mtls_certificates_fingerprint ON mtls_certificates(fingerprint);

CREATE TABLE IF NOT EXISTS zero_trust_sessions (
    id VARCHAR(128) PRIMARY KEY,
    workspace_id VARCHAR(128) NOT NULL,
    session_id VARCHAR(128) NOT NULL UNIQUE,
    agent_id VARCHAR(128) NOT NULL,
    cert_fingerprint VARCHAR(128) NOT NULL,
    token VARCHAR(255) NOT NULL,
    status VARCHAR(64) DEFAULT 'ACTIVE',
    security_tier VARCHAR(64) DEFAULT 'ZERO_TRUST_PROD',
    issued_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMPTZ,
    last_attestation_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_zero_trust_sessions_workspace ON zero_trust_sessions(workspace_id);
CREATE INDEX IF NOT EXISTS idx_zero_trust_sessions_agent ON zero_trust_sessions(agent_id);

CREATE TABLE IF NOT EXISTS security_acl_policies (
    id VARCHAR(128) PRIMARY KEY,
    workspace_id VARCHAR(128) NOT NULL,
    policy_id VARCHAR(128) NOT NULL UNIQUE,
    principal_role VARCHAR(128) NOT NULL,
    resource VARCHAR(255) NOT NULL,
    action VARCHAR(64) NOT NULL,
    effect VARCHAR(32) DEFAULT 'ALLOW',
    conditions JSONB DEFAULT '{}'::jsonb,
    status VARCHAR(64) DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_security_acl_policies_workspace ON security_acl_policies(workspace_id);
CREATE INDEX IF NOT EXISTS idx_security_acl_policies_principal ON security_acl_policies(principal_role);

CREATE TABLE IF NOT EXISTS acl_violation_logs (
    id VARCHAR(128) PRIMARY KEY,
    workspace_id VARCHAR(128) NOT NULL,
    log_id VARCHAR(128) NOT NULL UNIQUE,
    agent_id VARCHAR(128) NOT NULL,
    session_id VARCHAR(128),
    resource VARCHAR(255) NOT NULL,
    action VARCHAR(64) NOT NULL,
    reason TEXT,
    violation_type VARCHAR(64) DEFAULT 'UNAUTHORIZED_ACCESS',
    client_ip VARCHAR(64) DEFAULT '127.0.0.1',
    timestamp TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_acl_violation_logs_workspace ON acl_violation_logs(workspace_id);
CREATE INDEX IF NOT EXISTS idx_acl_violation_logs_agent ON acl_violation_logs(agent_id);
