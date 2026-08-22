# Agent-Ping Framework Integration Recipes (v1.5.0)

This document provides drop-in telemetry, real-time guardrails, Multi-DB storage queries, and WebSocket streaming integration recipes for popular AI agent frameworks (CrewAI, Paperclip, LangGraph, and AutoGen).

---

## 1. CrewAI: Integrate Agent-Ping Telemetry & Guardrails in 3 Lines of Code

Track CrewAI agent execution, heartbeats, LLM token usage, and enforce Token Budget Caps & ReAct Loop Guardrails.

### Quickstart (3 Lines)

```python
from agent_ping import AgentPingHook
from crewai import Crew

# Line 1: Initialize Agent-Ping Hook with budget cap ($2.50) & loop guardrails
ping_hook = AgentPingHook(server_url="http://localhost:3000", workspace_id="ws_crewai_prod", max_usd_budget=2.50, max_consecutive_loops=3)

# Line 2 & 3: Pass ping_hook to your Crew instance
crew = Crew(agents=[researcher, writer], tasks=[research_task], step_callback=ping_hook.on_step)
crew.kickoff()
```

### Complete CrewAI Step & Task Callback Example with Guardrails Enforcement

```python
import os
import sys
import time
import requests

class AgentPingCrewCallback:
    def __init__(self, server_url="http://localhost:3000", workspace_id="default", max_usd_budget=5.00, max_consecutive_loops=3):
        self.server_url = server_url
        self.workspace_id = workspace_id
        self.max_usd_budget = max_usd_budget
        self.max_consecutive_loops = max_consecutive_loops

    def on_step(self, step_output):
        agent_name = getattr(step_output, 'agent', 'crewai-agent')
        task_id = f"task_{int(time.time())}"
        output_text = str(getattr(step_output, 'output', ''))[:300]
        
        # Stream heartbeat, token count, and guardrail evaluation context
        response = requests.post(
            f"{self.server_url}/api/log/ping",
            json={
                "agent_name": str(agent_name),
                "task_id": task_id,
                "status": "RUNNING",
                "model": getattr(step_output, 'model', 'gpt-4o'),
                "prompt_tokens": getattr(step_output, 'prompt_tokens', 0),
                "completion_tokens": getattr(step_output, 'completion_tokens', 0),
                "workspace_id": self.workspace_id,
                "guardrails": {
                    "max_usd_budget": self.max_usd_budget,
                    "max_consecutive_loops": self.max_consecutive_loops,
                    "last_output_snippet": output_text
                }
            },
            headers={"X-Workspace-Id": self.workspace_id}
        )

        # Enforce Guardrails Engine Directives
        data = response.json()
        if data.get("action") == "KILL_SIGNAL":
            violation = data.get("guardrail_status", {})
            print(f"[GUARDRAIL TRIGGERED] {violation.get('message')}")
            raise RuntimeError(f"CrewAI execution terminated by Guardrails Engine: {violation.get('message')}")

    def on_finish(self, task_id, duration_seconds, error=None):
        requests.post(
            f"{self.server_url}/api/log/status",
            json={
                "agent_name": "crewai-runner",
                "task_id": task_id,
                "status": "ERROR" if error else "PASSIVE",
                "duration_seconds": duration_seconds,
                "error_message": str(error) if error else None,
                "workspace_id": self.workspace_id
            },
            headers={"X-Workspace-Id": self.workspace_id}
        )
```

### CrewAI Real-Time WebSocket Telemetry Observer Recipe (v1.4.0)

Stream live execution metrics and guardrail alerts from CrewAI workers directly to a WebSocket observability dashboard:

