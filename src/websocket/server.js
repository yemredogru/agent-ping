const { WebSocketServer, WebSocket } = require('ws');
const config = require('../config');
const sessionManager = require('./session_manager');
const pubSubAdapter = require('../pubsub/redis_adapter');

let wss = null;
let pingIntervalTimer = null;

/**
 * Initializes WebSocket Server on top of an existing HTTP server instance
 * @param {import('http').Server} httpServer 
 */
function initWebSocketServer(httpServer) {
  wss = new WebSocketServer({
    noServer: true,
    maxPayload: config.websocket.maxPayloadBytes
  });

  httpServer.on('upgrade', (request, socket, head) => {
    const parsedUrl = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
    const pathname = parsedUrl.pathname;

    if (pathname === config.websocket.path || pathname === '/ws/v1/telemetry' || pathname === '/ws' || pathname === '/ws/') {
      const query = Object.fromEntries(parsedUrl.searchParams.entries());
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request, query);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on('connection', (ws, request, query) => {
    const workspaceId = query.workspace_id || request.headers['x-workspace-id'] || 'default';
    const agentId = query.agent_id || null;
    const traceparent = request.headers['traceparent'] || query.traceparent || null;
    const eventTypesRaw = query.event_types ? query.event_types.split(',') : null;

    const session = sessionManager.registerSession(ws, {
      workspaceId,
      agentId,
      traceparent,
      eventTypes: eventTypesRaw
    });

    console.log(`[WebSocket Server] Client connected. SessionId: ${session.id}, Workspace: ${workspaceId}, Agent: ${agentId || '*'}, Traceparent: ${traceparent || 'none'}`);

    // Send connection ack frame with W3C traceparent propagation
    sendFrame(ws, {
      event_type: 'SYSTEM_ACK',
      timestamp: new Date().toISOString(),
      workspace_id: workspaceId,
      session_id: session.id,
      status: 'CONNECTED',
      server_version: '4.2.0',
      traceparent: session.traceparent,
      config: {
        ping_interval_ms: config.websocket.pingIntervalMs,
        filters: {
          agent_id: agentId,
          traceparent: session.traceparent,
          event_types: eventTypesRaw || ['HEARTBEAT', 'TOKEN_STREAM', 'GUARDRAIL_ALERT', 'LOG_STREAM', 'MODEL_FALLBACK', 'OTLP_TRACE_SPAN']
        }
      }
    });

    ws.on('message', (messageBuffer) => {
      sessionManager.touchSession(session.id);
      try {
        const payload = JSON.parse(messageBuffer.toString());
        
        if (payload.action === 'PING' || payload.event_type === 'PING') {
          sendFrame(ws, { event_type: 'PONG', timestamp: new Date().toISOString() });
        } else if (payload.action === 'UPDATE_FILTERS') {
          if (payload.agent_id !== undefined) session.agentId = payload.agent_id;
          if (Array.isArray(payload.event_types)) session.eventTypes = new Set(payload.event_types);
          sendFrame(ws, { event_type: 'FILTER_UPDATED', status: 'OK', active_filters: { agent_id: session.agentId, event_types: Array.from(session.eventTypes) } });
        }
      } catch (err) {
        sendFrame(ws, { event_type: 'ERROR', code: 'INVALID_FRAME', message: 'Payload must be valid JSON object' });
      }
    });

    ws.on('pong', () => {
      sessionManager.touchSession(session.id);
    });

    ws.on('close', () => {
      console.log(`[WebSocket Server] Client disconnected. SessionId: ${session.id}`);
      sessionManager.unregisterSession(session.id);
    });

    ws.on('error', (err) => {
      console.error(`[WebSocket Server Error] SessionId: ${session.id}:`, err.message);
    });
  });

  // Listen to PubSub distribution layer
  pubSubAdapter.on('telemetry_event', ({ workspaceId, eventData }) => {
    broadcastToWorkspace(workspaceId, eventData);
  });

  // Start ping/pong interval timer for detecting stale client connections
  pingIntervalTimer = setInterval(() => {
    const now = Date.now();
    for (const [sessionId, session] of sessionManager.sessions.entries()) {
      if (now - session.lastPingAt > config.websocket.clientTimeoutMs) {
        console.warn(`[WebSocket Server] Terminating timed out connection. SessionId: ${sessionId}`);
        session.ws.terminate();
        sessionManager.unregisterSession(sessionId);
      } else if (session.ws.readyState === WebSocket.OPEN) {
        session.ws.ping();
      }
    }
  }, config.websocket.pingIntervalMs);

  return wss;
}

/**
 * Broadcasts a telemetry event frame to matching connected clients in a workspace
 */
function broadcastToWorkspace(workspaceId, eventData) {
  const matchingSessions = sessionManager.getMatchingSessions(workspaceId, eventData);
  if (!matchingSessions.length) return;

  const payloadStr = JSON.stringify(eventData);

  for (const session of matchingSessions) {
    if (session.ws.readyState === WebSocket.OPEN) {
      if (session.ws.bufferedAmount > config.websocket.maxPayloadBytes * 2) {
        console.warn(`[WebSocket Backpressure Warning] Session ${session.id} buffer high (${session.ws.bufferedAmount} bytes). Dropping frame.`);
        continue;
      }

      session.ws.send(payloadStr);
      session.messagesSent += 1;
      session.bytesSent += Buffer.byteLength(payloadStr);
    }
  }
}

/**
 * Sends a single WebSocket JSON frame
 */
function sendFrame(ws, data) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data));
  }
}

function stopWebSocketServer() {
  if (pingIntervalTimer) clearInterval(pingIntervalTimer);
  if (wss) wss.close();
}

module.exports = {
  initWebSocketServer,
  broadcastToWorkspace,
  stopWebSocketServer
};
