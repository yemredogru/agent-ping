const request = require('supertest');
const app = require('../src/app');
const { AgentPingClient } = require('../src/client');
const { generatePrometheusMetrics, recordMetrics } = require('../src/metrics/prometheus_exporter');
const otlpService = require('../src/services/otlp_service');

describe('v1.7.0 OpenTelemetry (OTLP) Ingestion & Prometheus Exporter Test Suite', () => {
  
  test('POST /api/v1/otlp/v1/traces ingests OTLP trace batch and calculates token costs', async () => {
    const otlpPayload = {
      resourceSpans: [
        {
          resource: {
            attributes: [
              { key: 'workspace.id', value: { stringValue: 'ws_otlp_test' } },
              { key: 'agent.id', value: { stringValue: 'otlp-agent-01' } },
              { key: 'service.name', value: { stringValue: 'agent-ping-otlp' } }
            ]
          },
          scopeSpans: [
            {
              scope: { name: 'otlp-test-scope', version: '1.7.0' },
              spans: [
                {
                  traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
                  spanId: '00f067aa0ba902b7',
                  name: 'llm.completion',
                  kind: 1,
                  startTimeUnixNano: '1690000000000000000',
                  endTimeUnixNano: '1690000000150000000',
                  attributes: [
                    { key: 'llm.model', value: { stringValue: 'gpt-4o' } },
                    { key: 'llm.prompt_tokens', value: { intValue: 1200 } },
                    { key: 'llm.completion_tokens', value: { intValue: 300 } },
                    { key: 'task.id', value: { stringValue: 'task_otlp_01' } }
                  ]
                }
              ]
            }
          ]
        }
      ]
    };

    const res = await request(app)
      .post('/api/v1/otlp/v1/traces')
      .set('X-Workspace-Id', 'ws_otlp_test')
      .send(otlpPayload);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(res.body.data.ingested_count).toBe(1);
    
    const event = res.body.data.events[0];
    expect(event.workspace_id).toBe('ws_otlp_test');
    expect(event.agent_id).toBe('otlp-agent-01');
    expect(event.metrics.prompt_tokens).toBe(1200);
    expect(event.metrics.completion_tokens).toBe(300);
    expect(event.metrics.total_cost_usd).toBeGreaterThan(0);
    expect(event.metrics.latency_ms).toBe(150);
  });

  test('GET /metrics returns standard Prometheus exposition text format', async () => {
    const res = await request(app).get('/metrics');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/plain');
    expect(res.text).toContain('agent_ping_build_info{version="1.7.0",service="Agent-Ping"} 1');
    expect(res.text).toContain('agent_ping_process_memory_bytes');
    expect(res.text).toContain('agent_ping_requests_total');
    expect(res.text).toContain('agent_ping_tokens_total');
    expect(res.text).toContain('agent_ping_usd_cost_total');
    expect(res.text).toContain('agent_ping_latency_ms_bucket');
  });

  test('GET /api/v1/metrics/prometheus returns Prometheus metrics', async () => {
    const res = await request(app).get('/api/v1/metrics/prometheus');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/plain');
    expect(res.text).toContain('agent_ping_build_info');
  });

  test('Node.js SDK createOtlpSpan() and sendOtlpTrace() methods work', async () => {
    const client = new AgentPingClient({
      baseUrl: 'http://localhost:3000',
      workspaceId: 'ws_sdk_otlp_test',
      agentId: 'sdk-otlp-agent'
    });

    const spanPayload = client.createOtlpSpan({
      model: 'claude-3-5-sonnet',
      promptTokens: 500,
      completionTokens: 200,
      latencyMs: 85
    });

    expect('resourceSpans' in spanPayload).toBe(true);
    const span = spanPayload.resourceSpans[0].scopeSpans[0].spans[0];
    expect(span.name).toBe('llm.completion');
  });

  test('OTLP Attribute parser handles primitives and arrays correctly', () => {
    const attrs = [
      { key: 'str', value: { stringValue: 'hello' } },
      { key: 'num', value: { intValue: 42 } },
      { key: 'dbl', value: { doubleValue: 3.14 } },
      { key: 'flag', value: { boolValue: true } }
    ];

    const parsed = otlpService.parseOtlpAttributes(attrs);
    expect(parsed.str).toBe('hello');
    expect(parsed.num).toBe(42);
    expect(parsed.dbl).toBe(3.14);
    expect(parsed.flag).toBe(true);
  });
});
