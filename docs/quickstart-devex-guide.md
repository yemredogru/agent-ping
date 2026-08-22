# Agent-Ping Quickstart & Developer Experience (DevEx) Guide

Welcome to Agent-Ping! This guide provides copy-pasteable code snippets in cURL, Python, TypeScript, and wscat to quickly integrate your multi-agent architecture with Agent-Ping v1.5.0 HTTP APIs, Multi-DB Storage Query Endpoints, and Real-Time WebSocket Telemetry Streams.

---

## Workspace Partitioning & Environment Configuration

Agent-Ping supports multi-tenant workspace isolation using the `X-Workspace-Id` HTTP header or body fields for HTTP endpoints, and the `workspace_id` URL query parameter for WebSocket connections.

Set environment variables:
```bash
export AGENT_PING_URL="http://localhost:3000"
export AGENT_PING_WS_URL="ws://localhost:3000"
export AGENT_PING_WORKSPACE_ID="ws_prod_01"
export AGENT_PING_API_KEY="your_api_bearer_token"

# Multi-DB Storage Engine Configuration (v1.5.0)
# Options: memory (default), sqlite, postgres
export STORAGE_ENGINE="sqlite"
export SQLITE_DB_PATH="./data/agent_ping.db"  # Used when STORAGE_ENGINE=sqlite
export DATABASE_URL="postgresql://postgres:postgres@localhost:5432/agent_ping" # Used when STORAGE_ENGINE=postgres
```

### Multi-DB Storage Engine Overview (v1.5.0)

Agent-Ping v1.5.0 introduces a pluggable **Multi-DB Storage Adapter Architecture**:
* **`memory`** (Default): Fast, zero-dependency in-memory store. Ideal for unit tests and local development.
* **`sqlite`**: Embedded persistent storage backed by `better-sqlite3` or `sqlite3` with automated schema creation and in-memory fallback.
* **`postgres`**: Production-grade relational database backend supporting `pg` pool connections, indexes, and long-term telemetry retention.

---

## HTTP Endpoint Code Examples

### 1. Send Agent Heartbeat & LLM Token Usage with Guardrails (`POST /api/log/ping`)

#### cURL
```bash
curl -X POST "$AGENT_PING_URL/api/log/ping" \
  -H "Authorization: Bearer $AGENT_PING_API_KEY" \
  -H "X-Workspace-Id: $AGENT_PING_WORKSPACE_ID" \
  -H "Content-Type: application/json" \
  -d '{
    "agent_name": "support-scout",
    "task_id": "scout-task-102",
    "status": "RUNNING",
    "model": "openrouter/anthropic/claude-3.5-sonnet",
    "prompt_tokens": 1250,
    "completion_tokens": 420,
    "workspace_id": "'"$AGENT_PING_WORKSPACE_ID"'",
    "guardrails": {
      "max_usd_budget": 2.50,
      "max_consecutive_loops": 3,
      "last_output_snippet": "Executing web search query for LLM latency..."
    }
  }'
```

#### Python
```python
import os
import sys
import requests

url = f"{os.getenv('AGENT_PING_URL', 'http://localhost:3000')}/api/log/ping"
headers = {
    "Authorization": f"Bearer {os.getenv('AGENT_PING_API_KEY')}",
    "X-Workspace-Id": os.getenv("AGENT_PING_WORKSPACE_ID", "default"),
    "Content-Type": "application/json"
}
payload = {
    "agent_name": "support-scout",
    "task_id": "scout-task-102",
    "status": "RUNNING",
    "model": "openrouter/anthropic/claude-3.5-sonnet",
    "prompt_tokens": 1250,
    "completion_tokens": 420,
    "workspace_id": os.getenv("AGENT_PING_WORKSPACE_ID", "default"),
    "guardrails": {
        "max_usd_budget": 2.50,
        "max_consecutive_loops": 3,
        "last_output_snippet": "Executing web search query for LLM latency..."
    }
}

response = requests.post(url, json=payload, headers=headers)
data = response.json()
print("Response:", data)

# Handle Guardrail Engine Directives
if data.get("action") == "KILL_SIGNAL":
    violation = data.get("guardrail_status", {})
    print(f"[GUARDRAIL TRIGGERED] {violation.get('message')}")
    sys.exit(1)
```