```python
import asyncio
from agent_ping.client import AgentPingAsyncWebSocketClient

async def watch_crewai_stream():
    def handle_telemetry(frame):
        event_type = frame.get("event_type")
        if event_type == "TOKEN_STREAM":
            metrics = frame.get("metrics", {})
            print(f"[CrewAI Stream] Agent {frame.get('agent_id')} -> Model: {metrics.get('model')} | Tokens: {metrics.get('total_tokens')} | Cost: ${metrics.get('total_cost_usd'):.6f}")
        elif event_type == "GUARDRAIL_ALERT":
            alert = frame.get("violation", {})
            print(f"🚨 [CrewAI Guardrail Alert] {alert.get('type')}: {alert.get('message')}")

    client = AgentPingAsyncWebSocketClient(
        server_url="ws://localhost:3000",
        workspace_id="ws_crewai_prod",
        event_types=["TOKEN_STREAM", "GUARDRAIL_ALERT"],
        on_telemetry=handle_telemetry
    )
    await client.connect_and_listen()

if __name__ == "__main__":
    asyncio.run(watch_crewai_stream())
```

---

## 2. Paperclip Agent Heartbeat & Guardrails Middleware

A lightweight middleware for Paperclip runtime agents to stream live status, evaluate budget/loop guardrails, and abort execution on `KILL_SIGNAL`.

### Node.js / Express Middleware Implementation

```typescript
import { Request, Response, NextFunction } from 'express';
import axios from 'axios';

export interface PaperclipTelemetryConfig {
  agentPingUrl: string;
  agentName: string;
  workspaceId: string;
  maxUsdBudget?: number;
  maxConsecutiveLoops?: number;
}

export function paperclipHeartbeatMiddleware(config: PaperclipTelemetryConfig) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const startTime = Date.now();
    const taskId = (req.headers['x-paperclip-run-id'] as string) || `run_${Date.now()}`;
    const outputSnippet = JSON.stringify(req.body).slice(0, 300);

    // 1. Stream heartbeat & evaluate inline guardrail policies
    try {
      const pingRes = await axios.post(`${config.agentPingUrl}/api/log/ping`, {
        agent_name: config.agentName,
        task_id: taskId,
        status: 'RUNNING',
        workspace_id: config.workspaceId,
        guardrails: {
          max_usd_budget: config.maxUsdBudget ?? 5.00,
          max_consecutive_loops: config.maxConsecutiveLoops ?? 3,
          last_output_snippet: outputSnippet
        }
      }, {
        headers: { 'X-Workspace-Id': config.workspaceId }
      });

      // Abort execution immediately if Guardrails Engine issues KILL_SIGNAL
      if (pingRes.data?.action === 'KILL_SIGNAL') {
        const details = pingRes.data.guardrail_status;
        console.error(`[GUARDRAIL KILL SIGNAL] ${details?.message}`);
        res.status(429).json({
          error: 'Task terminated by Agent-Ping Guardrails Engine',
          code: details?.violation_type || 'GUARDRAIL_VIOLATION',
          details
        });
        return;
      }
    } catch (err) {
      console.warn('[Agent-Ping] Heartbeat guardrail check failed:', (err as Error).message);
    }

    // 2. Intercept response finish to log duration & final status
    res.on('finish', async () => {
      const durationSeconds = (Date.now() - startTime) / 1000;
      const status = res.statusCode < 400 ? 'PASSIVE' : 'ERROR';

      try {
        await axios.post(`${config.agentPingUrl}/api/log/status`, {
          agent_name: config.agentName,
          task_id: taskId,
          status,
          duration_seconds: durationSeconds,
          error_message: res.statusCode >= 400 ? `HTTP ${res.statusCode}` : null,
          workspace_id: config.workspaceId
        }, {
          headers: { 'X-Workspace-Id': config.workspaceId }
        });
      } catch (err) {
        console.warn('[Agent-Ping] Status update failed:', (err as Error).message);
      }
    });

    next();
  };
}
```

### Paperclip WebSocket Telemetry Stream Listener Recipe (v1.4.0)

```typescript
import AgentPingWebSocketClient from 'agent-ping/client';

const client = new AgentPingWebSocketClient({
  serverUrl: 'ws://localhost:3000',
  workspaceId: 'ws_paperclip_instance_01',
  eventTypes: ['TOKEN_STREAM', 'GUARDRAIL_ALERT', 'LOG_STREAM']
});

client.on('ack', (ack) => {
  console.log(`[Paperclip Telemetry] Connected to Agent-Ping v${ack.server_version} | Session: ${ack.session_id}`);
});

client.on('token_stream', (frame) => {
  console.log(`[Paperclip Run ${frame.task_id}] Agent ${frame.agent_id} spent $${frame.metrics.total_cost_usd} (${frame.metrics.total_tokens} tokens)`);
});

client.on('guardrail_alert', (alert) => {
  console.error(`🚨 [Paperclip Circuit Breaker] ${alert.severity}: ${alert.violation.message}`);
});

client.connect();
```

