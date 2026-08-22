# Agent-Ping Error Codes & Troubleshooting Reference

This guide lists standard HTTP error codes, WebSocket streaming frame errors, and system failure modes returned by the Agent-Ping APM server along with root causes and step-by-step resolution paths.

---

## 1. Standard HTTP Error Codes Table

| Status Code | Error Code | Description | Primary Root Cause | Resolution Steps |
|---|---|---|---|---|
| **400** | `ERR_MISSING_FIELD` | Missing required parameters | Request payload lacks `agent_name`, `task_id`, or `status` | Ensure all mandatory fields are included in JSON body |
| **400** | `ERR_INVALID_WORKSPACE` | Invalid workspace ID format | Special characters or spaces in `workspace_id` header or body | Use alphanumeric partition keys (e.g. `ws_prod_01`) |
| **401** | `ERR_UNAUTHORIZED` | Invalid or missing API key | Bearer token header `Authorization: Bearer <key>` missing or expired | Verify `AGENT_PING_API_KEY` in environment config |
| **404** | `ERR_TASK_NOT_FOUND` | Task execution run ID not found | `POST /api/log/status` called for non-existent `task_id` | Call `POST /api/log/ping` first to register task before status update |
| **422** | `ERR_INVALID_MODEL` | Unrecognized LLM model identifier | Model pricing calculation failed due to invalid provider string | Check model string format (e.g., `openrouter/anthropic/claude-3.5-sonnet`) |
| **429** | `ERR_RATE_LIMITED` | Telemetry ping rate limit exceeded | Agent sending pings higher than workspace threshold | Implement batching or increase ping throttle interval |
| **429** | `BUDGET_EXCEEDED` | Hard USD budget cap reached | Task cumulative LLM spend exceeded `max_usd_budget` cap | Increase `max_usd_budget` parameter or optimize agent prompt size |
| **429** | `LOOP_DETECTED` | ReAct recursion / infinite loop detected | N-gram string-similarity > 0.85 across consecutive steps | Adjust tool parameters, update system prompt, or check agent termination conditions |
| **503** | `CIRCUIT_OPEN` | Service circuit breaker open | Consecutive HTTP 5xx errors or ping latency > 30,000ms | Verify downstream model provider availability before clearing circuit state |
| **500** | `ERR_INTERNAL_DB` | Database connection error | PostgreSQL query timeout or pool exhaustion | Verify PostgreSQL container health and connection pool limits |
| **503** | `ERR_SERVICE_UNAVAILABLE` | Telemetry backend unready | Server initializing or database pool starting up | Check `GET /api/health` status and retry ping after 5 seconds |

---

## 2. WebSocket Telemetry Streaming Error Matrix (v1.5.0)

| Close Code / Error | Code Identifier | Description | Root Cause | Resolution |
|---|---|---|---|---|
| **4000 / 1008** | `ERR_WS_MISSING_WORKSPACE` | Missing workspace parameter | Connection URL lacks `workspace_id` query parameter | Connect to `/ws/v1/telemetry?workspace_id=<your_workspace>` |
| **1006** | `ERR_WS_PING_TIMEOUT` | Connection terminated by heartbeat watchdog | Client failed to reply with `PONG` within 65 seconds | Ensure client handles WS ping frames or uses `AgentPingWebSocketClient` SDK |
| **1008** | `ERR_WS_BACKPRESSURE_DROP` | Frame drop due to slow consumer | Client socket `bufferedAmount` exceeded 128 KB buffer limit | Consume frames asynchronously or narrow `event_types` filter |
| **1003** | `ERR_WS_INVALID_FRAME` | Non-JSON frame received | Client sent malformed text payload instead of valid JSON control frame | Send valid JSON objects with `action: "PING"` or `action: "UPDATE_FILTERS"` |
| **5000** | `ERR_REDIS_PUBSUB_OFFLINE` | Pub/Sub event bus disconnect | Redis server unreachable or socket connection broken | Check Redis container status and `REDIS_URL` server configuration |

---

## 3. Step-by-Step Diagnostic Workflows

### 1. Agent Heartbeat Silence / Missing Pings

If an agent is reported as offline or timed out:
1. Verify network connectivity to `http://localhost:3000/api/health`.
2. Inspect `X-Workspace-Id` header to ensure pings aren't logged to a different workspace partition.
3. Check agent stdout/stderr logs for unhandled network exceptions or HTTP timeouts.

### 2. Token Pricing Calculation Discrepancies

If USD token cost appears as $0.00 or incorrect:
1. Verify model string format matches supported providers (OpenAI, Anthropic, OpenRouter).
2. Ensure both `prompt_tokens` and `completion_tokens` are non-null integer fields in `POST /api/log/ping`.

### 3. Database Connection & Pool Exhaustion

If receiving `500 ERR_INTERNAL_DB`:
1. Check backend database health using `GET /api/health`.
2. Inspect server logs for PostgreSQL connection pool exhaustion messages.
3. Increase `DB_POOL_MAX` environment variable in Agent-Ping configuration.

### 4. Guardrail Policy Violations & Kill Signal Debugging

If an agent receives `action: "KILL_SIGNAL"` or `status: "PAUSE_CIRCUIT_OPEN"`:
1. Inspect the `guardrail_status` object in the `POST /api/log/ping` response.
2. For `BUDGET_EXCEEDED`: Check `accumulated_cost_usd` vs `max_usd_budget`. Adjust the task budget or optimize token usage per step.
3. For `LOOP_DETECTED`: Check `last_output_snippet` passed in recent pings. Ensure agents do not issue identical tool calls without modifying state.
4. For `CIRCUIT_OPEN`: Check model provider status page and verify network latency under 30,000ms.

### 5. WebSocket Connection & Telemetry Stream Diagnostics

If WebSocket connection drops or frames are missing:
1. Verify endpoint URL format: `ws://localhost:3000/ws/v1/telemetry?workspace_id=ws_prod_01`.
2. Ensure client listens for `SYSTEM_ACK` immediately upon handshake to verify server session initialization.
3. Check client connection logs for `ERR_WS_PING_TIMEOUT` (indicates blocked main thread preventing pong replies).
4. If receiving high-frequency events, filter by `event_types=TOKEN_STREAM,GUARDRAIL_ALERT` to avoid frame dropping from socket backpressure.

### 6. Multi-DB Storage Adapter Engine Diagnostics (v1.5.0)

If experiencing issues with storage queries or persistence:
1. **Engine Selection**: Inspect `STORAGE_ENGINE` environment variable (`memory`, `sqlite`, or `postgres`). Verify the active engine name returned in the `engine` response field of `GET /api/v1/telemetry/events` or `GET /api/v1/telemetry/pings`.
2. **SQLite Driver Warnings**: If `STORAGE_ENGINE=sqlite` is specified but native sqlite packages (`better-sqlite3` or `sqlite3`) are not installed, Agent-Ping automatically falls back to in-memory emulation mode with a log warning. Install `better-sqlite3` or `sqlite3` in node_modules for disk persistence.
3. **PostgreSQL Storage Mode**: When `STORAGE_ENGINE=postgres`, ensure `DATABASE_URL` is properly configured and PostgreSQL schemas (`migrations/v1.4.0_websocket_pubsub_telemetry_schema.sql`) have been applied.
4. **Query Pagination**: Verify `limit` (max 50 by default) and `offset` query parameters when querying historical events or pings.
