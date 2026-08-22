# Agent-Ping Zero-Trust Mesh, mTLS Session Attestation & Fine-Grained Agent Access Control (ACL) Security Guide

## Executive Overview

Agent-Ping **v3.5.0** introduces enterprise-grade **Zero-Trust Mesh Session Attestation** and **Fine-Grained Agent Access Control (ACL)** policy enforcement. As multi-agent architectures scale across federated clusters, traditional perimeter security models fail to address insider threats, rogue subagent delegation loops, privilege escalation, and man-in-the-middle (MITM) inter-agent communication eavesdropping.

This Security Guide details the architectural specifications, cryptographic workflows, SPIFFE/SPIRE identity attestation models, fine-grained access control policy matrices, error handling, and production hardening procedures required to operate Agent-Ping in Zero-Trust environments.

---

## 1. Zero-Trust Mesh Architecture & Threat Model

```
   ┌─────────────────────────────────────────────────────────────────────────┐
   │                        Agent-Ping Control Plane                         │
   │                                                                         │
   │   ┌───────────────────────────┐       ┌─────────────────────────────┐   │
   │   │  Zero-Trust Attestation   │       │  Fine-Grained Agent ACL    │   │
   │   │     & mTLS Engine         │       │       Policy Engine         │   │
   │   └─────────────┬─────────────┘       └──────────────┬──────────────┘   │
   └─────────────────┼────────────────────────────────────┼──────────────────┘
                     │ mTLS Handshake &                   │ Real-Time ACL
                     │ SPIFFE Attestation                 │ Permission Check
                     ▼                                    ▼
   ┌─────────────────────────────────────────────────────────────────────────┐
   │                         Zero-Trust Mesh Network                         │
   │                                                                         │
   │    ┌────────────────────┐   Mutual TLS 1.3    ┌────────────────────┐    │
   │    │  Orchestrator      │◄───────────────────►│  Worker Subagent   │    │
   │    │  (SPIFFE ID: sa/1) │  Session Attested   │  (SPIFFE ID: sa/2) │    │
   │    └────────────────────┘                     └────────────────────┘    │
   └─────────────────────────────────────────────────────────────────────────┘
```

### Threat Vectors Mitigated

1. **Rogue Agent Impersonation**: Attestation requires cryptographically verified SPIFFE/SPIRE identities and mTLS x509 certificate fingerprints, preventing unauthorized processes from submitting telemetry or issuing subagent tasks.
2. **Privilege Escalation**: Fine-grained ACL policies restrict subagents to minimum viable resource scopes (e.g. `telemetry:ping` allowed, `governance:proposals` denied).
3. **Data Eavesdropping & Tampering**: All inter-agent telemetry frames and HTTP/WebSocket connections require TLS 1.3 mutual authentication and payload HMAC signatures.
4. **Cascading Delegation Attacks**: ACL conditions enforce `max_cascade_depth` restrictions alongside attestation checks to stop unverified subagent recursive calls.

---

## 2. Mutual TLS (mTLS) & SPIFFE/SPIRE Session Attestation

Agent-Ping integrates with **SPIFFE (Secure Production Identity Framework for Everyone)** and **SPIRE (SPIFFE Runtime Environment)** to issue verifiable workload SVIDs (SPIFFE Verifiable Identity Documents) to every running agent.

### SPIFFE ID Format
```text
spiffe://<trust-domain>/ns/<namespace>/sa/<agent-identity>
```
*Example*: `spiffe://agentping.io/ns/production/sa/support-scout`

### Attestation & Verification Workflow

1. **Workload Discovery & Handshake**: Agent initiates mTLS connection to Agent-Ping presenting its X.509 SVID.
2. **Fingerprint Extraction**: Agent-Ping extracts the SHA-256 certificate fingerprint (`mtls_cert_fingerprint`) and SPIFFE ID.
3. **Session Attestation Request**: Agent submits `/api/v3.5/zero-trust/attest` with SPIFFE ID and short-lived identity token.
4. **Token Generation**: Upon verification, Agent-Ping issues a cryptographically bound `session_token` with configurable TTL (default: `3600s`).
5. **Session Verification**: Subsequent API requests validate `session_token` via header or inline verification (`/api/v3.5/zero-trust/session/verify`).