#### TypeScript / Node.js
```typescript
import axios from 'axios';

const pingUrl = `${process.env.AGENT_PING_URL || 'http://localhost:3000'}/api/log/ping`;
const workspaceId = process.env.AGENT_PING_WORKSPACE_ID || 'default';

async function sendPing() {
  const response = await axios.post(
    pingUrl,
    {
      agent_name: 'support-scout',
      task_id: 'scout-task-102',
      status: 'RUNNING',
      model: 'openrouter/anthropic/claude-3.5-sonnet',
      prompt_tokens: 1250,
      completion_tokens: 420,
      workspace_id: workspaceId,
      guardrails: {
        max_usd_budget: 2.50,
        max_consecutive_loops: 3,
        last_output_snippet: 'Executing web search query for LLM latency...'
      }
    },
    {
      headers: {
        'Authorization': `Bearer ${process.env.AGENT_PING_API_KEY}`,
        'X-Workspace-Id': workspaceId
      }
    }
  );

  console.log('Ping log response:', response.data);

  // Check action directive returned by Guardrails Engine
  if (response.data.action === 'KILL_SIGNAL') {
    const details = response.data.guardrail_status;
    console.error(`[KILL SIGNAL RECEIVED] ${details?.message}`);
    process.exit(1);
  }
}
```

---

### 2. Log Task Completion or Error (`POST /api/log/status`)

#### cURL
```bash
curl -X POST "$AGENT_PING_URL/api/log/status" \
  -H "Authorization: Bearer $AGENT_PING_API_KEY" \
  -H "X-Workspace-Id: $AGENT_PING_WORKSPACE_ID" \
  -H "Content-Type: application/json" \
  -d '{
    "agent_name": "support-scout",
    "task_id": "scout-task-102",
    "status": "PASSIVE",
    "duration_seconds": 18.4,
    "error_message": null,
    "workspace_id": "'"$AGENT_PING_WORKSPACE_ID"'"
  }'
```

---

### 3. Get System Status & Live Agents (`GET /api/status`)

#### cURL
```bash
curl -s -H "X-Workspace-Id: $AGENT_PING_WORKSPACE_ID" \
  -H "Authorization: Bearer $AGENT_PING_API_KEY" \
  "$AGENT_PING_URL/api/status"
```

---

### 4. Fetch Token & Cost Analytics (`GET /api/tokens/summary`)

#### cURL
```bash
curl -s -H "X-Workspace-Id: $AGENT_PING_WORKSPACE_ID" \
  -H "Authorization: Bearer $AGENT_PING_API_KEY" \
  "$AGENT_PING_URL/api/tokens/summary?timeframe=24h"
```

---

### 5. REST Stream Management Endpoints (v1.4.0)

#### Get Stream Statistics (`GET /api/v1/telemetry/stream/stats`)
```bash
curl -s "$AGENT_PING_URL/api/v1/telemetry/stream/stats"
```

#### List Active Stream Channels (`GET /api/v1/telemetry/stream/channels`)
```bash
curl -s "$AGENT_PING_URL/api/v1/telemetry/stream/channels"
```

#### Broadcast Custom Telemetry Event (`POST /api/v1/telemetry/broadcast`)
```bash
curl -X POST "$AGENT_PING_URL/api/v1/telemetry/broadcast" \
  -H "X-Workspace-Id: $AGENT_PING_WORKSPACE_ID" \
  -H "Content-Type: application/json" \
  -d '{
    "workspace_id": "ws_prod_01",
    "event_type": "LOG_STREAM",
    "agent_id": "support-scout",
    "message": "Custom pipeline step started",
    "data": { "step": 3 }
  }'
```

---

### 6. Multi-DB Storage Query Endpoints & SDK Integration (v1.5.0)

Retrieve historical telemetry events and heartbeat pings from the active storage adapter engine (`memory`, `sqlite`, or `postgres`).

