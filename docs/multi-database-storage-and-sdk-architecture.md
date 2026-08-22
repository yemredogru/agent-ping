# Agent-Ping v1.5.0 Architecture: Multi-Database Storage Adapter & Dual-Language SDK Packages

## Executive Overview
Agent-Ping v1.5.0 introduces a modular **Multi-Database Storage Adapter Layer** and official **Dual-Language SDK Packages (Python & Node.js/TypeScript)** for enterprise multi-agent telemetry collection, storage, and real-time streaming.

---

## 1. Multi-Database Storage Adapter Layer (`src/db/storage_adapter.js`)

The storage adapter provides a unified persistence abstraction supporting three distinct storage engines:

| Storage Engine | Environment Config | Use Case | Performance & Resilience |
|---|---|---|---|
| **PostgreSQL** | `AGENT_PING_DB_ENGINE=postgres` | Enterprise Production | High durability, relational indexing, PG LISTEN/NOTIFY |
| **SQLite** | `AGENT_PING_DB_ENGINE=sqlite` | Lightweight / Single-Host | File-backed or embedded memory storage, zero setup |
| **In-Memory** | `AGENT_PING_DB_ENGINE=memory` | Micro-services & Unit Tests | Zero-dependency ring buffer (1000 events/workspace) |

### Unified API Methods
- `saveTelemetry(workspaceId, telemetryEvent)`: Persists event using the active engine with automatic fallback.
- `getTelemetryEvents(workspaceId, options)`: Queries events ordered by timestamp.
- `getMetricsSummary(workspaceId)`: Computes token counts and USD costs across historical events.
- `clear(workspaceId)`: Clears workspace telemetry store.

---

## 2. Node.js & TypeScript SDK (`src/client/index.js`, `src/client/index.d.ts`)

### Installation & Quickstart
```javascript
const { AgentPingClient } = require('agent-ping');

const client = new AgentPingClient({
  serverUrl: 'http://localhost:3000',
  workspaceId: 'ws_prod_01'
});

// Ingest telemetry ping
await client.ping({
  agent_name: 'architect-agent',
  task_id: 'task-101',
  status: 'COMPLETED',
  model: 'gpt-4o',
  prompt_tokens: 1200,
  completion_tokens: 450
});

// Subscribe to real-time WebSocket telemetry stream
const wsClient = client.createWebSocketClient();
wsClient.on('telemetry', (event) => {
  console.log('Streamed event:', event);
});
wsClient.connect();
```

---

## 3. Python SDK (`src/client/agent_ping_sdk.py`, `src/client/__init__.py`)

### Quickstart
```python
from agent_ping import AgentPingClient, subscribe_telemetry_stream

client = AgentPingClient(server_url="http://localhost:3000", workspace_id="ws_prod_01")

# Report heartbeat / telemetry
client.ping(
    agent_name="python-agent",
    task_id="task-202",
    status="RUNNING",
    model="claude-3-5-sonnet",
    prompt_tokens=800,
    completion_tokens=300,
    latency_ms=250
)
```

---

## 4. Verification Test Matrix
All components are verified via `npm test` (`tests/run_tests.js`):
- ✅ Token USD Pricing Accuracy
- ✅ Storage Adapter (PostgreSQL / SQLite / Memory)
- ✅ Node.js & Python SDK Interface Validation
- ✅ Live WebSocket Handshake & Token Broadcast
