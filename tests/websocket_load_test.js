const assert = require('assert');
const http = require('http');
const WebSocket = require('ws');
const app = require('../src/app');
const config = require('../src/config');
const sessionManager = require('../src/websocket/session_manager');
const { initWebSocketServer, broadcastToWorkspace, stopWebSocketServer } = require('../src/websocket/server');
const pubSubAdapter = require('../src/pubsub/redis_adapter');

async function runLoadAndBackpressureTests() {
  console.log('⚡ Starting WebSocket 50k Concurrency & Backpressure Load Verification...\n');

  // --- 1. Session Manager 50,000 Concurrent Connections Scale Test ---
  console.log('1. Simulating 50,000 Concurrent WebSocket Sessions in SessionManager...');
  const initialSessions = sessionManager.getStats().totalActiveSessions;
  const simulatedCount = 50000;
  const startTime = Date.now();

  const mockWs = { readyState: 1, send: () => {}, bufferedAmount: 0 };

  for (let i = 0; i < simulatedCount; i++) {
    const wsId = `ws_scale_${i % 100}`; // 100 workspaces, 500 agents each
    sessionManager.registerSession(mockWs, {
      sessionId: `sim_sess_${i}`,
      workspaceId: wsId,
      agentId: `agent_${i}`
    });
  }

  const durationMs = Date.now() - startTime;
  const stats = sessionManager.getStats();

  assert.strictEqual(stats.totalActiveSessions, initialSessions + simulatedCount, `Should hold ${initialSessions + simulatedCount} active sessions`);
  assert.ok(stats.activeWorkspacesCount >= 100, 'Should have at least 100 active workspaces');
  console.log(`   ✅ Successfully registered 50,000 concurrent sessions in ${durationMs}ms.`);
  console.log(`   📊 Stats: ${stats.totalActiveSessions} total active sessions across ${stats.activeWorkspacesCount} workspaces.`);

  // Lookup benchmark across 50k sessions
  const lookupStart = Date.now();
  const matches = sessionManager.getMatchingSessions('ws_scale_42', { event_type: 'TOKEN_STREAM' });
  const lookupMs = Date.now() - lookupStart;
  assert.strictEqual(matches.length, 500, 'Workspace ws_scale_42 should match 500 sessions');
  console.log(`   ✅ 50,000 session index lookup executed in ${lookupMs}ms (500 matched sessions).`);

  // Clean up simulated scale sessions
  for (let i = 0; i < simulatedCount; i++) {
    sessionManager.unregisterSession(`sim_sess_${i}`);
  }
  assert.strictEqual(sessionManager.getStats().totalActiveSessions, initialSessions, 'All simulated sessions cleaned up');

  // --- 2. WebSocket Backpressure Control Test ---
  console.log('\n2. Testing WebSocket Backpressure Drop Policy (>128KB buffer threshold)...');

  let activeFrameReceived = false;
  let slowFrameReceived = false;

  // Mock socket for normal/active consumer
  const activeWs = {
    readyState: WebSocket.OPEN,
    bufferedAmount: 10 * 1024, // 10 KB (Normal)
    send: () => { activeFrameReceived = true; }
  };

  // Mock socket for slow/congested consumer
  const slowWs = {
    readyState: WebSocket.OPEN,
    bufferedAmount: 200 * 1024, // 200 KB (> 128 KB backpressure limit)
    send: () => { slowFrameReceived = true; }
  };

  const activeSession = sessionManager.registerSession(activeWs, {
    sessionId: 'sess_active_01',
    workspaceId: 'ws_bp_test'
  });

  const slowSession = sessionManager.registerSession(slowWs, {
    sessionId: 'sess_slow_02',
    workspaceId: 'ws_bp_test'
  });

  // Broadcast frame to workspace
  const sampleFrame = {
    event_type: 'TOKEN_STREAM',
    workspace_id: 'ws_bp_test',
    agent_id: 'agent_test',
    metrics: { total_tokens: 150, total_cost_usd: 0.001 }
  };

  broadcastToWorkspace('ws_bp_test', sampleFrame);

  assert.strictEqual(activeFrameReceived, true, 'Active socket should receive the broadcast frame');
  assert.strictEqual(slowFrameReceived, false, 'Backpressured slow socket should NOT receive frame (dropped to preserve memory)');
  assert.strictEqual(activeSession.messagesSent, 1, 'Active session message count should be incremented');
  assert.strictEqual(slowSession.messagesSent, 0, 'Slow session message count should remain 0 due to backpressure drop');

  console.log('   ✅ Backpressure control correctly dropped frame for socket exceeding 128KB buffer.');

  // Clean up backpressure test sessions
  sessionManager.unregisterSession('sess_active_01');
  sessionManager.unregisterSession('sess_slow_02');

  // --- 3. Redis Pub/Sub Adapter Verification ---
  console.log('\n3. Verifying Redis Pub/Sub Adapter Connection & Pub/Sub Event Loop...');
  await pubSubAdapter.connect();

  let pubSubReceived = false;
  const testWorkspace = 'ws_pubsub_verify';

  pubSubAdapter.once('telemetry_event', ({ workspaceId, eventData }) => {
    if (workspaceId === testWorkspace && eventData.test_key === 'pubsub_val') {
      pubSubReceived = true;
    }
  });

  await pubSubAdapter.publish(testWorkspace, { test_key: 'pubsub_val' });

  // Small delay for event loop propagation
  await new Promise((r) => setTimeout(r, 50));
  assert.strictEqual(pubSubReceived, true, 'Telemetry Pub/Sub event should be distributed and received');
  console.log(`   ✅ Pub/Sub distribution active (Redis Active: ${pubSubAdapter.isRedisActive}).`);

  console.log('\n🎉 ALL 50K LOAD & BACKPRESSURE VERIFICATION TESTS PASSED SUCCESSFULLY!');
}

if (typeof describe === 'function') {
  describe('WebSocket 50k Concurrency & Backpressure Load Suite', () => {
    test('executes 50k load and backpressure tests', async () => {
      await runLoadAndBackpressureTests();
    }, 30000);
  });
}

if (require.main === module) {
  runLoadAndBackpressureTests().catch((err) => {
    console.error('\n❌ Load Test Failed:', err);
    process.exit(1);
  });
}

module.exports = { runLoadAndBackpressureTests };