#### cURL: Query Historical Telemetry Events (`GET /api/v1/telemetry/events`)
```bash
curl -s -H "X-Workspace-Id: $AGENT_PING_WORKSPACE_ID" \
  "$AGENT_PING_URL/api/v1/telemetry/events?limit=10&event_type=TOKEN_STREAM"
```

#### cURL: Query Stored Heartbeat Pings (`GET /api/v1/telemetry/pings`)
```bash
curl -s -H "X-Workspace-Id: $AGENT_PING_WORKSPACE_ID" \
  "$AGENT_PING_URL/api/v1/telemetry/pings?limit=10&agent_name=support-scout"
```

#### Python SDK: Query Events & Pings (`AgentPingClient` / `AsyncAgentPingClient`)
```python
from agent_ping.sdk import AgentPingClient, AsyncAgentPingClient

# Synchronous SDK Usage
client = AgentPingClient(base_url="http://localhost:3000", workspace_id="ws_prod_01")

# Fetch recent telemetry events filtered by event type
events_res = client.get_events(limit=10, event_type="TOKEN_STREAM")
print(f"Active Engine: {events_res.get('engine')} | Events Count: {events_res.get('count')}")
for event in events_res.get("data", []):
    print(f"  Event ID: {event['event_id']} | Type: {event['event_type']} | Agent: {event['agent_id']}")

# Fetch historical pings for a specific agent
pings_res = client.get_pings(limit=10, agent_name="support-scout")
print(f"Active Engine: {pings_res.get('engine')} | Pings Count: {pings_res.get('count')}")

# Asynchronous SDK Usage
async def fetch_history_async():
    async_client = AsyncAgentPingClient(base_url="http://localhost:3000", workspace_id="ws_prod_01")
    events = await async_client.get_events(limit=5)
    print("Async Events:", events)
```

#### Node.js / TypeScript SDK: Query Events & Pings (`AgentPingClient`)
```typescript
import { AgentPingClient } from 'agent-ping/client';

const client = new AgentPingClient({
  baseUrl: 'http://localhost:3000',
  workspaceId: 'ws_prod_01'
});

async function queryStorage() {
  // Query telemetry events
  const events = await client.getEvents({ limit: 10, event_type: 'TOKEN_STREAM' });
  console.log(`Active Engine: ${events.engine} | Found ${events.count} events`);

  // Query heartbeat pings
  const pings = await client.getPings({ limit: 10, agent_name: 'support-scout' });
  console.log(`Active Engine: ${pings.engine} | Found ${pings.count} pings`);
}

queryStorage().catch(console.error);
```

---

## Interactive WebSocket Telemetry Streaming Guides (v1.5.0)

Agent-Ping v1.5.0 provides a real-time **WebSocket Telemetry Gateway** at `/ws/v1/telemetry`, delivering sub-15ms streaming LLM metrics, circuit breaker alerts, heartbeats, and system logs.

### Query Parameters

| Parameter | Type | Required | Description | Example |
|---|---|---|---|---|
| `workspace_id` | `string` | **Yes** | Partition key for multi-tenant workspace isolation | `ws_prod_01` |
| `agent_id` | `string` | No | Optional filter to stream events for a single reporting agent | `support-scout` |
| `event_types` | `string` | No | Comma-separated event types (`TOKEN_STREAM`, `GUARDRAIL_ALERT`, `LOG_STREAM`) | `TOKEN_STREAM,GUARDRAIL_ALERT` |

---

### 1. Interactive CLI Stream Testing with `wscat`

#### Step 1: Connect to WebSocket Gateway
```bash
wscat -c "ws://localhost:3000/ws/v1/telemetry?workspace_id=ws_prod_01&event_types=TOKEN_STREAM,GUARDRAIL_ALERT"
```