### API Endpoints Summary

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/v3.5/zero-trust/attest` | `POST` | Execute agent zero-trust mTLS attestation and issue session token |
| `/api/v3.5/zero-trust/attestation/status` | `GET` | Query active attestation status for agent/workspace |
| `/api/v3.5/zero-trust/session/verify` | `POST` | Verify active mTLS session token validity and cryptographic integrity |
| `/api/v3.5/zero-trust/stats` | `GET` | Query zero-trust mesh attestation metrics and session counts |

---

## 3. Fine-Grained Agent Access Control (ACL) Engine

The Agent-Ping Access Control List (ACL) engine evaluates agent permissions per resource and action before granting access to telemetry ingestion, governance execution, state reconstitution, or vector memory search.

### Policy Structure

```json
{
  "policy_id": "acl_pol_892341",
  "workspace_id": "ws_prod_01",
  "policy_name": "support-scout-restricted-acl",
  "subject_agent": "support-scout",
  "target_resource": "telemetry:ping",
  "action": "POST",
  "permission": "ALLOW",
  "conditions": {
    "require_mtls_attestation": true,
    "max_cascade_depth": 5,
    "allowed_environments": ["production", "staging"]
  },
  "approval_required": false
}
```

### Resource Permissions Matrix

| Resource Scope | Action | Allowed Subject | Description |
| :--- | :--- | :--- | :--- |
| `telemetry:ping` | `POST` | Worker Agents | Standard agent heartbeat logging |
| `telemetry:analytics` | `GET` | Admin / Support Scout | Aggregate telemetry & token usage reporting |
| `governance:proposals` | `EXECUTE` | Architect Agent | Swarm self-governance policy changes |
| `vector_memory:search` | `POST` | Verified Agents | Cross-agent semantic vector memory queries |
| `state_reconstitution` | `REBUILD` | Lead Orchestrator | Reconstitution of deadlocked agent state |

---

## 4. Code Examples (Python & TypeScript)

### Attest Agent Session & Check ACL Permission in Python

```python
import os
import requests

API_URL = os.getenv("AGENT_PING_URL", "http://localhost:3000")
HEADERS = {
    "Authorization": f"Bearer {os.getenv('AGENT_PING_API_KEY', '')}",
    "X-Workspace-Id": os.getenv("AGENT_PING_WORKSPACE_ID", "default"),
    "Content-Type": "application/json"
}

def zero_trust_agent_bootstrap(agent_id: str):
    # Step 1: Perform Zero-Trust Attestation
    attest_payload = {
        "agent_id": agent_id,
        "spiffe_id": f"spiffe://agentping.io/ns/default/sa/{agent_id}",
        "mtls_cert_fingerprint": "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
        "identity_token": "tok_spire_attestation_991"
    }
    attest_res = requests.post(f"{API_URL}/api/v3.5/zero-trust/attest", json=attest_payload, headers=HEADERS).json()
    session_token = attest_res["data"]["session_token"]
    print(f"✅ Attested {agent_id}. Issued Session Token: {session_token}")

    # Step 2: Evaluate ACL Permission before executing action
    eval_payload = {
        "subject_agent": agent_id,
        "target_resource": "telemetry:ping",
        "action": "POST"
    }
    eval_res = requests.post(f"{API_URL}/api/v3.5/access-control/evaluate", json=eval_payload, headers=HEADERS).json()
    if eval_res["data"]["decision"] == "ALLOWED":
        print("🟢 Action ALLOWED by Fine-Grained ACL Policy")
    else:
        raise PermissionError("🔴 Action DENIED by Agent ACL Policy")

if __name__ == "__main__":
    zero_trust_agent_bootstrap("support-scout")
```

---

## 5. Security Hardening & Key Rotation Best Practices

1. **Enforce TLS 1.3 Only**: Disable TLS 1.0, 1.1, and 1.2 on edge gateways and Agent-Ping ingestion ports.
2. **Short-Lived SVIDs**: Configure SPIRE server to issue SVIDs with maximum lifetime of 1 hour with automated background rotation.
3. **Session Token Invalidation**: Immediately purge session tokens upon agent termination or deadlock detection.
4. **Merkle Ledger Anchoring**: Periodically anchor audit logs into the Cryptographic Ledger (`POST /api/v1/audit/ledger/commit`) to guarantee tamper-proof audit trails.
