import asyncio
import json
import time
import logging
import urllib.request
import urllib.parse
import urllib.error
from typing import Optional, Dict, Any, List, Callable

logger = logging.getLogger("agent_ping.sdk")

class AgentPingError(Exception):
    """Base exception for Agent-Ping SDK errors."""
    def __init__(self, message: str, status_code: Optional[int] = None, response: Optional[Dict[str, Any]] = None):
        super().__init__(message)
        self.status_code = status_code
        self.response = response

class AgentPingClient:
    """
    Synchronous Python SDK Client for Agent-Ping.
    Supports HTTP Telemetry Ingestion and WebSocket streaming operations.
    """
    def __init__(
        self,
        base_url: str = "http://localhost:3000",
        workspace_id: str = "default",
        api_key: Optional[str] = None,
        agent_id: Optional[str] = None,
        timeout: float = 10.0
    ):
        self.base_url = base_url.rstrip('/')
        self.workspace_id = workspace_id
        self.api_key = api_key
        self.agent_id = agent_id
        self.timeout = timeout

    def _request(
        self,
        method: str,
        path: str,
        body: Optional[Dict[str, Any]] = None,
        headers: Optional[Dict[str, str]] = None
    ) -> Dict[str, Any]:
        url = f"{self.base_url}{path}"
        req_headers = {
            "Content-Type": "application/json",
            "X-Workspace-Id": self.workspace_id
        }
        if self.api_key:
            req_headers["Authorization"] = f"Bearer {self.api_key}"
        if headers:
            req_headers.update(headers)

        data = json.dumps(body).encode('utf-8') if body else None
        req = urllib.request.Request(url, data=data, headers=req_headers, method=method.upper())

        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                resp_text = resp.read().decode('utf-8')
                return json.loads(resp_text)
        except urllib.error.HTTPError as e:
            resp_text = e.read().decode('utf-8')
            try:
                parsed = json.loads(resp_text)
                msg = parsed.get("message", f"HTTP {e.code} Error")
            except Exception:
                parsed = None
                msg = f"HTTP {e.code}: {resp_text}"
            raise AgentPingError(msg, status_code=e.code, response=parsed)
        except Exception as e:
            raise AgentPingError(f"Network error connecting to Agent-Ping server at {url}: {e}")


    def register_edge_mesh_node(self, node_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return self._request("POST", "/api/v1/edge-mesh/nodes", body=node_data or {})

    def get_edge_mesh_nodes(self, **query_params) -> Dict[str, Any]:
        qs = urllib.parse.urlencode(query_params)
        path = f"/api/v1/edge-mesh/nodes?{qs}" if qs else "/api/v1/edge-mesh/nodes"
        return self._request("GET", path)

    def ingest_collector_span(self, span_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return self._request("POST", "/api/v1/trace-collector/spans", body=span_data or {})

    def get_distributed_trace_tree(self, trace_id: str) -> Dict[str, Any]:
        return self._request("GET", f"/api/v1/trace-collector/tree/{trace_id}")

    def submit_health_consensus_vote(self, vote_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return self._request("POST", "/api/v1/health-consensus/votes", body=vote_data or {})

    def evaluate_health_consensus_quorum(self, target_node_id: str) -> Dict[str, Any]:
        return self._request("POST", "/api/v1/health-consensus/evaluate", body={"target_node_id": target_node_id})

    def send_ping(
        self,
        agent_name: Optional[str] = None,
        model: str = "gpt-4o",
        prompt_tokens: int = 0,
        completion_tokens: int = 0,
        task_id: Optional[str] = None,
        status: str = "RUNNING",
        output_snippet: Optional[str] = None,
        workspace_id: Optional[str] = None,
        **extra_metrics
    ) -> Dict[str, Any]:
        """
        Sends a synchronous telemetry heartbeat ping.
        """
        payload = {
            "workspace_id": workspace_id or self.workspace_id,
            "agent_name": agent_name or self.agent_id or "unnamed-agent",
            "task_id": task_id or f"task_{int(time.time())}",
            "status": status,
            "model": model,
            "prompt_tokens": prompt_tokens,
            "completion_tokens": completion_tokens,
            "output_snippet": output_snippet,
            **extra_metrics
        }
        return self._request("POST", "/api/v1/log/ping", body=payload)

    def broadcast(
        self,
        event_type: str = "LOG_STREAM",
        message: str = "Custom Telemetry Event",
        agent_id: Optional[str] = None,
        data: Optional[Dict[str, Any]] = None,
        workspace_id: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Broadcasts a custom telemetry event.
        """
        payload = {
            "workspace_id": workspace_id or self.workspace_id,
            "event_type": event_type,
            "message": message,
            "agent_id": agent_id or self.agent_id or "system",
            "data": data or {}
        }
        return self._request("POST", "/api/v1/telemetry/broadcast", body=payload)

    def get_stream_stats(self) -> Dict[str, Any]:
        """
        Fetches telemetry streaming stats.
        """
        return self._request("GET", "/api/v1/telemetry/stream/stats")

    def get_health(self) -> Dict[str, Any]:
        """
        Fetches server health status.
        """
        return self._request("GET", "/api/health")

    def get_events(self, **query_params) -> Dict[str, Any]:
        """
        Queries stored telemetry events.
        """
        query_str = f"?{urllib.parse.urlencode(query_params)}" if query_params else ""
        return self._request("GET", f"/api/v1/telemetry/events{query_str}")

    def get_pings(self, **query_params) -> Dict[str, Any]:
        """
        Queries stored pings.
        """
        query_str = f"?{urllib.parse.urlencode(query_params)}" if query_params else ""
        return self._request("GET", f"/api/v1/telemetry/pings{query_str}")

    def start_telemetry_replay(self, replay_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return self._request("POST", "/api/v1/telemetry/replays", body=replay_data or {})

    def get_telemetry_replays(self, **query_params) -> Dict[str, Any]:
        query_str = f"?{urllib.parse.urlencode(query_params)}" if query_params else ""
        return self._request("GET", f"/api/v1/telemetry/replays{query_str}")

    def register_synthetic_probe(self, probe_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return self._request("POST", "/api/v1/synthetic/probes", body=probe_data or {})

    def get_synthetic_probes(self, **query_params) -> Dict[str, Any]:
        query_str = f"?{urllib.parse.urlencode(query_params)}" if query_params else ""
        return self._request("GET", f"/api/v1/synthetic/probes{query_str}")

    def execute_synthetic_probe(self, probe_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return self._request("POST", "/api/v1/synthetic/probes/execute", body=probe_data or {})

    def register_anomaly_remediation_policy(self, policy_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return self._request("POST", "/api/v1/anomalies/remediation-policies", body=policy_data or {})

    def get_anomaly_remediation_policies(self, **query_params) -> Dict[str, Any]:
        query_str = f"?{urllib.parse.urlencode(query_params)}" if query_params else ""
        return self._request("GET", f"/api/v1/anomalies/remediation-policies{query_str}")

    def trigger_anomaly_remediation(self, trigger_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return self._request("POST", "/api/v1/anomalies/remediation-policies/trigger", body=trigger_data or {})

    def sync_consensus_mesh(self, sync_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return self._request("POST", "/api/v1/consensus/mesh/sync", body=sync_data or {})

    def evaluate_routing_matrix(self, criteria: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return self._request("POST", "/api/v1/routing/evaluate", body=criteria or {})

    def execute_agent_hotswap(self, swap_params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return self._request("POST", "/api/v1/hotswap/execute", body=swap_params or {})

    def synthesize_pipeline(self, pipeline_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return self._request("POST", "/api/v1/pipeline/synthesize", body=pipeline_data or {})

    def get_pipeline(self, pipeline_id: str) -> Dict[str, Any]:
        return self._request("GET", f"/api/v1/pipeline/{pipeline_id}")

    def get_pipeline_stats(self) -> Dict[str, Any]:
        return self._request("GET", "/api/v1/pipeline/stats")

    def optimize_mesh(self, mesh_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return self._request("POST", "/api/v1/mesh/optimize", body=mesh_data or {})

    def get_optimization_log(self) -> Dict[str, Any]:
        return self._request("GET", "/api/v1/mesh/optimization-log")

    def attest_capability(self, attestation_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return self._request("POST", "/api/v1/swarm/capabilities/attest", body=attestation_data or {})

    def get_capability_matrix(self) -> Dict[str, Any]:
        return self._request("GET", "/api/v1/swarm/capabilities/matrix")


class AsyncAgentPingClient:
    """
    Asynchronous Python SDK Client for Agent-Ping.
    Supports Async HTTP Telemetry Ingestion and WebSocket streaming operations.
    """
    def __init__(
        self,
        base_url: str = "http://localhost:3000",
        workspace_id: str = "default",
        api_key: Optional[str] = None,
        agent_id: Optional[str] = None,
        timeout: float = 10.0
    ):
        self.sync_client = AgentPingClient(
            base_url=base_url,
            workspace_id=workspace_id,
            api_key=api_key,
            agent_id=agent_id,
            timeout=timeout
        )
        self.base_url = self.sync_client.base_url
        self.workspace_id = workspace_id
        self.api_key = api_key
        self.agent_id = agent_id

    async def _async_exec(self, func, *args, **kwargs):
        loop = asyncio.get_running_loop()
        return await loop.run_in_executor(None, lambda: func(*args, **kwargs))

    async def send_ping(
        self,
        agent_name: Optional[str] = None,
        prompt_tokens: int = 0,
        completion_tokens: int = 0,
        model: str = "gpt-4o",
        task_id: Optional[str] = None,
        traceparent: Optional[str] = None,
        trace_id: Optional[str] = None,
        status: str = "RUNNING"
    ) -> Dict[str, Any]:
        return await self._async_exec(
            self.sync_client.send_ping,
            agent_name=agent_name,
            prompt_tokens=prompt_tokens,
            completion_tokens=completion_tokens,
            model=model,
            task_id=task_id,
            traceparent=traceparent,
            trace_id=trace_id,
            status=status
        )

    async def broadcast(
        self,
        event_type: str,
        message: str,
        agent_id: str = "system",
        data: Optional[Dict[str, Any]] = None,
        workspace_id: Optional[str] = None
    ) -> Dict[str, Any]:
        return await self._async_exec(
            self.sync_client.broadcast,
            event_type=event_type,
            message=message,
            agent_id=agent_id,
            data=data,
            workspace_id=workspace_id
        )

    async def get_stream_stats(self) -> Dict[str, Any]:
        return await self._async_exec(self.sync_client.get_stream_stats)

    async def get_health(self) -> Dict[str, Any]:
        return await self._async_exec(self.sync_client.get_health)

    async def get_events(self, **query_params) -> Dict[str, Any]:
        return await self._async_exec(self.sync_client.get_events, **query_params)

    async def get_pings(self, **query_params) -> Dict[str, Any]:
        return await self._async_exec(self.sync_client.get_pings, **query_params)

    async def start_telemetry_replay(self, replay_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return await self._async_exec(self.sync_client.start_telemetry_replay, replay_data=replay_data)

    async def get_telemetry_replays(self, **query_params) -> Dict[str, Any]:
        return await self._async_exec(self.sync_client.get_telemetry_replays, **query_params)

    async def register_synthetic_probe(self, probe_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return await self._async_exec(self.sync_client.register_synthetic_probe, probe_data=probe_data)

    async def get_synthetic_probes(self, **query_params) -> Dict[str, Any]:
        return await self._async_exec(self.sync_client.get_synthetic_probes, **query_params)

    async def execute_synthetic_probe(self, probe_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return await self._async_exec(self.sync_client.execute_synthetic_probe, probe_data=probe_data)

    async def register_anomaly_remediation_policy(self, policy_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return await self._async_exec(self.sync_client.register_anomaly_remediation_policy, policy_data=policy_data)

    async def get_anomaly_remediation_policies(self, **query_params) -> Dict[str, Any]:
        return await self._async_exec(self.sync_client.get_anomaly_remediation_policies, **query_params)

    async def trigger_anomaly_remediation(self, trigger_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return await self._async_exec(self.sync_client.trigger_anomaly_remediation, trigger_data=trigger_data)

    async def sync_consensus_mesh(self, sync_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return await self._async_exec(self.sync_client.sync_consensus_mesh, sync_data=sync_data)

    async def evaluate_routing_matrix(self, criteria: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return await self._async_exec(self.sync_client.evaluate_routing_matrix, criteria=criteria)

    async def execute_agent_hotswap(self, swap_params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return await self._async_exec(self.sync_client.execute_agent_hotswap, swap_params=swap_params)
    async def register_edge_mesh_node(self, node_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return await self._async_exec(self.sync_client.register_edge_mesh_node, node_data=node_data)

    async def ingest_collector_span(self, span_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return await self._async_exec(self.sync_client.ingest_collector_span, span_data=span_data)

    async def get_distributed_trace_tree(self, trace_id: str) -> Dict[str, Any]:
        return await self._async_exec(self.sync_client.get_distributed_trace_tree, trace_id=trace_id)

    async def submit_health_consensus_vote(self, vote_data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return await self._async_exec(self.sync_client.submit_health_consensus_vote, vote_data=vote_data)

    async def evaluate_health_consensus_quorum(self, target_node_id: str) -> Dict[str, Any]:
        return await self._async_exec(self.sync_client.evaluate_health_consensus_quorum, target_node_id=target_node_id)



# Standalone Helper Functions
def send_telemetry_ping(
    server_url: str = "http://localhost:3000",
    workspace_id: str = "default",
    agent_name: str = "unnamed-agent",
    prompt_tokens: int = 0,
    completion_tokens: int = 0,
    model: str = "gpt-4o",
    task_id: Optional[str] = None
) -> Dict[str, Any]:
    client = AgentPingClient(base_url=server_url, workspace_id=workspace_id)
    return client.send_ping(
        agent_name=agent_name,
        prompt_tokens=prompt_tokens,
        completion_tokens=completion_tokens,
        model=model,
        task_id=task_id
    )

async def async_send_telemetry_ping(
    server_url: str = "http://localhost:3000",
    workspace_id: str = "default",
    agent_name: str = "unnamed-agent",
    prompt_tokens: int = 0,
    completion_tokens: int = 0,
    model: str = "gpt-4o",
    task_id: Optional[str] = None
) -> Dict[str, Any]:
    client = AsyncAgentPingClient(base_url=server_url, workspace_id=workspace_id)
    return await client.send_ping(
        agent_name=agent_name,
        prompt_tokens=prompt_tokens,
        completion_tokens=completion_tokens,
        model=model,
        task_id=task_id
    )
