# Agent-Ping

> Real-time APM, Heartbeat Monitor, LLM Token Telemetry Server, Multi-DB Storage Engine, and WebSocket Observability Gateway for Autonomous Multi-Agent Systems.

Agent-Ping provides lightweight, high-performance telemetry monitoring, multi-tenant workspace partitioning, pluggable Multi-DB storage adapters (In-Memory, SQLite, PostgreSQL), sub-15ms real-time WebSocket event streaming, and real-time LLM cost & guardrail analytics for CrewAI, Paperclip, LangGraph, AutoGen, and custom agentic frameworks.

---

## Key Features

* **Real-time Heartbeats & Status Monitoring**: Stream agent execution status, subtask progress, latency pings, and errors.
* **Pluggable Multi-DB Storage Adapter Engine (v1.5.0)**: Flexible persistence layer supporting In-Memory, SQLite, and PostgreSQL backends via `STORAGE_ENGINE` env configuration (`GET /api/v1/telemetry/events`, `GET /api/v1/telemetry/pings`).
* **Sub-15ms Real-Time WebSocket Telemetry Gateway**: Low-latency event streaming via `/ws/v1/telemetry` powered by Node.js `ws`, Redis Pub/Sub, and PostgreSQL `LISTEN / NOTIFY`.
* **LLM Token & USD Cost Analytics**: Automatic pricing aggregation across OpenAI, Anthropic, OpenRouter, and local models.
* **Real-Time Guardrails Policy Engine**: Synchronous Token Budget Caps ($ USD limits), ReAct Loop Detection (n-gram similarity), and Circuit Breakers.
* **Multi-Region Edge Mesh & PostgreSQL Sharding (v2.1.0)**: Distributed multi-region edge ingestion node mesh (`/api/v1/mesh/nodes`) and horizontal PostgreSQL storage sharding engine (`/api/v1/sharding/partitions`).
* **Framework Integration Recipes & Unified SDKs**: Drop-in recipes and SDKs for Python and Node.js / TypeScript.
* **Interactive OpenAPI 3.0 & AsyncAPI 2.6/3.0 Documentation**: Complete OpenAPI 3.0 and AsyncAPI 2.6/3.0 JSON/YAML specifications.

---

## Documentation Index

1. **[OpenAPI 3.0 Specification](docs/openapi.json)** | **[YAML Version](docs/openapi.yaml)**
2. **[AsyncAPI 2.6 Specification](docs/asyncapi.json)** | **[YAML Version](docs/asyncapi.yaml)**
3. **[AsyncAPI 3.0 Specification](docs/asyncapi-v3.json)** | **[YAML Version](docs/asyncapi-v3.yaml)**
4. **[v2.1.0 Release Notes](docs/v2.1.0-release-notes.md)** | **[v2.1.0 SRE Report](docs/v2.1.0-sre-infrastructure-and-sharded-postgres-report.md)**
5. **[Framework Integration Recipes (CrewAI, Paperclip, LangGraph, AutoGen)](docs/framework-integrations.md)**
6. **[WebSocket Telemetry Streaming Architecture & Spec](docs/websocket-telemetry-streaming-architecture.md)**
7. **[Quickstart & DevEx Guide](docs/quickstart-devex-guide.md)**
8. **[Error Codes & Troubleshooting Reference](docs/troubleshooting-and-error-codes.md)**

---

## Multi-DB Storage Queries (v1.5.0 SDK Examples)

### Python SDK (`agent_ping.sdk`)
```python
from agent_ping.sdk import AgentPingClient

client = AgentPingClient(base_url="http://localhost:3000", workspace_id="ws_prod_01")

# Query stored historical events from active database engine
events = client.get_events(limit=10, event_type="TOKEN_STREAM")
print(f"Active Storage Engine: {events['engine']} | Events count: {events['count']}")

# Query stored heartbeat pings
pings = client.get_pings(limit=10, agent_name="support-scout")
print(f"Active Storage Engine: {pings['engine']} | Pings count: {pings['count']}")
```

### Node.js / TypeScript SDK (`agent-ping/client`)
```javascript
const { AgentPingClient } = require('agent-ping/client');

const client = new AgentPingClient({
  baseUrl: 'http://localhost:3000',
  workspaceId: 'ws_prod_01'
});

async function main() {
  const events = await client.getEvents({ limit: 10, event_type: 'TOKEN_STREAM' });
  const pings = await client.getPings({ limit: 10, agent_name: 'support-scout' });
  console.log(`Active Engine: ${events.engine} | Events: ${events.count} | Pings: ${pings.count}`);
}

main().catch(console.error);
```

---

## 3-Line CrewAI Integration

```python
from agent_ping import AgentPingHook
from crewai import Crew

ping_hook = AgentPingHook(server_url="http://localhost:3000", workspace_id="ws_prod_01")
crew = Crew(agents=[researcher], tasks=[task], step_callback=ping_hook.on_step)
crew.kickoff()
```

---

## Live WebSocket Telemetry Streaming (v1.5.0)

### Python Async Client
```python
import asyncio
from agent_ping.client import AgentPingAsyncWebSocketClient

async def main():
    client = AgentPingAsyncWebSocketClient(
        server_url="ws://localhost:3000",
        workspace_id="ws_prod_01",
        event_types=["TOKEN_STREAM", "GUARDRAIL_ALERT"],
        on_telemetry=lambda frame: print(f"[{frame['agent_id']}] {frame['event_type']}:", frame)
    )
    await client.connect_and_listen()

asyncio.run(main())
```

### Node.js / JavaScript Client
```javascript
const AgentPingWebSocketClient = require('agent-ping/client');

const client = new AgentPingWebSocketClient({
  serverUrl: 'ws://localhost:3000',
  workspaceId: 'ws_prod_01',
  eventTypes: ['TOKEN_STREAM', 'GUARDRAIL_ALERT']
});

client.on('token_stream', (frame) => {
  console.log(`[${frame.agent_id}] Spent $${frame.metrics.total_cost_usd}`);
});

client.connect();
```

---

## Send a Heartbeat Ping (cURL)

```bash
curl -X POST "http://localhost:3000/api/log/ping" \
  -H "X-Workspace-Id: ws_prod_01" \
  -H "Content-Type: application/json" \
  -d '{
    "agent_name": "support-scout",
    "task_id": "task_102",
    "status": "RUNNING",
    "model": "openrouter/anthropic/claude-3.5-sonnet",
    "prompt_tokens": 1250,
    "completion_tokens": 420
  }'
```

---

## License

MIT License (c) Agent-Ping Team