#### Step 2: Receive Immediate Connection Acknowledgement (`SYSTEM_ACK`)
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
      "event_types": ["TOKEN_STREAM", "GUARDRAIL_ALERT"]
    }
  }
}
```

#### Step 3: Send Heartbeat Ping Frame (`PING`)
```json
{"action": "PING", "timestamp": "2026-08-20T20:00:01.000Z"}
```
Server Response:
```json
{"event_type": "PONG", "timestamp": "2026-08-20T20:00:01.002Z"}
```

#### Step 4: Dynamically Update Subscription Filters (`UPDATE_FILTERS`)
```json
{"action": "UPDATE_FILTERS", "agent_id": "support-scout", "event_types": ["TOKEN_STREAM", "GUARDRAIL_ALERT"]}
```
Server Response:
```json
{
  "event_type": "FILTER_UPDATED",
  "status": "OK",
  "active_filters": {
    "agent_id": "support-scout",
    "event_types": ["TOKEN_STREAM", "GUARDRAIL_ALERT"]
  }
}
```

---

### 2. Interactive Python WebSocket Stream Client

```python
import asyncio
import json
import logging
from agent_ping.client import AgentPingAsyncWebSocketClient

logging.basicConfig(level=logging.INFO)

async def handle_telemetry(frame):
    event_type = frame.get("event_type")
    
    if event_type == "SYSTEM_ACK":
        print(f"✅ [SYSTEM_ACK] Connected! Session ID: {frame.get('session_id')}, Version: {frame.get('server_version')}")
    elif event_type == "TOKEN_STREAM":
        metrics = frame.get("metrics", {})
        print(f"📊 [TOKEN_STREAM] Agent: {frame.get('agent_id')} | Model: {metrics.get('model')} | Cost: ${metrics.get('total_cost_usd'):.6f}")
    elif event_type == "GUARDRAIL_ALERT":
        violation = frame.get("violation", {})
        print(f"🚨 [GUARDRAIL_ALERT] Severity: {frame.get('severity')} | Violation: {violation.get('type')} - {violation.get('message')}")
    elif event_type == "PONG":
        print("🏓 [PONG] Server heartbeat response received.")
    elif event_type == "FILTER_UPDATED":
        print(f"⚙️ [FILTER_UPDATED] Active filters updated: {frame.get('active_filters')}")
    elif event_type == "ERROR":
        print(f"❌ [ERROR] Code: {frame.get('code')}, Message: {frame.get('message')}")

async def main():
    client = AgentPingAsyncWebSocketClient(
        server_url="ws://localhost:3000",
        workspace_id="ws_prod_01",
        event_types=["TOKEN_STREAM", "GUARDRAIL_ALERT"],
        on_telemetry=handle_telemetry
    )
    
    # Connect and begin listening
    await client.connect_and_listen()

if __name__ == "__main__":
    asyncio.run(main())
```

---

### 3. Interactive TypeScript / Node.js WebSocket Stream Client

```typescript
import AgentPingWebSocketClient from 'agent-ping/client';

const client = new AgentPingWebSocketClient({
  serverUrl: 'ws://localhost:3000',
  workspaceId: 'ws_prod_01',
  eventTypes: ['TOKEN_STREAM', 'GUARDRAIL_ALERT', 'LOG_STREAM'],
  autoReconnect: true
});

client.on('ack', (ack) => {
  console.log(`[WebSocket] Connected to session ${ack.session_id} (Server v${ack.server_version})`);
});

client.on('token_stream', (frame) => {
  console.log(`[Token Stream] Agent: ${frame.agent_id} | Tokens: ${frame.metrics.total_tokens} | Cost: $${frame.metrics.total_cost_usd}`);
});

client.on('guardrail_alert', (alert) => {
  console.error(`🚨 [Guardrail Alert] Severity: ${alert.severity} | Violation: ${alert.violation.type} - ${alert.violation.message}`);
});

client.on('pong', (pong) => {
  console.log(`🏓 [Pong] Heartbeat pong received at ${pong.timestamp}`);
});

client.on('filter_updated', (res) => {
  console.log(`⚙️ [Filter Updated] Filters now active:`, res.active_filters);
});

client.on('error_frame', (err) => {
  console.error(`❌ [Error Frame] ${err.code}: ${err.message}`);
});

