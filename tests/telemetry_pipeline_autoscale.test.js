const assert = require('assert');
const { pipelineService, swarmAutoScaler } = require('../src/services/pipeline_service');
const { StorageAdapter } = require('../src/db/storage_adapter');

async function runPipelineAutoscaleTests() {
  console.log('🧪 Starting Telemetry Event Pipeline & Swarm Auto-Scaling Verification Suite (v2.7.0)...\n');

  // -------------------------------------------------------------
  // 1. Stage-Based Telemetry Event Pipeline Tests
  // -------------------------------------------------------------
  console.log('1. Testing Stage-Based Telemetry Processing Pipeline...');
  const defaultStages = pipelineService.getStages('ws_pipe_test');
  assert.strictEqual(defaultStages.length, 4, 'Should have 4 default pipeline stages');
  assert.strictEqual(defaultStages[0].stage_type, 'INGEST');
  assert.strictEqual(defaultStages[1].stage_type, 'FILTER');
  assert.strictEqual(defaultStages[2].stage_type, 'TRANSFORM');
  assert.strictEqual(defaultStages[3].stage_type, 'DISPATCH');

  // Ingest normal event
  const ingestRes = pipelineService.ingestPipelineEvent({
    workspace_id: 'ws_pipe_test',
    event_type: 'AGENT_TASK_COMPLETED',
    agent_id: 'architect_agent',
    payload: { task: 'v2.7.0 release' },
    tags: ['v2.7.0', 'autoscale']
  });

  assert.strictEqual(ingestRes.status, 'PROCESSED', 'Pipeline event should be processed');
  assert.strictEqual(ingestRes.total_stages, 4, 'Should execute all 4 stages');
  assert.strictEqual(typeof ingestRes.latency_ms, 'number', 'Should record latency_ms');

  // Dynamic pipeline stage registration with priority ordering
  const regRes = pipelineService.registerPipelineStage({
    workspace_id: 'ws_pipe_test',
    stage_name: 'Custom Security Sanitizer',
    stage_type: 'FILTER',
    priority: 2,
    config: { sanitize_pii: true }
  });
  assert.strictEqual(regRes.status, 'SUCCESS');
  const updatedStages = pipelineService.getStages('ws_pipe_test');
  assert.strictEqual(updatedStages.length, 5, 'Should now have 5 stages');

  // Test event dropping stage
  const dropEventRes = pipelineService.ingestPipelineEvent({
    workspace_id: 'ws_pipe_test',
    event_type: 'SPAM_LOG',
    agent_id: 'bad_agent',
    payload: { drop_event: true }
  });
  assert.strictEqual(dropEventRes.status, 'DROPPED', 'Event with drop_event flag should be dropped by filter stage');

  // Check pipeline stats
  const stats = pipelineService.getPipelineStats('ws_pipe_test');
  assert.strictEqual(stats.total_events_ingested, 2);
  assert.strictEqual(stats.total_events_processed, 1);
  assert.strictEqual(stats.total_events_dropped, 1);
  assert.ok(stats.avg_latency_ms >= 0);
  console.log('   ✅ Stage-based telemetry pipeline & drop filter tests passed.');

  // -------------------------------------------------------------
  // 2. Swarm Auto-Scaling Policy Engine Tests
  // -------------------------------------------------------------
  console.log('\n2. Testing Swarm Auto-Scaling Policy Engine...');
  const initStatus = swarmAutoScaler.getAutoscaleStatus('ws_scale_test');
  assert.strictEqual(initStatus.current_workers, 2, 'Default min workers should be 2');
  assert.strictEqual(initStatus.policy.target_events_per_sec, 1000.0);

  // High load scale-up evaluation (>85% utilization or queue_depth > 100)
  const scaleUpDecision = swarmAutoScaler.evaluateSwarmAutoscale({
    workspace_id: 'ws_scale_test',
    current_workers: 2,
    active_agents: 5,
    queue_depth: 150,
    events_per_sec: 2500,
    avg_latency_ms: 45
  });

  assert.strictEqual(scaleUpDecision.action, 'SCALE_UP', 'Should trigger SCALE_UP action under high load');
  assert.ok(scaleUpDecision.recommended_workers > 2, 'Recommended workers should increase');
  console.log(`   📊 Scale-Up Recommendation: ${scaleUpDecision.current_workers} -> ${scaleUpDecision.recommended_workers} workers (${scaleUpDecision.scaling_reason})`);

  // Cooldown window verification
  const cooldownDecision = swarmAutoScaler.evaluateSwarmAutoscale({
    workspace_id: 'ws_scale_test',
    current_workers: scaleUpDecision.recommended_workers,
    active_agents: 5,
    queue_depth: 0,
    events_per_sec: 100,
    avg_latency_ms: 10
  });

  assert.strictEqual(cooldownDecision.action, 'COOLDOWN', 'Should enforce COOLDOWN window');

  // Policy update test
  const policyUpdate = swarmAutoScaler.updatePolicy({
    workspace_id: 'ws_scale_test',
    min_workers: 4,
    max_workers: 100,
    target_events_per_sec: 2000,
    scale_up_threshold: 0.80,
    scale_down_threshold: 0.20,
    cooldown_ms: 5000
  });
  assert.strictEqual(policyUpdate.status, 'SUCCESS');
  assert.strictEqual(policyUpdate.policy.min_workers, 4);
  assert.strictEqual(policyUpdate.policy.max_workers, 100);
  assert.strictEqual(policyUpdate.policy.target_events_per_sec, 2000);
  console.log('   ✅ Swarm Auto-Scaling Policy Engine evaluation & cooldown tests passed.');

  // -------------------------------------------------------------
  // 3. Multi-DB Storage Adapter Persistence for Pipeline & Autoscale
  // -------------------------------------------------------------
  console.log('\n3. Testing Storage Adapter Persistence for Pipeline Stages & Autoscale Policies...');

  // MemoryStorageAdapter test
  await StorageAdapter.setEngine('memory');
  const savedStageMem = await StorageAdapter.savePipelineStage({
    workspace_id: 'ws_db_test',
    stage_name: 'Memory Stage',
    stage_type: 'TRANSFORM',
    priority: 15
  });
  assert.strictEqual(savedStageMem.stage_name, 'Memory Stage');

  const fetchedStagesMem = await StorageAdapter.getPipelineStages({ workspace_id: 'ws_db_test' });
  assert.strictEqual(fetchedStagesMem.length, 1);
  assert.strictEqual(fetchedStagesMem[0].stage_name, 'Memory Stage');

  const savedPolMem = await StorageAdapter.saveAutoscalePolicy({
    workspace_id: 'ws_db_test',
    min_workers: 3,
    max_workers: 30,
    target_events_per_sec: 1500
  });
  assert.strictEqual(savedPolMem.min_workers, 3);

  const fetchedPolMem = await StorageAdapter.getAutoscalePolicy({ workspace_id: 'ws_db_test' });
  assert.strictEqual(fetchedPolMem.min_workers, 3);
  assert.strictEqual(fetchedPolMem.max_workers, 30);

  // SQLiteStorageAdapter test
  await StorageAdapter.setEngine('sqlite', { dbPath: ':memory:' });
  const savedStageSqlite = await StorageAdapter.savePipelineStage({
    workspace_id: 'ws_sqlite_test',
    stage_name: 'SQLite Stage',
    stage_type: 'FILTER',
    priority: 8
  });
  assert.strictEqual(savedStageSqlite.stage_name, 'SQLite Stage');

  const fetchedStagesSqlite = await StorageAdapter.getPipelineStages({ workspace_id: 'ws_sqlite_test' });
  assert.strictEqual(fetchedStagesSqlite.length, 1);
  assert.strictEqual(fetchedStagesSqlite[0].stage_name, 'SQLite Stage');

  const savedPolSqlite = await StorageAdapter.saveAutoscalePolicy({
    workspace_id: 'ws_sqlite_test',
    min_workers: 5,
    max_workers: 40,
    target_events_per_sec: 1800
  });
  assert.strictEqual(savedPolSqlite.min_workers, 5);

  const fetchedPolSqlite = await StorageAdapter.getAutoscalePolicy({ workspace_id: 'ws_sqlite_test' });
  assert.strictEqual(fetchedPolSqlite.min_workers, 5);
  assert.strictEqual(fetchedPolSqlite.max_workers, 40);

  // Reset engine to memory
  await StorageAdapter.setEngine('memory');
  console.log('   ✅ Storage Adapter Persistence for Pipeline & Autoscale tests passed.');

  console.log('\n🎉 ALL V2.7.0 TELEMETRY PIPELINE & AUTOSCALE TESTS PASSED SUCCESSFULLY!');
}

if (require.main === module) {
  runPipelineAutoscaleTests().catch(err => {
    console.error('❌ Pipeline & Autoscale Test Failed:', err);
    process.exit(1);
  });
}

module.exports = { runPipelineAutoscaleTests };
