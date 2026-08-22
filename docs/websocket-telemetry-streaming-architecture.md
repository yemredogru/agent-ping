# Agent-Ping v1.4.0 Real-Time WebSocket Telemetry Streaming & Pub/Sub Architecture Specification

> **Version**: 1.4.0  
> **Status**: APPROVED / IMPLEMENTED  
> **Author**: Lead Software Architect & Principal Engineer (`software-architect`)  
> **Target System**: Agent-Ping Telemetry & Multi-Agent Observability Server  

---

## Executive Summary

Agent-Ping v1.4.0 introduces the **Real-Time WebSocket Telemetry Streaming & Pub/Sub Distribution Architecture**, enabling live, sub-15ms multi-agent execution tracing, token usage streaming, guardrail violation alerts, and system log distribution for multi-agent frameworks (CrewAI, Paperclip, LangGraph, AutoGen).

This architecture pairs a low-overhead Node.js `ws` WebSocket Gateway with a distributed **Redis Pub/Sub & PostgreSQL LISTEN/NOTIFY** event bus, enabling horizontal scaling across multiple server nodes while keeping workspace metrics strictly partitioned.

---

## 1. High-Level Architecture & Topology

```
                  +----------------------------------------------+
                  |  Multi-Agent Clients (CrewAI, LangGraph, etc) |
                  +-----------------------+----------------------+
                                          |
                              HTTP POST   |   WebSocket Stream
                           /api/log/ping  |   /ws/v1/telemetry
                                          v
                  +-----------------------+----------------------+
                  |        Agent-Ping Telemetry Gateway          |
                  |          (Express + Node.js ws)              |
                  +-----------------------+----------------------+
                                          |
                        +-----------------+-----------------+
                        |                                   |
                        v                                   v
             +--------------------+               +--------------------+
             |  Redis Pub/Sub     |               | PostgreSQL 16      |
             |  Distribution      |               | LISTEN / NOTIFY    |
             |  `agentping:ws:*`  |               | Trigger Events     |
             +---------+----------+               +---------+----------+
                       |                                    |
                       +------------------+-----------------+
                                          |
                                          v
                  +-----------------------+----------------------+
                  |   Live Multi-Agent Observability UI / SDKs    |
                  +----------------------------------------------+
```

### Key Architectural Layers

1. **Ingestion & Processing Layer**:
   - Accepts telemetry pings via `POST /api/log/ping` and calculates real-time USD token costs using the pricing calculator (`src/pricing/token_calculator.js`).
   - Evaluates token budget limits and string similarity (n-gram) loop breaker guardrails.
2. **Pub/Sub Distribution Layer**:
   - Publishes events to workspace-partitioned Redis channels (`agentping:telemetry:{workspace_id}`).
   - PostgreSQL LISTEN/NOTIFY trigger (`notify_telemetry_event_trigger`) captures direct DB mutations and forwards them to the event bus.
3. **WebSocket Gateway Layer**:
   - Manages active client connections at `/ws/v1/telemetry?workspace_id=...`.
   - Handles multi-tenant routing, client-side event filtering, frame validation, 30-second ping/pong heartbeats, and backpressure control.

---

## 2. Multi-Tenant Channel & Routing Model

All stream communication is workspace-isolated. Subscriptions are scoped using the `workspace_id` header or URL query parameter.

| Channel Pattern | Description | Access Model |
| :--- | :--- | :--- |
| `agentping:telemetry:{workspace_id}` | Main telemetry event bus for a workspace | Partitioned by `X-Workspace-Id` |
| `agentping:events:guardrail` | System-wide guardrail circuit breaker alerts | Operator / Admin scoped |
| `/ws/v1/telemetry` | WebSocket gateway endpoint | Query token / workspace authenticated |

---

## 3. Live Streaming Client Protocols & Frame Schemas

Clients connect to `ws://<host>:3000/ws/v1/telemetry?workspace_id={workspace_id}&agent_id={agent_id}&event_types=TOKEN_STREAM,GUARDRAIL_ALERT`

