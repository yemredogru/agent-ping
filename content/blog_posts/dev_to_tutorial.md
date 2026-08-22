# Dev.to / Medium / Hashnode Technical Tutorial

# Self-Hosted Agent Telemetry: Monitoring CrewAI, LangGraph, and Ollama/vLLM Clusters with Agent-Ping

**Tags:** `#ai` `#python` `#devops` `#opensource` `#crewai` `#langchain`

---

## Introduction

Building multi-agent systems is one of the most exciting shifts in software engineering today. Frameworks like **CrewAI**, **LangGraph**, and **Paperclip** allow developers to compose autonomous AI teams that solve multi-step problems end-to-end.

However, moving multi-agent systems from prototype to production brings a brutal realization: **agents are unpredictable background loops.**

If an agent gets stuck in a ReAct loop, calls an ambiguous tool repeatedly, or struggles with local model latency, you might not notice until:
- Your OpenAI API bill spikes by hundreds of dollars.
- Your local Ollama / vLLM cluster runs out of GPU memory (OOM).
- Your end users experience silent hangs.

In this tutorial, we will set up **Agent-Ping**—a high-performance, open-source telemetry server designed specifically for AI agents—and connect it to CrewAI, LangGraph, and self-hosted LLM clusters.

---

## What is Agent-Ping?

**Agent-Ping** is a lightweight APM (Application Performance Monitoring) and telemetry server built for multi-agent architectures.

### Key Features:
- ⚡ **Real-Time Heartbeat Ingestion (`/api/log/ping`):** Stream live agent status, subtask progress, and latency pings.
- 💰 **LLM Token & Cost Tracking:** Automatic pricing aggregation for OpenAI, Anthropic, OpenRouter, and local models.
- 🔒 **Multi-Tenant Workspace Partitioning:** Scope metrics by `X-Workspace-Id`.
- 📖 **OpenAPI 3.0 Standard:** Full JSON/YAML OpenAPI specs for custom client SDK generation.

---

## Step 1: Deploy Agent-Ping via Docker

Agent-Ping runs locally or on your cloud infrastructure via Docker.

Create a `docker-compose.yml` file:

```yaml
version: '3.8'

services:
  agent-ping-db:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: agent_ping
      POSTGRES_USER: ping_user
      POSTGRES_PASSWORD: ping_password
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

  agent-ping-server:
    image: agentping/agent-ping:latest
    ports:
      - "3000:3000"
    environment:
      PORT: 3000
      DATABASE_URL: postgres://ping_user:ping_password@agent-ping-db:5432/agent_ping
    depends_on:
      - agent-ping-db

volumes:
  pgdata:
```

Launch the stack:

```bash
docker-compose up -d
```

Verify that Agent-Ping is running by sending a health ping:

```bash
curl http://localhost:3000/health
```

---

## Step 2: Integrate with CrewAI in 3 Lines of Code

If you use CrewAI, you can attach Agent-Ping telemetry using the `step_callback` parameter.

### 3-Line Quickstart:

```python
from agent_ping import AgentPingHook
from crewai import Crew, Agent, Task

# 1. Initialize telemetry hook
ping_hook = AgentPingHook(server_url="http://localhost:3000", workspace_id="ws_crewai_prod")

# 2. Attach hook to Crew
crew = Crew(
    agents=[researcher_agent],
    tasks=[analysis_task],
    step_callback=ping_hook.on_step
)

# 3. Execute
crew.kickoff()
```

### Full Custom Callback Handler:

If you want custom logging rules or status tracking on task completion:

```python
import requests
import time

class AgentPingCrewCallback:
    def __init__(self, server_url="http://localhost:3000", workspace_id="default"):
        self.server_url = server_url
        self.workspace_id = workspace_id

    def on_step(self, step_output):
        requests.post(
            f"{self.server_url}/api/log/ping",
            json={
                "agent_name": getattr(step_output, 'agent', 'crewai-agent'),
                "task_id": f"task_{int(time.time())}",
                "status": "RUNNING",
                "model": getattr(step_output, 'model', 'gpt-4o'),
                "prompt_tokens": getattr(step_output, 'prompt_tokens', 1250),
                "completion_tokens": getattr(step_output, 'completion_tokens', 420),
                "workspace_id": self.workspace_id
            },
            headers={"X-Workspace-Id": self.workspace_id}
        )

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

---

## Step 3: Integrate with LangGraph / LangChain

For LangGraph state graphs, pass the `LangGraphAgentPingCallback` handler into your runnable invocation:

```python
from langchain_core.callbacks import BaseCallbackHandler
import requests

class LangGraphAgentPingCallback(BaseCallbackHandler):
    def __init__(self, ping_url="http://localhost:3000", workspace_id="ws_langgraph"):
        self.ping_url = ping_url
        self.workspace_id = workspace_id

    def on_llm_start(self, serialized, prompts, run_id, **kwargs):
        model_name = kwargs.get("invocation_params", {}).get("model_name", "unknown-llm")
        requests.post(
            f"{self.ping_url}/api/log/ping",
            json={
                "agent_name": "langgraph-agent",
                "task_id": str(run_id),
                "status": "RUNNING",
                "model": model_name,
                "workspace_id": self.workspace_id
            },
            headers={"X-Workspace-Id": self.workspace_id}
        )

    def on_llm_end(self, response, run_id, **kwargs):
        token_usage = (response.llm_output or {}).get("token_usage", {})
        requests.post(
            f"{self.ping_url}/api/log/ping",
            json={
                "agent_name": "langgraph-agent",
                "task_id": str(run_id),
                "status": "RUNNING",
                "prompt_tokens": token_usage.get("prompt_tokens", 0),
                "completion_tokens": token_usage.get("completion_tokens", 0),
                "workspace_id": self.workspace_id
            },
            headers={"X-Workspace-Id": self.workspace_id}
        )
```

Usage in graph invocation:

```python
config = {"callbacks": [LangGraphAgentPingCallback()]}
app.invoke({"messages": [("user", "Analyze Q3 financial report")]}, config=config)
```

---

## Step 4: Tracking Local LLM Metrics (Ollama / vLLM)

When running self-hosted models (e.g., Llama 3 70B on Ollama or vLLM), tracking **Time-To-First-Token (TTFT)** and **tokens/sec throughput** is critical.

Agent-Ping logs step duration and token count in a single ping payload:

```bash
curl -X POST "http://localhost:3000/api/log/ping" \
  -H "X-Workspace-Id: ws_local_ollama" \
  -H "Content-Type: application/json" \
  -d '{
    "agent_name": "local-coder-agent",
    "task_id": "task_ollama_992",
    "status": "RUNNING",
    "model": "ollama/llama3:70b",
    "prompt_tokens": 3400,
    "completion_tokens": 850
  }'
```

---

## Conclusion

With Agent-Ping, you get complete real-time visibility into multi-agent swarms without relying on expensive third-party SaaS vendors.

### Quick Links & Resources:
- ⭐ **GitHub Repository:** [github.com/agent-ping/agent-ping](https://github.com/agent-ping/agent-ping)
- 📖 **OpenAPI Specs & Framework Docs:** [docs.agentping.dev](https://docs.agentping.dev)

Happy building! 🚀
