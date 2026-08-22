const assert = require('assert');
const {
  StorageAdapter,
  createStorageAdapter,
  MemoryStorageAdapter,
  SQLiteStorageAdapter,
  PostgresStorageAdapter
} = require('../src/db/storage_adapter');

async function runMultiDbStorageTests() {
  console.log('📦 Starting Multi-DB Infrastructure & Storage Failover Verification Suite...\n');

  // --- Subtask 1: Validate PostgreSQL vs SQLite vs In-Memory Engine Configs ---
  console.log('1. Validating PostgreSQL vs SQLite vs In-Memory Storage Adapters...');

  // 1a. In-Memory Storage Adapter
  const memoryAdapter = createStorageAdapter('memory', { maxItems: 1000 });
  await memoryAdapter.init();
  assert.strictEqual(memoryAdapter.getEngineType(), 'memory');

  const memEvent = await memoryAdapter.saveTelemetryEvent({
    workspace_id: 'ws_mem_test',
    agent_id: 'mem_agent',
    event_type: 'TOKEN_STREAM',
    payload: { prompt_tokens: 100, completion_tokens: 50 }
  });
  assert.strictEqual(memEvent.workspace_id, 'ws_mem_test');

  const memEvents = await memoryAdapter.getTelemetryEvents({ workspace_id: 'ws_mem_test' });
  assert.strictEqual(memEvents.length, 1);

  const memPing = await memoryAdapter.savePing({
    workspace_id: 'ws_mem_test',
    agent_name: 'mem_agent',
    task_id: 'task_mem_01',
    status: 'COMPLETED',
    model: 'gpt-4o',
    prompt_tokens: 100,
    completion_tokens: 50,
    usd_cost: 0.001
  });
  assert.strictEqual(memPing.status, 'COMPLETED');

  const memPings = await memoryAdapter.getPings({ workspace_id: 'ws_mem_test' });
  assert.strictEqual(memPings.length, 1);

  const memViol = await memoryAdapter.saveGuardrailViolation({
    workspace_id: 'ws_mem_test',
    agent_name: 'mem_agent',
    task_id: 'task_mem_01',
    violation_type: 'TOKEN_BUDGET_EXCEEDED',
    action_taken: 'TERMINATE',
    details: { limit: 500000, actual: 550000 }
  });
  assert.strictEqual(memViol.violation_type, 'TOKEN_BUDGET_EXCEEDED');
  console.log('   ✅ MemoryStorageAdapter CRUD operations verified.');

  // 1b. SQLite Storage Adapter
  const sqliteAdapter = createStorageAdapter('sqlite', { dbPath: ':memory:' });
  await sqliteAdapter.init();
  assert.strictEqual(sqliteAdapter.getEngineType(), 'sqlite');

  const sqlEvent = await sqliteAdapter.saveTelemetryEvent({
    workspace_id: 'ws_sql_test',
    agent_id: 'sqlite_agent',
    event_type: 'GUARDRAIL_ALERT',
    payload: { alert_level: 'HIGH' }
  });
  assert.strictEqual(sqlEvent.workspace_id, 'ws_sql_test');

  const sqlEvents = await sqliteAdapter.getTelemetryEvents({ workspace_id: 'ws_sql_test' });
  assert.strictEqual(sqlEvents.length, 1);
  await sqliteAdapter.close();
  console.log('   ✅ SQLiteStorageAdapter CRUD operations verified.');

  // 1c. PostgreSQL Storage Adapter with Graceful Fallback
  const pgAdapter = createStorageAdapter('postgres');
  await pgAdapter.init();
  assert.strictEqual(pgAdapter.getEngineType(), 'postgres');
  console.log('   ✅ PostgresStorageAdapter initialized.');

  // --- Subtask 2: Execute Database Connection Pool & Failover Resilience Tests ---
  console.log('\n2. Testing Database Connection Pool & Failover Resilience...');

  // Mock a failing postgres pool to trigger runtime storage failover
  const mockFailingPgDb = {
    pool: { ended: false },
    query: async () => {
      throw new Error('Connection terminated unexpectedly: PG_POOL_TIMEOUT');
    }
  };

  const failoverPgAdapter = new PostgresStorageAdapter({ postgresDb: mockFailingPgDb });
  await failoverPgAdapter.init();

  // Ingest telemetry ping under DB query failure scenario
  const failoverEvent = await failoverPgAdapter.saveTelemetryEvent({
    workspace_id: 'ws_failover_test',
    agent_id: 'failover_agent',
    event_type: 'TOKEN_STREAM',
    payload: { prompt_tokens: 500 }
  });

  assert.ok(failoverEvent, 'Event should be saved despite PostgreSQL query failure');
  assert.strictEqual(failoverEvent.workspace_id, 'ws_failover_test');

  const failoverPings = await failoverPgAdapter.getPings({ workspace_id: 'ws_failover_test' });
  assert.ok(Array.isArray(failoverPings), 'getPings should return array from fallback storage');
  console.log('   ✅ PostgreSQL Failover successfully caught connection error and saved event in Memory fallback.');

  // Dynamic engine switching test
  await StorageAdapter.setEngine('memory');
  assert.strictEqual(StorageAdapter.getEngineType(), 'memory');
  await StorageAdapter.setEngine('sqlite', { dbPath: ':memory:' });
  assert.strictEqual(StorageAdapter.getEngineType(), 'sqlite');
  console.log('   ✅ StorageAdapterManager dynamic engine switching verified.');

  // --- Subtask 3: Verify Memory Footprint ---
  console.log('\n3. Benchmarking & Verifying Memory Footprint across 10,000 Ingested Items...');
  
  // Reset engine to MemoryStorageAdapter for load footprint audit
  const memoryTestEngine = new MemoryStorageAdapter({ maxItems: 10000 });
  await memoryTestEngine.init();

  // Force garbage collection if available or take initial snapshot
  if (global.gc) global.gc();
  const initialMem = process.memoryUsage();

  const itemBatchCount = 10000;
  for (let i = 0; i < itemBatchCount; i++) {
    await memoryTestEngine.saveTelemetryEvent({
      workspace_id: `ws_mem_load_${i % 50}`,
      agent_id: `agent_${i % 10}`,
      event_type: 'TOKEN_STREAM',
      payload: { iteration: i, timestamp: Date.now() }
    });
  }

  const finalMem = process.memoryUsage();
  const heapUsedDiffMb = (finalMem.heapUsed - initialMem.heapUsed) / (1024 * 1024);
  const rssMb = finalMem.rss / (1024 * 1024);

  console.log(`   📊 Memory Benchmark Results for 10,000 Events:`);
  console.log(`      • Initial Heap Used: ${(initialMem.heapUsed / 1024 / 1024).toFixed(2)} MB`);
  console.log(`      • Final Heap Used:   ${(finalMem.heapUsed / 1024 / 1024).toFixed(2)} MB`);
  console.log(`      • Heap Growth:       +${heapUsedDiffMb.toFixed(2)} MB`);
  console.log(`      • Total Process RSS: ${rssMb.toFixed(2)} MB`);

  assert.ok(heapUsedDiffMb < 35, `Heap growth for 10,000 items (+${heapUsedDiffMb.toFixed(2)} MB) must be < 35 MB`);
  assert.ok(rssMb < 256, `Process RSS (${rssMb.toFixed(2)} MB) must be < 256 MB production SLA ceiling`);
  console.log('   ✅ Memory footprint remains strictly bounded within SRE operational parameters.');

  console.log('\n🎉 MULTI-DB STORAGE INFRASTRUCTURE & FAILOVER TESTS PASSED SUCCESSFULLY!');
}

if (typeof describe === 'function') {
  describe('Multi-DB Infrastructure & Storage Failover Suite', () => {
    test('executes all multi-db storage, connection pool failover, and memory footprint tests', async () => {
      await runMultiDbStorageTests();
    }, 30000);
  });
}

if (require.main === module) {
  runMultiDbStorageTests().catch((err) => {
    console.error('\n❌ Multi-DB Storage Tests Failed:', err);
    process.exit(1);
  });
}

module.exports = { runMultiDbStorageTests };