### 3.1. Connection Acknowledgement Frame (`SYSTEM_ACK`)

```json
{
  "event_type": "SYSTEM_ACK",
  "timestamp": "2026-08-20T20:00:00.000Z",
  "workspace_id": "ws_prod_01",
  "session_id": "sess_1724184000_abc123",
  "status": "CONNECTED",
  "server_version": "1.4.0",
  "config": {
    "ping_interval_ms": 30000,
    "filters": {
      "agent_id": null,
      "event_types": ["HEARTBEAT", "TOKEN_STREAM", "GUARDRAIL_ALERT", "LOG_STREAM"]
    }
  }
}
```

### 3.2. Token Usage & Cost Stream Frame (`TOKEN_STREAM`)

```json
{
  "event_id": "evt_1724184005_xy9876",
  "event_type": "TOKEN_STREAM",
  "timestamp": "2026-08-20T20:00:05.120Z",
  "workspace_id": "ws_prod_01",
  "agent_id": "support-scout",
  "agent_name": "support-scout",
  "task_id": "task_402",
  "status": "RUNNING",
  "metrics": {
    "model": "openrouter/anthropic/claude-3.5-sonnet",
    "prompt_tokens": 1250,
    "completion_tokens": 420,
    "total_tokens": 1670,
    "prompt_cost_usd": 0.003750,
    "completion_cost_usd": 0.006300,
    "total_cost_usd": 0.010050,
    "latency_ms": 450
  },
  "guardrails": {
    "action": "PASS",
    "reason": null
  }
}
```

### 3.3. Guardrail Circuit Breaker Alert Frame (`GUARDRAIL_ALERT`)

```json
{
  "event_id": "evt_1724184010_alert01",
  "event_type": "GUARDRAIL_ALERT",
  "timestamp": "2026-08-20T20:00:10.500Z",
  "workspace_id": "ws_prod_01",
  "agent_id": "looping-researcher",
  "task_id": "task_889",
  "severity": "CRITICAL",
  "violation": {
    "type": "REACT_LOOP_DETECTED",
    "similarity_score": 0.94,
    "threshold": 0.85,
    "action": "KILL_SIGNAL",
    "message": "ReAct repetitive thought loop detected. Terminating execution."
  }
}
```

---

## 4. Connection Lifecycle & Backpressure Handling

1. **Handshake & Auth**: The client establishes a WebSocket connection with valid query parameters (`workspace_id`).
2. **Heartbeat / Ping-Pong**: Server sends a WS ping frame every 30 seconds. Clients failing to respond with pong within 65 seconds are terminated to reclaim memory.
3. **Backpressure Policy**: If client socket `bufferedAmount` exceeds **128 KB** (2x max payload size), frames are dropped for that client and a backpressure warning is logged to prevent slow consumer bottlenecks.
4. **Auto-Reconnect**: Official client libraries (`src/client/websocket_client.js` & `src/client/websocket_client.py`) implement exponential backoff reconnection up to 30 seconds max delay.

---

## 5. Performance Benchmarks & SLA Targets

- **End-to-End Distribution Latency**: $< 15 \text{ ms}$ (Ingest $\rightarrow$ Redis Pub/Sub $\rightarrow$ WS Gateway $\rightarrow$ Client).
- **Connection Capacity**: Up to **50,000 concurrent WebSocket sessions** per 4-core, 8GB RAM cluster node.
- **Throughput**: $> 10,000 \text{ telemetry frames/sec}$ under horizontal scale.

---

## 6. Verification & Automated Test Coverage

- Unit tests in `tests/token_pricing.test.js` verify USD calculation accuracy across all model providers.
- Integration tests in `tests/websocket_telemetry.test.js` verify WebSocket handshake, multi-tenant isolation, event streaming, Pub/Sub distribution, and filter matching.
- API tests in `tests/telemetry_api.test.js` verify HTTP telemetry ingestion, stream stats, and broadcast endpoints.
