const http = require('http');
const app = require('../src/app');
const { initWebSocketServer, stopWebSocketServer } = require('../src/websocket/server');
const telemetryService = require('../src/services/telemetry_service');
const AgentPingWebSocketClient = require('../src/client/websocket_client');

describe('AgentPingWebSocketClient JavaScript SDK Unit Tests', () => {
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

  test('connects using AgentPingWebSocketClient and receives connected/ack events', (done) => {
    const client = new AgentPingWebSocketClient({
      serverUrl: `ws://localhost:${port}`,
      workspaceId: 'ws_sdk_test_01'
    });

    client.on('connected', (data) => {
      expect(data.workspaceId).toBe('ws_sdk_test_01');
    });

    client.on('ack', (frame) => {
      expect(frame.event_type).toBe('SYSTEM_ACK');
      expect(frame.status).toBe('CONNECTED');
      client.on('disconnected', () => setTimeout(done, 50));
      client.disconnect();
    });

    client.connect();
  });

  test('receives token_stream and telemetry events from SDK client', (done) => {
    const workspaceId = 'ws_sdk_stream_test';
    const client = new AgentPingWebSocketClient({
      serverUrl: `ws://localhost:${port}`,
      workspaceId: workspaceId
    });

    client.on('ack', async () => {
      await telemetryService.processTelemetryPing(workspaceId, {
        agent_name: 'sdk-test-agent',
        task_id: 'task_sdk_100',
        model: 'claude-3-5-sonnet',
        prompt_tokens: 800,
        completion_tokens: 200
      });
    });

    client.on('token_stream', (frame) => {
      expect(frame.workspace_id).toBe(workspaceId);
      expect(frame.agent_id).toBe('sdk-test-agent');
      expect(frame.metrics.total_tokens).toBe(1000);
      client.on('disconnected', () => setTimeout(done, 50));
      client.disconnect();
    });

    client.connect();
  });

  test('sends ping and handles PONG response via SDK client', (done) => {
    const client = new AgentPingWebSocketClient({
      serverUrl: `ws://localhost:${port}`,
      workspaceId: 'ws_sdk_ping_test'
    });

    client.on('ack', () => {
      client.ping();
    });

    client.on('pong', (frame) => {
      expect(frame.event_type).toBe('PONG');
      expect(frame.timestamp).toBeDefined();
      client.on('disconnected', () => setTimeout(done, 50));
      client.disconnect();
    });

    client.connect();
  });

  test('updates stream filters dynamically via updateFilters()', (done) => {
    const client = new AgentPingWebSocketClient({
      serverUrl: `ws://localhost:${port}`,
      workspaceId: 'ws_sdk_filter_test'
    });

    client.on('ack', () => {
      client.updateFilters({ agentId: 'updated-agent-id' });
      expect(client.workspaceId).toBe('ws_sdk_filter_test'); // workspace intact
      client.on('disconnected', () => setTimeout(done, 50));
      client.disconnect();
    });

    client.connect();
  });
});
