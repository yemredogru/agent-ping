const assert = require('assert');
const workflowEngineService = require('../src/services/workflow_engine_service');
const eventSourcingService = require('../src/services/event_sourcing_service');
const stateReconstitutionService = require('../src/services/state_reconstitution_service');

async function runV32EngineTests() {
  console.log('🧪 Starting Agent-Ping v3.2.0 Engine Verification Test Suite...\n');

  // 1. Autonomous Distributed Agent Workflow Engine
  console.log('1. Testing Autonomous Distributed Agent Workflow Engine...');
  const dispatchRes = workflowEngineService.dispatchWorkflow({
    workspace_id: 'ws_v32_test',
    workflow_name: 'Distributed Multi-Agent Synthesis',
    steps: [
      { step_id: 'step_1', name: 'Data Ingestion', agent_id: 'agent_ingest', action: 'INGEST' },
      { step_id: 'step_2', name: 'LLM Reasoning', agent_id: 'agent_reason', depends_on: ['step_1'], action: 'REASON' },
      { step_id: 'step_3', name: 'Output Verification', agent_id: 'agent_verifier', depends_on: ['step_2'], action: 'VERIFY' }
    ],
    metadata: { priority: 'HIGH', env: 'production' }
  });

  assert.ok(dispatchRes.workflow_id);
  assert.strictEqual(dispatchRes.workspace_id, 'ws_v32_test');
  assert.strictEqual(dispatchRes.status, 'SUCCESS');
  assert.strictEqual(dispatchRes.total_steps, 3);
  assert.strictEqual(dispatchRes.completed_steps, 3);
  assert.strictEqual(dispatchRes.steps.length, 3);
  assert.strictEqual(dispatchRes.steps[1].depends_on[0], 'step_1');

  // Fetch workflow
  const fetchedWf = workflowEngineService.getWorkflow(dispatchRes.workflow_id);
  assert.strictEqual(fetchedWf.found, true);
  assert.strictEqual(fetchedWf.workflow_name, 'Distributed Multi-Agent Synthesis');

  // Cancel workflow test
  const cancelRes = workflowEngineService.cancelWorkflow(dispatchRes.workflow_id, 'GOAL_ACHIEVED');
  assert.strictEqual(cancelRes.status, 'CANCELLED');
  assert.strictEqual(cancelRes.reason, 'GOAL_ACHIEVED');

  const cancelledFetch = workflowEngineService.getWorkflow(dispatchRes.workflow_id);
  assert.strictEqual(cancelledFetch.status, 'CANCELLED');
  assert.strictEqual(cancelledFetch.cancellation_reason, 'GOAL_ACHIEVED');
  console.log('   ✅ Autonomous Distributed Agent Workflow Engine tests passed.');

  // 2. Cross-Cluster Event Sourcing & Commit Log Engine
  console.log('\n2. Testing Cross-Cluster Event Sourcing & Commit Log Engine...');
  const evt1 = eventSourcingService.appendEvent({
    workspace_id: 'ws_v32_es',
    agent_id: 'leader_agent',
    event_type: 'AGENT_INITIALIZED',
    payload: { state: 'READY', tasks: 0 },
    cluster_id: 'cluster_us_east'
  });

  const evt2 = eventSourcingService.appendEvent({
    workspace_id: 'ws_v32_es',
    agent_id: 'leader_agent',
    event_type: 'TASK_ASSIGNED',
    payload: { task: 'task_001', tokens: 1500 },
    cluster_id: 'cluster_us_east'
  });

  const evt3 = eventSourcingService.appendEvent({
    workspace_id: 'ws_v32_es',
    agent_id: 'leader_agent',
    event_type: 'TASK_COMPLETED',
    payload: { task: 'task_001', status: 'COMPLETED', result: 'OK' },
    cluster_id: 'cluster_eu_central'
  });

  assert.ok(evt1.offset >= 1);
  assert.strictEqual(evt2.offset, evt1.offset + 1);
  assert.strictEqual(evt3.offset, evt2.offset + 1);
  assert.strictEqual(evt2.prev_hash, evt1.hash);
  assert.strictEqual(evt3.prev_hash, evt2.hash);

  // Read event stream slice
  const streamSlice = eventSourcingService.getStream({
    workspace_id: 'ws_v32_es',
    from_offset: evt1.offset,
    limit: 10
  });

  assert.strictEqual(streamSlice.workspace_id, 'ws_v32_es');
  assert.strictEqual(streamSlice.returned_count, 3);
  assert.strictEqual(streamSlice.events[0].offset, evt1.offset);
  assert.strictEqual(streamSlice.events[2].offset, evt3.offset);

  // Event Replay & State Reconstruction
  const replayRes = eventSourcingService.replayEvents({
    workspace_id: 'ws_v32_es',
    from_offset: evt1.offset,
    to_offset: evt3.offset
  });

  assert.strictEqual(replayRes.workspace_id, 'ws_v32_es');
  assert.strictEqual(replayRes.replayed_events_count, 3);
  assert.strictEqual(replayRes.integrity_verified, true);
  assert.strictEqual(replayRes.reconstructed_state.task, 'task_001');
  assert.strictEqual(replayRes.reconstructed_state.status, 'COMPLETED');
  assert.strictEqual(replayRes.reconstructed_state.result, 'OK');
  console.log('   ✅ Cross-Cluster Event Sourcing & Commit Log Engine tests passed.');

  // 3. Real-Time Agent State Reconstitution Fabric
  console.log('\n3. Testing Real-Time Agent State Reconstitution Fabric...');
  const snapshot1 = stateReconstitutionService.createSnapshot({
    workspace_id: 'ws_v32_sr',
    agent_id: 'sentinel_master',
    state_data: {
      active_context: { model: 'gpt-4o', system_prompt: 'You are Sentinel' },
      memory_buffer: ['mem_1', 'mem_2'],
      current_step: 4
    }
  });

  assert.ok(snapshot1.snapshot_id);
  assert.strictEqual(snapshot1.workspace_id, 'ws_v32_sr');
  assert.strictEqual(snapshot1.agent_id, 'sentinel_master');
  assert.strictEqual(snapshot1.version, '3.2.0');
  assert.ok(snapshot1.checksum);

  // Rehydrate state
  const rehydration = stateReconstitutionService.rehydrateState({
    workspace_id: 'ws_v32_sr',
    agent_id: 'sentinel_master',
    snapshot_id: snapshot1.snapshot_id
  });

  assert.ok(rehydration.rehydration_id);
  assert.strictEqual(rehydration.workspace_id, 'ws_v32_sr');
  assert.strictEqual(rehydration.agent_id, 'sentinel_master');
  assert.strictEqual(rehydration.base_snapshot_id, snapshot1.snapshot_id);
  assert.strictEqual(rehydration.status, 'REHYDRATION_SUCCESSFUL');
  assert.strictEqual(rehydration.rehydrated_state.current_step, 4);
  assert.strictEqual(rehydration.rehydrated_state.active_context.model, 'gpt-4o');

  // Fabric status
  const fabricStatus = stateReconstitutionService.getFabricStatus('ws_v32_sr');
  assert.strictEqual(fabricStatus.workspace_id, 'ws_v32_sr');
  assert.strictEqual(fabricStatus.total_snapshots, 1);
  assert.strictEqual(fabricStatus.total_rehydrations, 1);
  assert.strictEqual(fabricStatus.status, 'HEALTHY');
  console.log('   ✅ Real-Time Agent State Reconstitution Fabric tests passed.');

  console.log('\n🎉 ALL AGENT-PING V3.2.0 ENGINE VERIFICATION TESTS PASSED SUCCESSFULLY!\n');
}

if (require.main === module) {
  runV32EngineTests().catch(err => {
    console.error('❌ v3.2.0 Engine Verification Tests Failed:', err);
    process.exit(1);
  });
}

module.exports = { runV32EngineTests };
