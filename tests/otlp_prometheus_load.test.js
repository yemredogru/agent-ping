const assert = require('assert');
const http = require('http');
const app = require('../src/app');
const telemetryService = require('../src/services/telemetry_service');
const { StorageAdapter } = require('../src/db/storage_adapter');

async function runOtlpAndPrometheusTests() {
  console.log('⚡ Starting v1.6.0 Prometheus Scraper & OTLP Trace Batch Gateway Verification...');

  // Start HTTP Test Server
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}`;

  try {
    // 1. Validate Prometheus Scraper Integration against http://localhost:port/metrics
    console.log('\n1. Validating Prometheus Scraper Integration against http://localhost:3000/metrics...');
    const metricsRes = await new Promise((resolve, reject) => {
      http.get(`${baseUrl}/metrics`, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ statusCode: res.statusCode, contentType: res.headers['content-type'], body: data }));
      }).on('error', reject);
    });

    assert.strictEqual(metricsRes.statusCode, 200, 'Metrics endpoint should return HTTP 200');
    assert(metricsRes.contentType.includes('text/plain'), 'Content type should be text/plain');
    assert(metricsRes.body.includes('agent_ping_up 1'), 'Metrics must include agent_ping_up gauge');
    assert(metricsRes.body.includes('agent_ping_telemetry_pings_total'), 'Metrics must include agent_ping_telemetry_pings_total');
    assert(metricsRes.body.includes('agent_ping_otlp_traces_total'), 'Metrics must include agent_ping_otlp_traces_total');
    assert(metricsRes.body.includes('agent_ping_memory_rss_bytes'), 'Metrics must include agent_ping_memory_rss_bytes');
    console.log('   ✅ Prometheus scraper endpoint verified successfully format=text/plain; version=0.0.4.');

    // 2. Test memory footprint and latency under continuous OTLP trace batch ingestion
    console.log('\n2. Benchmarking Memory Footprint & Latency under Continuous OTLP Trace Batch Ingestion...');
    
    // Reset/measure baseline memory
    if (global.gc) global.gc();
    const initialMem = process.memoryUsage();
    const batchCount = 500; // 500 batches x 10 spans = 5,000 spans
    const spansPerBatch = 10;
    const latencies = [];

    const mockOtlpBatch = {
      resourceSpans: [
        {
          resource: {
            attributes: [
              { key: 'service.name', value: { stringValue: 'agent-mesh-worker' } },
              { key: 'workspace.id', value: { stringValue: 'ws_otlp_load_test' } }
            ]
          },
          scopeSpans: [
            {
              scope: { name: 'agent-ping-otlp-collector' },
              spans: Array.from({ length: spansPerBatch }).map((_, i) => ({
                traceId: `4bf92f3577b34da6a3ce929d0e0e4736_${i}`,
                spanId: `00f067aa0ba902b7_${i}`,
                name: `llm_completion_step_${i}`,
                kind: 1,
                startTimeUnixNano: `${Date.now()}000000`,
                endTimeUnixNano: `${Date.now() + 15}000000`,
                attributes: [
                  { key: 'llm.model', value: { stringValue: 'gpt-4o' } },
                  { key: 'llm.prompt_tokens', value: { intValue: 500 } },
                  { key: 'llm.completion_tokens', value: { intValue: 200 } }
                ],
                status: { code: 'STATUS_CODE_OK' }
              }))
            }
          ]
        }
      ]
    };

    const startTime = Date.now();

    for (let b = 0; b < batchCount; b++) {
      const bStart = Date.now();
      const res = await telemetryService.processOtlpTraceBatch('ws_otlp_load_test', mockOtlpBatch);
      const elapsed = Date.now() - bStart;
      latencies.push(elapsed);
      assert.strictEqual(res.status, 'success');
      assert.strictEqual(res.spans_ingested, spansPerBatch);
    }

    const totalTimeMs = Date.now() - startTime;
    latencies.sort((a, b) => a - b);
    const p50 = latencies[Math.floor(latencies.length * 0.50)];
    const p95 = latencies[Math.floor(latencies.length * 0.95)];
    const p99 = latencies[Math.floor(latencies.length * 0.99)];

    const finalMem = process.memoryUsage();
    const heapDiffMb = Math.round(((finalMem.heapUsed - initialMem.heapUsed) / 1024 / 1024) * 100) / 100;
    const rssMb = Math.round((finalMem.rss / 1024 / 1024) * 100) / 100;

    console.log(`   📊 OTLP Trace Batch Ingestion Performance Results (${batchCount} batches / ${batchCount * spansPerBatch} spans):`);
    console.log(`      • Total Execution Time: ${totalTimeMs} ms (${Math.round((batchCount * spansPerBatch) / (totalTimeMs / 1000))} spans/sec)`);
    console.log(`      • Latency Profile: P50=${p50}ms | P95=${p95}ms | P99=${p99}ms`);
    console.log(`      • Initial Heap Used: ${Math.round(initialMem.heapUsed / 1024 / 1024 * 100) / 100} MB`);
    console.log(`      • Final Heap Used:   ${Math.round(finalMem.heapUsed / 1024 / 1024 * 100) / 100} MB (Delta: +${heapDiffMb} MB)`);
    console.log(`      • Process RSS:       ${rssMb} MB`);

    assert(p99 < 50, 'P99 OTLP trace batch latency must be under 50ms');
    assert(heapDiffMb < 50, 'Heap memory growth must be bounded under 50MB for 5,000 spans');
    console.log('   ✅ Memory footprint and latency strictly bounded within SRE performance targets.');

    // 3. Validate Prometheus Metrics Counters After Load Test
    console.log('\n3. Verifying Updated Prometheus Metrics State post OTLP load...');
    const postMetricsRes = await new Promise((resolve, reject) => {
      http.get(`${baseUrl}/metrics`, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve(data));
      }).on('error', reject);
    });

    assert(postMetricsRes.includes(`agent_ping_otlp_traces_total ${batchCount}`), `OTLP trace counter must equal ${batchCount}`);
    assert(postMetricsRes.includes(`agent_ping_otlp_spans_total ${batchCount * spansPerBatch}`), `OTLP span counter must equal ${batchCount * spansPerBatch}`);
    console.log('   ✅ Prometheus scraper correctly reflects updated OTLP telemetry counters.');

  } finally {
    server.close();
  }

  console.log('\n🎉 ALL V1.6.0 PROMETHEUS & OTLP GATEWAY VERIFICATION TESTS PASSED!');
}

module.exports = { runOtlpAndPrometheusTests };
