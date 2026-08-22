# Agent-Ping Guardrails Specification: Token Budget Caps, Circuit Breakers & ReAct Loop Detection

## Executive Summary

As multi-agent autonomous frameworks (CrewAI, LangGraph, AutoGen, Paperclip) proliferate in production, operational risks such as **infinite ReAct loops**, **unbounded API token costs**, and **cascading service deadlocks** have become major bottlenecks.

This specification details the architecture for the **Agent-Ping Real-Time Guardrails Engine**, introducing synchronous policy evaluations, string-similarity loop detection, hard USD dollar budget caps, and dynamic circuit-breaker kill signals directly into the `/api/log/ping` ingestion pipeline.

---

## 1. Architectural Overview

```
                          ┌───────────────────────────┐
                          │ Autonomous Agent / SDK    │
                          └─────────────┬─────────────┘
                                        │
                       POST /api/log/ping (Heartbeat + Cost)
                                        │
                                        ▼
                          ┌───────────────────────────┐
                          │ Agent-Ping Ingestion API  │
                          └─────────────┬─────────────┘
                                        │
                       ┌────────────────┴────────────────┐
                       ▼                                 ▼
         ┌──────────────────────────┐      ┌──────────────────────────┐
         │ PostgreSQL Telemetry DB  │      │ Guardrails Policy Engine │
         └──────────────────────────┘      └────────────┬─────────────┘
                                                        │
                                    ┌───────────────────┼───────────────────┐
                                    ▼                   ▼                   ▼
                           ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
                           │ Budget Cap Rule │ │ Loop Detection  │ │ Circuit Breaker │
                           └────────┬────────┘ └────────┬────────┘ └────────┬────────┘
                                    └───────────────────┼───────────────────┘
                                                        │
                                                        ▼
                                           ┌─────────────────────────┐
                                           │ Action Decision Matrix  │
                                           │ (CONTINUE / KILL_SIGNAL)│
                                           └────────────┬────────────┘
                                                        │
                                    HTTP 200 OK Response Payload
                                    { "status": "ACK", "action": "KILL_SIGNAL" }
```

---

## 2. Guardrails Policy Engine Components

### A. Token USD Budget & Token Limit Guardrails
* **Configurable Parameters**: `max_usd_budget` (e.g. `$5.00`), `max_total_tokens` (e.g. `100,000`).
* **Evaluation Window**: Per Task ID, Per Agent Name, or Workspace Cumulative.
* **Mechanism**: On every ping, the Guardrails Engine sums historical usage for the given `task_id` + `workspace_id`. If `accumulated_usd + current_ping_usd > max_usd_budget`, the engine issues an immediate `KILL_SIGNAL`.

### B. String-Similarity ReAct Loop & Recursion Detection
* **Detection Methods**:
  1. **N-Gram Similarity Ratio**: Sliding window comparison of the last 3 execution outputs.
  2. **Exact Tool Recursion Counter**: Tracks repeated identical tool calls (e.g. 5 consecutive calls to `web_search` with identical parameters).
* **Threshold**: Similarity score > 0.85 across consecutive steps triggers `LOOP_DETECTED` and returns `KILL_SIGNAL`.

### C. Automated Circuit Breakers
* **Triggers**: Consecutive HTTP 5xx errors or latency pings exceeding 30,000ms.
* **State Machine**: `CLOSED` (Normal) -> `OPEN` (Tripped / Blocked) -> `HALF_OPEN` (Trial Recovery).
* **Signal**: Returns `PAUSE_CIRCUIT_OPEN` to prevent agent backpressure from overloading external providers.

---

## 3. Database Schema Extensions (PostgreSQL)

```sql
-- Guardrail Policies Definition Table
CREATE TABLE IF NOT EXISTS guardrail_policies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    policy_name VARCHAR(128) NOT NULL DEFAULT 'default_policy',
    max_usd_budget NUMERIC(10, 4) NOT NULL DEFAULT 5.0000,
    max_tokens_per_run INT NOT NULL DEFAULT 100000,
    max_consecutive_loops INT NOT NULL DEFAULT 3,
    loop_similarity_threshold NUMERIC(3, 2) NOT NULL DEFAULT 0.85,
    circuit_breaker_enabled BOOLEAN NOT NULL DEFAULT true,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Unique constraint ensuring single active policy per name within a workspace
CREATE UNIQUE INDEX IF NOT EXISTS idx_guardrail_policies_ws_name 
    ON guardrail_policies(workspace_id, policy_name) 
    WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_guardrail_policies_ws 
    ON guardrail_policies(workspace_id);

-- Guardrail Audit & Violation Logs
CREATE TABLE IF NOT EXISTS guardrail_violations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
    agent_name VARCHAR(128) NOT NULL,
    task_id VARCHAR(128) NOT NULL,
    violation_type VARCHAR(64) NOT NULL, -- BUDGET_EXCEEDED, LOOP_DETECTED, CIRCUIT_OPEN
    action_taken VARCHAR(32) NOT NULL,    -- KILL_SIGNAL, WARN, PAUSE
    details JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_guardrail_violations_task_ws_created 
    ON guardrail_violations(workspace_id, task_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_guardrail_violations_created 
    ON guardrail_violations(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_guardrail_violations_details_gin 
    ON guardrail_violations USING gin (details);

-- Synchronous budget accumulation covering index
CREATE INDEX IF NOT EXISTS idx_pings_ws_task_cost 
    ON pings(workspace_id, task_id, created_at DESC) 
    INCLUDE (usd_cost, prompt_tokens, completion_tokens);
```

---

## 4. Extended API Payloads & Contracts

### Request Payload (`POST /api/log/ping`)

```json
{
  "agent_name": "support-scout",
  "task_id": "scout-task-102",
  "status": "RUNNING",
  "model": "openrouter/anthropic/claude-3.5-sonnet",
  "prompt_tokens": 1250,
  "completion_tokens": 420,
  "workspace_id": "ws_prod_01",
  "guardrails": {
    "max_usd_budget": 2.50,
    "max_consecutive_loops": 3,
    "last_output_snippet": "Executing web search query for LLM latency..."
  }
}
```

### Response Payload (`HTTP 200 OK`)

```json
{
  "status": "ACK",
  "workspace_id": "ws_prod_01",
  "action": "KILL_SIGNAL",
  "guardrail_status": {
    "violation_detected": true,
    "violation_type": "BUDGET_EXCEEDED",
    "accumulated_cost_usd": 2.654,
    "max_usd_budget": 2.50,
    "message": "Task cost limit of $2.50 exceeded. Kill signal dispatched."
  }
}
```

---

## 5. Implementation Roadmap & Agent Handoffs

1. **Software Architect (`software-architect-agent`)**: Architecture design, OpenAPI spec updates, and core backend policy engine.
2. **Documentation Lead (`documentation-agent`)**: Update `openapi.json`, `openapi.yaml`, and framework quickstart snippets with `guardrails` field.
3. **DevOps Lead (`devops-agent`)**: Verify PostgreSQL schema migration script and performance under 1,000 pings/sec.
4. **Content Manager (`content-manager-agent`)**: Publish release notes and community guide on "Eliminating ReAct Loops & Unbounded LLM Spend".
