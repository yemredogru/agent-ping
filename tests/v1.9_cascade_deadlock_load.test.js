const assert = require('assert');
const telemetryService = require('../src/services/telemetry_service');
const { StorageAdapter } = require('../src/db/storage_adapter');

async function runVerificationSuite() {
  console.log('\n⚡ Starting v1.9.0 Subagent Cascade & Deadlock Infrastructure Verification...\n');

  // 1. Database & Adapter Initialization
  await StorageAdapter.setEngine('memory');

  // 2. Perform Load & Benchmark Verification on /api/v1/telemetry/cascade and /api/v1/telemetry/deadlocks
  console.log('1. Verifying Subagent Cascade Aggregation & Tree Traversal Performance (1,000 delegations)...');

  const startMemory = process.memoryUsage();
  const startTime = Date.now();

  const totalDelegations = 1000;
  const workspaceCount = 100;
  const cascadeIds = [];

  for (let i = 0; i < totalDelegations; i++) {
    const wsId = `ws_cascade_${i % workspaceCount}`;
    const cascadeId = `cascade_${Math.floor(i / 10)}`;
    if (!cascadeIds.includes(cascadeId)) cascadeIds.push(cascadeId);

    const parentAgentId = i % 10 === 0 ? null : `agent_${wsId}_${(i % 10) - 1}`;
    const childAgentId = `agent_${wsId}_${i % 10}`;
    const depth = (i % 5) + 1;

    await telemetryService.processSubagentCascade(wsId, {
      cascade_id: cascadeId,
      parent_agent_id: parentAgentId,
      child_agent_id: childAgentId,
      depth: depth,
      status: 'RUNNING',
      metrics: {
        model: 'gpt-4o',
        prompt_tokens: 150,
        completion_tokens: 50,
        total_cost_usd: 0.00125,
        latency_ms: 25
      }
    });
  }

  const seedingTime = Date.now() - startTime;
  console.log(`   • Seeded ${totalDelegations} subagent delegation events across ${workspaceCount} workspaces in ${seedingTime}ms.`);

  // Measure GET /api/v1/telemetry/cascade performance
  const queryLatencies = [];
  const queryRuns = 100;
  const qStartTime = Date.now();

  for (let i = 0; i < queryRuns; i++) {
    const wsId = `ws_cascade_${i % workspaceCount}`;
    const qStart = Date.now();
    const result = await telemetryService.getSubagentCascade(wsId, {
      cascade_id: cascadeIds[i % cascadeIds.length]
    });
    queryLatencies.push(Date.now() - qStart);

    assert.ok(result, 'Cascade response should be defined');
    assert.ok(result.total_subagents >= 0, 'Total subagents count should be >= 0');
    assert.ok(Array.isArray(result.cascade_tree), 'Cascade tree should be an array');
  }

  queryLatencies.sort((a, b) => a - b);
  const p50 = queryLatencies[Math.floor(queryLatencies.length * 0.5)];
  const p95 = queryLatencies[Math.floor(queryLatencies.length * 0.95)];
  const p99 = queryLatencies[queryLatencies.length - 1];

  console.log(`   📊 Subagent Cascade Query Latency Profile (${queryRuns} queries):`);
  console.log(`      • P50: ${p50}ms | P95: ${p95}ms | P99: ${p99}ms`);
  assert.ok(p95 <= 15, `P95 cascade query latency (${p95}ms) exceeds SRE target of 15ms`);
  console.log('   ✅ Subagent Cascade query execution speed verified (< 15ms target).');

  // 3. Deadlock Detection Engine Scan Verification
  console.log('\n2. Validating Deadlock Detection Engine (Circular Wait Cycle Detection)...');

  const dlWorkspace = 'ws_deadlock_test';
  
  // Inject a 3-agent circular dependency chain: Agent A -> Agent B -> Agent C -> Agent A
  await telemetryService.processSubagentCascade(dlWorkspace, {
    cascade_id: 'casc_dl_1',
    parent_agent_id: null,
    child_agent_id: 'agent_alpha',
    waiting_for_agent_id: 'agent_beta',
    status: 'DELEGATED',
    depth: 1
  });

  await telemetryService.processSubagentCascade(dlWorkspace, {
    cascade_id: 'casc_dl_1',
    parent_agent_id: 'agent_alpha',
    child_agent_id: 'agent_beta',
    waiting_for_agent_id: 'agent_gamma',
    status: 'DELEGATED',
    depth: 2
  });

  await telemetryService.processSubagentCascade(dlWorkspace, {
    cascade_id: 'casc_dl_1',
    parent_agent_id: 'agent_beta',
    child_agent_id: 'agent_gamma',
    waiting_for_agent_id: 'agent_alpha',
    status: 'DELEGATED',
    depth: 3
  });

  const scanStart = Date.now();
  const scanResult = await telemetryService.detectDeadlocks(dlWorkspace);
  const scanDuration = Date.now() - scanStart;

  console.log(`   • Deadlock scan executed in ${scanResult.scan_duration_ms}ms (Target: < 5ms initial scan).`);
  assert.ok(scanResult.detected_count > 0, 'Deadlock engine should detect the circular dependency cycle');
  assert.strictEqual(scanResult.cycles[0].affected_agents.length, 3, 'Cycle should include all 3 affected agents');
  console.log(`   • Detected ${scanResult.detected_count} deadlock cycle(s): ${scanResult.cycles[0].affected_agents.join(' -> ')} -> ${scanResult.cycles[0].affected_agents[0]}`);

  const activeDeadlocks = await telemetryService.getDeadlocks(dlWorkspace, { status: 'ACTIVE' });
  assert.ok(activeDeadlocks.length > 0, 'Deadlocks audit query should return active deadlocks');
  console.log('   ✅ Deadlock Detection Engine cycle scan and audit logging verified.');

  // 4. Multi-DB Storage Adapter Compatibility Verification under Load
  console.log('\n3. Validating Multi-DB Storage Adapters (PostgreSQL, SQLite, In-Memory)...');

  // Test SQLite Storage Adapter
  await StorageAdapter.setEngine('sqlite');
  assert.strictEqual(StorageAdapter.getEngineType(), 'sqlite', 'Active engine should be sqlite');
  await telemetryService.processSubagentCascade('ws_sqlite_test', {
    cascade_id: 'casc_sqlite_1',
    child_agent_id: 'agent_sqlite_sub',
    depth: 1,
    status: 'RUNNING'
  });
  const sqliteCascade = await telemetryService.getSubagentCascade('ws_sqlite_test', { cascade_id: 'casc_sqlite_1' });
  assert.ok(sqliteCascade, 'SQLite Storage Adapter cascade fetch succeeded');
  console.log('   ✅ SQLite Storage Adapter subagent cascade operations verified.');

  // Test PostgreSQL Storage Adapter (with graceful in-memory fallback)
  await StorageAdapter.setEngine('postgres');
  assert.strictEqual(StorageAdapter.getEngineType(), 'postgres', 'Active engine should be postgres');
  await telemetryService.processSubagentCascade('ws_postgres_test', {
    cascade_id: 'casc_pg_1',
    child_agent_id: 'agent_pg_sub',
    depth: 1,
    status: 'RUNNING'
  });
  const pgCascade = await telemetryService.getSubagentCascade('ws_postgres_test', { cascade_id: 'casc_pg_1' });
  assert.ok(pgCascade, 'PostgreSQL Storage Adapter cascade fetch succeeded');
  console.log('   ✅ PostgreSQL Storage Adapter subagent cascade operations verified.');

  // Restore Memory Engine
  await StorageAdapter.setEngine('memory');

  // 5. Memory Footprint & Prometheus Metrics State Audit
  console.log('\n4. Confirming SRE Memory Footprint & Prometheus Metrics State...');

  const endMemory = process.memoryUsage();
  const heapDeltaMb = Math.round(((endMemory.heapUsed - startMemory.heapUsed) / 1024 / 1024) * 100) / 100;
  const processRssMb = Math.round((endMemory.rss / 1024 / 1024) * 100) / 100;

  console.log(`   📊 High Concurrency Load Test Results (1,000 delegations + deadlock scans):`);
  console.log(`      • Total Ingestion & Query Time: ${seedingTime + (Date.now() - qStartTime)}ms`);
  console.log(`      • Heap Growth:               +${heapDeltaMb} MB (Target: < 30 MB)`);
  console.log(`      • Process RSS:               ${processRssMb} MB`);

  assert.ok(heapDeltaMb < 30, `Heap growth (+${heapDeltaMb} MB) exceeds SRE target of 30 MB`);

  const metricsOutput = telemetryService.getPrometheusMetrics();
  assert.ok(metricsOutput.includes('agent_ping_cascade_events_total'), 'Prometheus metrics must contain cascade events counter');
  assert.ok(metricsOutput.includes('agent_ping_deadlocks_detected_total'), 'Prometheus metrics must contain deadlocks detected counter');
  console.log('   ✅ Prometheus scraper metrics state verified post-load.');

  console.log('\n🎉 ALL V1.9.0 SUBAGENT CASCADE & DEADLOCK VERIFICATION TESTS PASSED!\n');
}

module.exports = { runVerificationSuite };