client.on('disconnected', ({ code, reason }) => {
  console.warn(`[WebSocket] Disconnected (${code}): ${reason}`);
});

client.connect();
```

---

## Streaming Filter Event Taxonomy & Subscriptions Reference

### 1. Architectural & Database Subscription Taxonomy (`v1.4.0_websocket_subscriptions_schema.sql`)

1. **`telemetry_stream_channels`**:
   Configures active stream channels and capacity limits per workspace (`workspace_id`, `max_subscribers`, `event_types`).
2. **`telemetry_events`**:
   Partitioned audit log storing all ingested and broadcasted telemetry frames.
3. **`telemetry_subscriber_sessions`**:
   Tracks live active WebSocket client connections, cluster nodes (`node_id`), and active subscriber filters (`agent_filter`, `event_types`).
4. **`notify_telemetry_event_trigger`**:
   PostgreSQL `AFTER INSERT` trigger on `telemetry_events` executing `pg_notify('agentping_telemetry_channel', payload)` for zero-latency distribution.
5. **Redis Pub/Sub Bus**:
   Publishes events to workspace topic `agentping:telemetry:{workspace_id}`.

---

### 2. Server-to-Client Event Taxonomy

| Event Type | Direction | Summary | Key Payload Fields |
|---|---|---|---|
| `SYSTEM_ACK` | Server $\rightarrow$ Client | Sent immediately upon WebSocket connection establishment | `session_id`, `workspace_id`, `status`, `server_version`, `config` |
| `TOKEN_STREAM` | Server $\rightarrow$ Client | Sub-15ms LLM token usage and computed USD cost frame | `event_id`, `agent_id`, `task_id`, `status`, `metrics` (`model`, `prompt_tokens`, `completion_tokens`, `total_cost_usd`, `latency_ms`), `guardrails` |
| `GUARDRAIL_ALERT` | Server $\rightarrow$ Client | Real-time policy violation alert (`BUDGET_EXCEEDED`, `LOOP_DETECTED`, `CIRCUIT_OPEN`) | `event_id`, `agent_id`, `task_id`, `severity`, `violation` (`type`, `similarity_score`, `threshold`, `action`, `message`) |
| `LOG_STREAM` | Server $\rightarrow$ Client | Custom log messages and system broadcast frames | `event_id`, `agent_id`, `message`, `payload` |
| `PONG` | Server $\rightarrow$ Client | Response frame to client-initiated `PING` | `event_type`, `timestamp` |
| `FILTER_UPDATED` | Server $\rightarrow$ Client | Confirmation after `UPDATE_FILTERS` control frame execution | `event_type`, `status`, `active_filters` (`agent_id`, `event_types`) |
| `ERROR` | Server $\rightarrow$ Client | Malformed JSON or invalid control frame error frame | `event_type`, `code`, `message` |

---

### 3. Client-to-Server Control Frame Taxonomy

| Action | Direction | Summary | Example Frame Payload |
|---|---|---|---|
| `PING` | Client $\rightarrow$ Server | Manual client ping frame | `{"action": "PING", "timestamp": "2026-08-20T20:00:00Z"}` |
| `UPDATE_FILTERS` | Client $\rightarrow$ Server | Dynamically alter agent or event type filters for current session | `{"action": "UPDATE_FILTERS", "agent_id": "support-scout", "event_types": ["TOKEN_STREAM", "GUARDRAIL_ALERT"]}` |

---

### 4. Dynamic Filtering Rules & SLAs

- **Workspace Scope**: All stream traffic is strictly isolated by `workspace_id`.
- **Agent Filter**: If `agent_id` parameter is specified, frames for other agents in the workspace are filtered out. If set to `null`, receives frames for all agents.
- **Event Types Filter**: If `event_types` array is set (e.g. `["TOKEN_STREAM", "GUARDRAIL_ALERT"]`), only frames matching those event types are delivered.
- **SLA & Backpressure**: Target latency $< 15\text{ ms}$. Ping interval 30s; connection timeout 65s. Backpressure threshold 128 KB `bufferedAmount` to drop frames on slow clients.
