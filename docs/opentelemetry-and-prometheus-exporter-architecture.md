# Agent-Ping v1.6.0 Architecture Specification
## OpenTelemetry (OTLP) Trace Ingestion & Prometheus Metrics Exporter Engine

### Overview
Agent-Ping v1.6.0 introduces native support for **OpenTelemetry (OTLP) JSON Trace Ingestion** and a **Prometheus Exposition Metrics Gateway**. This allows multi-agent frameworks (CrewAI, Paperclip, LangGraph, AutoGen) and infrastructure monitoring tools (Prometheus, Grafana, Datadog, Dynatrace) to seamlessly stream execution telemetry, LLM token usage, USD cost metrics, and system performance without requiring custom adapter logic.

---

## 1. OpenTelemetry (OTLP) Ingestion Endpoint (`POST /api/v1/otlp/v1/traces`)

Agent-Ping accepts standard OTLP JSON trace export payloads via HTTP POST at `/api/v1/otlp/v1/traces` (and `/otlp/v1/traces`).

### Payload Schema
```json
{
  "resourceSpans": [
    {
      "resource": {
        "attributes": [
          { "key": "workspace.id", "value": { "stringValue": "production_workspace" } },
          { "key": "agent.id", "value": { "stringValue": "code-analyst-agent" } },
          { "key": "service.name", "value": { "stringValue": "agent-ping-service" } }
        ]
      },
      "scopeSpans": [
        {
          "scope": { "name": "agent-ping-otlp-exporter", "version": "1.6.0" },
          "spans": [
            {
              "traceId": "4bf92f3577b34da6a3ce929d0e0e4736",
              "spanId": "00f067aa0ba902b7",
              "name": "llm.completion",
              "kind": 1,
              "startTimeUnixNano": "1690000000000000000",
              "endTimeUnixNano": "1690000000150000000",
              "attributes": [
                { "key": "llm.model", "value": { "stringValue": "gpt-4o" } },
                { "key": "llm.prompt_tokens", "value": { "intValue": 1500 } },
                { "key": "llm.completion_tokens", "value": { "intValue": 500 } },
                { "key": "task.id", "value": { "stringValue": "task_audit_99" } }
              ]
            }
          ]
        }
      ]
    }
  ]
}
```

### OTLP Processing Engine Logic
1. **Attribute Extraction**: Merges resource-level attributes and span-level attributes.
2. **Workspace & Agent Resolution**: Resolves `workspace.id` (falling back to header `X-Workspace-Id` or `'default'`) and `agent.id` (falling back to `service.name` or `'otlp-agent'`).
3. **Token & USD Cost Calculation**: Parses `llm.prompt_tokens` and `llm.completion_tokens`, computing total USD token cost via the `calculateTokenCost()` engine.
4. **Storage & Stream Broadcast**: Persists events to the active storage engine (PostgreSQL, SQLite, In-Memory) and broadcasts them over the sub-15ms WebSocket event gateway (`/ws/v1/telemetry`).
5. **Prometheus Metrics Increments**: Automatically updates Prometheus counters and histogram buckets.

---

## 2. Prometheus Exposition Gateway (`GET /metrics` & `GET /api/v1/metrics/prometheus`)

Agent-Ping exposes standard Prometheus text format metrics (`text/plain; version=0.0.4`) at `/metrics` and `/api/v1/metrics/prometheus`.

### Exported Metrics Dictionary

| Metric Name | Type | Description | Labels |
|---|---|---|---|
| `agent_ping_build_info` | Gauge | Version & service metadata | `version="1.6.0"`, `service="Agent-Ping"` |
| `agent_ping_process_memory_bytes` | Gauge | Process RSS, heap used, heap total in bytes | `type="rss\|heap_used\|heap_total"` |
| `agent_ping_active_websocket_connections` | Gauge | Live WebSocket subscribers per workspace | `workspace_id` |
| `agent_ping_requests_total` | Counter | Total heartbeats and OTLP spans processed | `workspace_id`, `agent_id`, `status`, `model` |
| `agent_ping_tokens_total` | Counter | Aggregated prompt & completion tokens | `workspace_id`, `agent_id`, `model`, `token_type="prompt\|completion"` |
| `agent_ping_usd_cost_total` | Counter | Total calculated LLM token cost in USD | `workspace_id`, `agent_id`, `model` |
| `agent_ping_latency_ms` | Histogram | Latency distribution buckets (10ms..10,000ms) | `le="10\|50\|100\|250\|500\|1000\|2500\|5000\|10000\|+Inf"` |

### Sample Prometheus Output
```prometheus
# HELP agent_ping_build_info Build and version metadata.
# TYPE agent_ping_build_info gauge
agent_ping_build_info{version="1.6.0",service="Agent-Ping"} 1

# HELP agent_ping_requests_total Total number of telemetry heartbeats and OTLP spans processed.
# TYPE agent_ping_requests_total counter
agent_ping_requests_total{workspace_id="ws_default",agent_id="scout-agent",status="RUNNING",model="gpt-4o"} 142

# HELP agent_ping_tokens_total Total tokens processed by workspace, agent, model, and token type.
# TYPE agent_ping_tokens_total counter
agent_ping_tokens_total{workspace_id="ws_default",agent_id="scout-agent",model="gpt-4o",token_type="prompt"} 142000
agent_ping_tokens_total{workspace_id="ws_default",agent_id="scout-agent",model="gpt-4o",token_type="completion"} 42600

# HELP agent_ping_usd_cost_total Total calculated token cost in USD.
# TYPE agent_ping_usd_cost_total counter
agent_ping_usd_cost_total{workspace_id="ws_default",agent_id="scout-agent",model="gpt-4o"} 0.781000
```

---

## 3. Node.js & Python SDK OTLP Methods

### Node.js / TypeScript SDK (`src/client/index.js`)
```javascript
const { AgentPingClient } = require('agent-ping');
const client = new AgentPingClient({ baseUrl: 'http://localhost:3000', workspaceId: 'ws_prod' });

// Create OTLP span payload
const spanPayload = client.createOtlpSpan({
  agentId: 'code-reviewer-01',
  model: 'openrouter/anthropic/claude-3.5-sonnet',
  promptTokens: 2500,
  completionTokens: 800,
  latencyMs: 180
});

// Send OTLP trace payload
await client.sendOtlpTrace(spanPayload);
```

### Python SDK (`src/client/agent_ping_sdk.py`)
```python
from agent_ping_sdk import AgentPingClient, AsyncAgentPingClient

client = AgentPingClient(base_url="http://localhost:3000", workspace_id="ws_prod")

# Create OTLP span payload
span_payload = client.create_otlp_span(
    agent_id="data-pipeline-agent",
    model="gpt-4o",
    prompt_tokens=4000,
    completion_tokens=1200,
    latency_ms=310
)

# Send OTLP trace
res = client.send_otlp_trace(span_payload)
```
