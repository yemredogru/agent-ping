import asyncio
import json
import logging
from typing import Callable, Optional, List, Dict, Any
import websockets

logger = logging.getLogger("agent_ping.websocket_client")

class AgentPingAsyncWebSocketClient:
    """
    Real-Time WebSocket Telemetry Streaming Client for Python Multi-Agent Systems.
    """
    def __init__(
        self,
        server_url: str = "ws://localhost:3000",
        workspace_id: str = "default",
        agent_id: Optional[str] = None,
        event_types: Optional[List[str]] = None,
        on_telemetry: Optional[Callable[[Dict[str, Any]], None]] = None,
        on_guardrail_alert: Optional[Callable[[Dict[str, Any]], None]] = None
    ):
        self.server_url = server_url.rstrip('/')
        self.workspace_id = workspace_id
        self.agent_id = agent_id
        self.event_types = event_types or ["HEARTBEAT", "TOKEN_STREAM", "GUARDRAIL_ALERT", "LOG_STREAM"]
        self.on_telemetry = on_telemetry
        self.on_guardrail_alert = on_guardrail_alert
        self._running = False
        self._websocket = None

    async def connect_and_listen(self):
        ws_url = f"{self.server_url}/ws/v1/telemetry?workspace_id={self.workspace_id}"
        if self.agent_id:
            ws_url += f"&agent_id={self.agent_id}"
        if self.event_types:
            ws_url += f"&event_types={','.join(self.event_types)}"

        self._running = True
        logger.info(f"Connecting to Agent-Ping WebSocket telemetry stream: {ws_url}")

        while self._running:
            try:
                async with websockets.connect(ws_url) as ws:
                    self._websocket = ws
                    logger.info("Connected to Agent-Ping Telemetry WebSocket gateway")
                    
                    async for message in ws:
                        try:
                            frame = json.loads(message)
                            event_type = frame.get("event_type")
                            
                            if self.on_telemetry:
                                if asyncio.iscoroutinefunction(self.on_telemetry):
                                    await self.on_telemetry(frame)
                                else:
                                    self.on_telemetry(frame)

                            if event_type == "GUARDRAIL_ALERT" and self.on_guardrail_alert:
                                if asyncio.iscoroutinefunction(self.on_guardrail_alert):
                                    await self.on_guardrail_alert(frame)
                                else:
                                    self.on_guardrail_alert(frame)

                        except json.JSONDecodeError:
                            logger.error("Received non-JSON frame from WebSocket stream")

            except Exception as e:
                logger.warning(f"WebSocket telemetry connection dropped: {e}. Reconnecting in 3s...")
                await asyncio.sleep(3)

    def stop(self):
        self._running = False

# Synchronous subscriber helper
def subscribe_telemetry_stream(
    server_url: str,
    workspace_id: str,
    callback: Callable[[Dict[str, Any]], None]
):
    client = AgentPingAsyncWebSocketClient(
        server_url=server_url,
        workspace_id=workspace_id,
        on_telemetry=callback
    )
    loop = asyncio.get_event_loop()
    loop.run_until_complete(client.connect_and_listen())
