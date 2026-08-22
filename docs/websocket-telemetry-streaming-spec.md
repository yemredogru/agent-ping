# Agent-Ping v1.4.0 Real-Time WebSocket Telemetry Streaming Specification

> **Version**: 1.4.0  
> **Status**: APPROVED / IMPLEMENTED  
> **Author**: Technical Documentation & DevEx Lead (`docs-agent`)  
> **Target System**: Agent-Ping Telemetry & Multi-Agent Observability Server  

---

## Executive Summary

Agent-Ping v1.4.0 introduces the **Real-Time WebSocket Telemetry Streaming & Pub/Sub Specification**, providing live sub-15ms telemetry streaming, LLM token metrics, guardrail circuit breaker alerts, and system log distribution for multi-agent frameworks (CrewAI, Paperclip, LangGraph, AutoGen).

This specification covers the gateway protocols, database schema migrations, client subscription model, dynamic filtering rules, event taxonomy, and REST stream management APIs.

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

---

## 2. Subscriptions Database Schema (`v1.4.0_websocket_subscriptions_schema.sql`)

The streaming backend relies on three primary tables and a PostgreSQL `LISTEN / NOTIFY` trigger:

### 2.1. `telemetry_stream_channels` Table
Stores channel configuration and subscriber capacity per workspace.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `channel_id` | `VARCHAR(64)` | PRIMARY KEY | Unique identifier for stream channel |
| `workspace_id` | `VARCHAR(64)` | NOT NULL, UNIQUE INDEX | Multi-tenant workspace key |
| `channel_name` | `VARCHAR(128)` | NOT NULL | Redis pub/sub channel topic name |
| `max_subscribers` | `INTEGER` | DEFAULT 100 | Maximum concurrent WebSocket connections allowed |
| `event_types` | `text[]` | DEFAULT `{HEARTBEAT,TOKEN_STREAM,GUARDRAIL_ALERT,LOG_STREAM}` | Supported streaming event types |
| `is_active` | `BOOLEAN` | DEFAULT TRUE | Channel operational status |

### 2.2. `telemetry_events` Audit Log
Partitioned audit log storing all broadcasted telemetry frames.

| Column | Type | Description |
|---|---|---|
| `event_id` | `VARCHAR(64)` | PRIMARY KEY, unique frame ID |
| `workspace_id` | `VARCHAR(64)` | Multi-tenant workspace key |
| `agent_id` | `VARCHAR(128)` | Reporting agent identifier |
| `event_type` | `VARCHAR(32)` | Event taxonomy type (`TOKEN_STREAM`, `GUARDRAIL_ALERT`, etc.) |
| `task_id` | `VARCHAR(128)` | Active task execution run ID |
| `payload` | `JSONB` | Complete event payload data |
| `created_at` | `TIMESTAMPTZ` | Ingestion timestamp |

### 2.3. `telemetry_subscriber_sessions` Table
Tracks active WebSocket connection sessions across gateway cluster nodes.

| Column | Type | Description |
|---|---|---|
| `session_id` | `VARCHAR(64)` | PRIMARY KEY, session tracking key |
| `workspace_id` | `VARCHAR(64)` | Connected workspace partition |
| `node_id` | `VARCHAR(64)` | Gateway cluster node ID |
| `agent_filter` | `VARCHAR(128)` | Optional subscribed agent filter |
| `event_types` | `text[]` | Array of active subscribed event types |
| `remote_ip` | `VARCHAR(45)` | Client remote IP address |
| `connected_at` | `TIMESTAMPTZ` | Connection establishment time |
| `last_ping_at` | `TIMESTAMPTZ` | Last recorded heartbeat timestamp |

---

## 3. Streaming Event & Filter Taxonomy

### 3.1. Connection & Subscription Query Parameters

Clients connect to `/ws/v1/telemetry` with the following URL query parameters:

* `workspace_id` (required): Partition identifier (e.g. `ws_prod_01`).
* `agent_id` (optional): Filter events for a single agent (e.g. `support-scout`). If omitted, streams events for all agents in the workspace.
* `event_types` (optional): Comma-separated list of event types to receive (e.g. `TOKEN_STREAM,GUARDRAIL_ALERT`). Defaults to all events (`HEARTBEAT`, `TOKEN_STREAM`, `GUARDRAIL_ALERT`, `LOG_STREAM`).

### 3.2. Server-to-Client Event Taxonomy

| Event Type | Direction | Summary | Key Payload Fields |
|---|---|---|---|
| `SYSTEM_ACK` | Server $\rightarrow$ Client | Sent immediately upon WebSocket handshake success | `session_id`, `workspace_id`, `status`, `server_version`, `config` |
| `TOKEN_STREAM` | Server $\rightarrow$ Client | Real-time LLM token usage and computed USD cost | `event_id`, `agent_id`, `task_id`, `status`, `metrics` (`model`, `prompt_tokens`, `completion_tokens`, `total_cost_usd`, `latency_ms`) |
| `GUARDRAIL_ALERT` | Server $\rightarrow$ Client | Circuit breaker alert when policy limit is breached | `event_id`, `agent_id`, `severity`, `violation` (`type`, `similarity_score`, `threshold`, `action`, `message`) |
| `LOG_STREAM` | Server $\rightarrow$ Client | System logs and custom broadcasted messages | `event_id`, `agent_id`, `message`, `payload` |
| `PONG` | Server $\rightarrow$ Client | Response to client heartbeat ping frame | `timestamp` |
| `FILTER_UPDATED` | Server $\rightarrow$ Client | Confirmation after `UPDATE_FILTERS` control frame | `status`, `active_filters` |
| `ERROR` | Server $\rightarrow$ Client | Server error notification frame | `code`, `message` |

### 3.3. Client-to-Server Control Frame Taxonomy

| Action | Direction | Summary | Example Frame Payload |
|---|---|---|---|
| `PING` | Client $\rightarrow$ Server | Heartbeat ping frame to keep socket active | `{"action": "PING", "timestamp": "2026-08-20T20:00:00Z"}` |
| `UPDATE_FILTERS` | Client $\rightarrow$ Server | Dynamically alter agent or event type filters | `{"action": "UPDATE_FILTERS", "agent_id": "scout-01", "event_types": ["GUARDRAIL_ALERT"]}` |

---

## 4. Frame Schemas & Wire Protocol Examples

### 4.1. `SYSTEM_ACK` Frame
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

### 4.2. `TOKEN_STREAM` Frame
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
    "prompt_cost_usd": 0.00375,
    "completion_cost_usd": 0.0063,
    "total_cost_usd": 0.01005,
    "latency_ms": 450
  },
  "guardrails": {
    "action": "PASS",
    "reason": null
  }
}
```

### 4.3. `GUARDRAIL_ALERT` Frame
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

## 5. REST Stream Management Endpoints

Agent-Ping provides HTTP endpoints to query and manage active WebSocket streams:

1. `GET /api/v1/telemetry/stream/stats`: Returns active sessions and workspace subscriber counts.
2. `GET /api/v1/telemetry/stream/channels`: Returns active stream channels and their WebSocket endpoints.
3. `POST /api/v1/telemetry/broadcast`: Broadcasts custom message payloads to all WebSocket subscribers in a workspace.

---

## 6. SLAs & Backpressure Management

* **Target Latency**: $< 15 \text{ ms}$ end-to-end.
* **Ping / Timeout**: Server sends WS ping every 30 seconds. Inactive sockets without ping/pong for $>65 \text{ s}$ are closed.
* **Backpressure Threshold**: Sockets exceeding **128 KB** in `bufferedAmount` drop frames to preserve server memory.
