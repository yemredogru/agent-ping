const http = require('http');
const WebSocket = require('ws');
const app = require('../src/app');
const { initWebSocketServer, stopWebSocketServer } = require('../src/websocket/server');
const telemetryService = require('../src/services/telemetry_service');
const sessionManager = require('../src/websocket/session_manager');

describe('Real-Time WebSocket Telemetry Gateway Integration Tests', () => {
  let server;
  let port;

  beforeAll((done) => {
    server = http.createServer(app);
    initWebSocketServer(server);
    server.listen(0, () => {
      port = server.address().port;
      done();
    });
  });

  afterAll((done) => {
    stopWebSocketServer();
    server.close(done);
  });

  test('connects to /ws/v1/telemetry and receives SYSTEM_ACK frame', (done) => {
    const ws = new WebSocket(`ws://localhost:${port}/ws/v1/telemetry?workspace_id=ws_test_01`);

    ws.on('open', () => {
      // Wait for ACK frame
    });

    ws.on('message', (message) => {
      const data = JSON.parse(message.toString());
      if (data.event_type === 'SYSTEM_ACK') {
        expect(data.status).toBe('CONNECTED');
        expect(data.workspace_id).toBe('ws_test_01');
        expect(data.server_version).toBe('1.6.0');
        ws.close();
        done();
      }
    });
  });

  test('streams telemetry ping to connected workspace client', (done) => {
    const workspaceId = 'ws_stream_test';
    const ws = new WebSocket(`ws://localhost:${port}/ws/v1/telemetry?workspace_id=${workspaceId}`);

    ws.on('message', async (message) => {
      const data = JSON.parse(message.toString());
      if (data.event_type === 'SYSTEM_ACK') {
        // Trigger a telemetry ping via service
        await telemetryService.processTelemetryPing(workspaceId, {
          agent_name: 'test-agent',
          task_id: 'task_ws_101',
          model: 'gpt-4o',
          prompt_tokens: 1000,
          completion_tokens: 500
        });
      } else if (data.event_type === 'TOKEN_STREAM') {
        expect(data.workspace_id).toBe(workspaceId);
        expect(data.agent_id).toBe('test-agent');
        expect(data.metrics.total_tokens).toBe(1500);
        expect(data.metrics.total_cost_usd).toBeGreaterThan(0);
        ws.close();
        done();
      }
    });
  });

  test('respects agent_id filtering criteria', (done) => {
    const workspaceId = 'ws_filter_test';
    // Subscriber filtered for agent 'target-agent'
    const ws = new WebSocket(`ws://localhost:${port}/ws/v1/telemetry?workspace_id=${workspaceId}&agent_id=target-agent`);

    let receivedCount = 0;

    ws.on('message', async (message) => {
      const data = JSON.parse(message.toString());
      if (data.event_type === 'SYSTEM_ACK') {
        // Broadcast for another agent (should be ignored)
        await telemetryService.processTelemetryPing(workspaceId, { agent_name: 'other-agent' });
        // Broadcast for target agent (should be received)
        await telemetryService.processTelemetryPing(workspaceId, { agent_name: 'target-agent' });
      } else if (data.event_type === 'TOKEN_STREAM') {
        receivedCount++;
        expect(data.agent_id).toBe('target-agent');
        ws.close();
        done();
      }
    });
  });
});