---

## 3. LangGraph Interceptor & Telemetry Callback

Track state graph node transitions, LLM model calls, token costs, and enforce ReAct loop detection in LangGraph pipelines.

### Python Callback Handler for LangGraph / LangChain

```python
from langchain_core.callbacks import BaseCallbackHandler
import requests

class LangGraphAgentPingCallback(BaseCallbackHandler):
    def __init__(self, ping_url="http://localhost:3000", workspace_id="ws_langgraph", max_usd_budget=5.00, max_consecutive_loops=3):
        self.ping_url = ping_url
        self.workspace_id = workspace_id
        self.max_usd_budget = max_usd_budget
        self.max_consecutive_loops = max_consecutive_loops

    def on_llm_start(self, serialized, prompts, run_id, **kwargs):
        model_name = kwargs.get("invocation_params", {}).get("model_name", "unknown-llm")
        prompt_snippet = prompts[0][:300] if prompts else ""
        
        response = requests.post(
            f"{self.ping_url}/api/log/ping",
            json={
                "agent_name": "langgraph-agent",
                "task_id": str(run_id),
                "status": "RUNNING",
                "model": model_name,
                "workspace_id": self.workspace_id,
                "guardrails": {
                    "max_usd_budget": self.max_usd_budget,
                    "max_consecutive_loops": self.max_consecutive_loops,
                    "last_output_snippet": prompt_snippet
                }
            },
            headers={"X-Workspace-Id": self.workspace_id}
        )
        
        data = response.json()
        if data.get("action") == "KILL_SIGNAL":
            violation = data.get("guardrail_status", {})
            raise RuntimeError(f"LangGraph execution aborted by Agent-Ping Guardrails: {violation.get('message')}")

    def on_llm_end(self, response, run_id, **kwargs):
        llm_output = response.llm_output or {}
        token_usage = llm_output.get("token_usage", {})
        
        prompt_tokens = token_usage.get("prompt_tokens", 0)
        completion_tokens = token_usage.get("completion_tokens", 0)

        res = requests.post(
            f"{self.ping_url}/api/log/ping",
            json={
                "agent_name": "langgraph-agent",
                "task_id": str(run_id),
                "status": "RUNNING",
                "prompt_tokens": prompt_tokens,
                "completion_tokens": completion_tokens,
                "workspace_id": self.workspace_id,
                "guardrails": {
                    "max_usd_budget": self.max_usd_budget,
                    "max_consecutive_loops": self.max_consecutive_loops
                }
            },
            headers={"X-Workspace-Id": self.workspace_id}
        )

        data = res.json()
        if data.get("action") == "KILL_SIGNAL":
            violation = data.get("guardrail_status", {})
            raise RuntimeError(f"LangGraph execution aborted by Agent-Ping Guardrails: {violation.get('message')}")

    def on_llm_error(self, error, run_id, **kwargs):
        requests.post(
            f"{self.ping_url}/api/log/status",
            json={
                "agent_name": "langgraph-agent",
                "task_id": str(run_id),
                "status": "ERROR",
                "error_message": str(error),
                "workspace_id": self.workspace_id
            },
            headers={"X-Workspace-Id": self.workspace_id}
        )
```

### LangGraph Live Telemetry Stream Recipe (v1.4.0)

```python
import asyncio
from agent_ping.client import AgentPingAsyncWebSocketClient

async def monitor_langgraph_pipeline():
    async def on_event(frame):
        if frame.get("event_type") == "TOKEN_STREAM":
            print(f"[LangGraph Node Step] Agent: {frame.get('agent_id')} | Total Tokens: {frame['metrics']['total_tokens']}")

    client = AgentPingAsyncWebSocketClient(
        server_url="ws://localhost:3000",
        workspace_id="ws_langgraph",
        on_telemetry=on_event
    )
    await client.connect_and_listen()

if __name__ == "__main__":
    asyncio.run(monitor_langgraph_pipeline())
```

