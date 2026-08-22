const request = require('supertest');
const app = require('../src/app');

describe('Telemetry HTTP API Endpoints (Agent-Ping v1.5.0)', () => {
  test('POST /api/log/ping ingests heartbeat and returns calculated token costs', async () => {
    const res = await request(app)
      .post('/api/log/ping')
      .set('X-Workspace-Id', 'ws_api_test')
      .send({
        agent_name: 'scout-agent',
        task_id: 'task_api_01',
        status: 'RUNNING',
        model: 'openrouter/anthropic/claude-3.5-sonnet',
        prompt_tokens: 2000,
        completion_tokens: 500
      });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(res.body.data.workspace_id).toBe('ws_api_test');
    expect(res.body.data.metrics.total_tokens).toBe(2500);
    expect(res.body.data.metrics.total_cost_usd).toBeGreaterThan(0);
  });

  test('GET /api/v1/telemetry/events returns stored events from multi-db adapter', async () => {
    const res = await request(app)
      .get('/api/v1/telemetry/events?workspace_id=ws_api_test')
      .set('X-Workspace-Id', 'ws_api_test');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(res.body).toHaveProperty('engine');
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  test('GET /api/v1/telemetry/pings returns stored pings from multi-db adapter', async () => {
    const res = await request(app)
      .get('/api/v1/telemetry/pings?workspace_id=ws_api_test')
      .set('X-Workspace-Id', 'ws_api_test');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(res.body).toHaveProperty('engine');
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  test('GET /api/v1/telemetry/stream/stats returns connection metrics', async () => {
    const res = await request(app).get('/api/v1/telemetry/stream/stats');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(res.body.data).toHaveProperty('totalActiveSessions');
  });

  test('GET /api/v1/telemetry/stream/channels returns active channels list', async () => {
    const res = await request(app).get('/api/v1/telemetry/stream/channels');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  test('POST /api/v1/telemetry/broadcast streams custom message', async () => {
    const res = await request(app)
      .post('/api/v1/telemetry/broadcast')
      .set('X-Workspace-Id', 'ws_api_test')
      .send({
        event_type: 'LOG_STREAM',
        message: 'System maintenance scheduled',
        agent_id: 'sys-admin'
      });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(res.body.data.message).toBe('System maintenance scheduled');
  });

  test('GET /api/health returns 200 healthy status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('healthy');
    expect(res.body.version).toBe('1.6.0');
  });
});