---

## 4. AutoGen Multi-Agent Framework Integration Recipe

Track conversing AutoGen agents (e.g. `UserProxyAgent`, `AssistantAgent`), stream token costs per message turn, and evaluate budget caps.

```python
import requests
import time

class AgentPingAutoGenHook:
    def __init__(self, server_url="http://localhost:3000", workspace_id="ws_autogen_prod", max_usd_budget=10.0):
        self.server_url = server_url
        self.workspace_id = workspace_id
        self.max_usd_budget = max_usd_budget

    def track_turn(self, sender_name, recipient_name, message_content, model="gpt-4o", prompt_tokens=0, completion_tokens=0):
        task_id = f"autogen_{int(time.time())}"
        snippet = str(message_content)[:300]

        res = requests.post(
            f"{self.server_url}/api/log/ping",
            json={
                "agent_name": f"{sender_name}->{recipient_name}",
                "task_id": task_id,
                "status": "RUNNING",
                "model": model,
                "prompt_tokens": prompt_tokens,
                "completion_tokens": completion_tokens,
                "workspace_id": self.workspace_id,
                "guardrails": {
                    "max_usd_budget": self.max_usd_budget,
                    "last_output_snippet": snippet
                }
            },
            headers={"X-Workspace-Id": self.workspace_id}
        )
        
        data = res.json()
        if data.get("action") == "KILL_SIGNAL":
            raise RuntimeError(f"AutoGen turn aborted by Agent-Ping Guardrails: {data.get('guardrail_status', {}).get('message')}")

# Register hook with AutoGen agent message handlers
autogen_ping = AgentPingAutoGenHook(workspace_id="ws_autogen_prod")
```

---

## 5. Real-Time WebSocket Telemetry Streaming Subscriptions (v1.4.0)

Agent-Ping v1.4.0 supports live, sub-15ms WebSocket telemetry streaming. Subscribe to live execution frames, token costs, guardrail alerts, and system logs across your multi-agent cluster.

### Python / Asyncio Live Stream Listener

```python
import asyncio
from agent_ping.client import AgentPingAsyncWebSocketClient

async def handle_telemetry(frame):
    if frame["event_type"] == "TOKEN_STREAM":
        metrics = frame["metrics"]
        print(f"[{frame['agent_id']}] Model: {metrics['model']} | Tokens: {metrics['total_tokens']} | Cost: ${metrics['total_cost_usd']:.6f}")
    elif frame["event_type"] == "GUARDRAIL_ALERT":
        print(f"⚠️ [GUARDRAIL ALERT] {frame['violation']['message']}")

async def main():
    client = AgentPingAsyncWebSocketClient(
        server_url="ws://localhost:3000",
        workspace_id="ws_prod_01",
        on_telemetry=handle_telemetry
    )
    await client.connect_and_listen()

if __name__ == "__main__":
    asyncio.run(main())
```

### Synchronous Python Helper Example

```python
from agent_ping.client import subscribe_telemetry_stream

def on_frame(frame):
    print(f"Received frame type {frame.get('event_type')} from workspace {frame.get('workspace_id')}")

# Blocks current thread and streams events
subscribe_telemetry_stream(
    server_url="ws://localhost:3000",
    workspace_id="ws_prod_01",
    callback=on_frame
)
```

### Node.js / JavaScript Observability Dashboard Stream

```javascript
const AgentPingWebSocketClient = require('agent-ping/client');

const client = new AgentPingWebSocketClient({
  serverUrl: 'ws://localhost:3000',
  workspaceId: 'ws_prod_01',
  eventTypes: ['TOKEN_STREAM', 'GUARDRAIL_ALERT']
});

client.on('token_stream', (frame) => {
  console.log(`[${frame.agent_id}] ${frame.status} -> Total Cost: $${frame.metrics.total_cost_usd}`);
});

client.on('guardrail_alert', (alert) => {
  console.error(`🚨 GUARDRAIL TRIGGERED: ${alert.violation.type} (${alert.violation.message})`);
});

client.connect();
```
