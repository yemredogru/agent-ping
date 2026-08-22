const assert = require('assert');
const http = require('http');
const { execSync } = require('child_process');
const app = require('../src/app');
const { initWebSocketServer, stopWebSocketServer } = require('../src/websocket/server');
const { StorageAdapter } = require('../src/db/storage_adapter');
const { AgentPingClient, createClient } = require('../src/client/index');

async function runSdkPackageTests() {
  console.log('🧪 Starting Agent-Ping SDK Packages Test Suite (Node.js/TS & Python)...\n');

  // Initialize server for testing
  await StorageAdapter.setEngine('memory');
  const server = http.createServer(app);
  initWebSocketServer(server);

  await new Promise((resolve, reject) => {
    server.listen(0, async () => {
      const port = server.address().port;
      const baseUrl = `http://localhost:${port}`;
      console.log(`📡 SDK Test Server listening on ${baseUrl}...`);

      try {
        // -------------------------------------------------------------
        // PART 1: Node.js / TypeScript SDK Client Tests
        // -------------------------------------------------------------
        console.log('\n1. Testing Node.js / TypeScript SDK Client (src/client/index.js)...');
        const sdkClient = createClient({
          baseUrl: baseUrl,
          workspaceId: 'ws_sdk_test_node',
          agentId: 'node-sdk-agent'
        });

        // 1a. Health Check
        const health = await sdkClient.getHealth();
        assert.strictEqual(health.status, 'healthy');
        assert.strictEqual(health.version, '4.0.0');
        console.log('   ✅ Node SDK getHealth() passed.');

        // 1b. Send Ping
        const pingRes = await sdkClient.sendPing({
          model: 'gpt-4o',
          prompt_tokens: 1000000,
          completion_tokens: 1000000,
          task_id: 'task_sdk_node_01'
        });
        assert.strictEqual(pingRes.status, 'success');
        assert.strictEqual(pingRes.data.metrics.total_cost_usd, 12.50);
        console.log('   ✅ Node SDK sendPing() with USD token pricing calculation passed.');

        // 1c. Custom Event Broadcast
        const bcastRes = await sdkClient.broadcast({
          event_type: 'GUARDRAIL_ALERT',
          message: 'High latency detected',
          data: { latency_ms: 1200 }
        });
        assert.strictEqual(bcastRes.status, 'success');
        assert.strictEqual(bcastRes.data.event_type, 'GUARDRAIL_ALERT');
        console.log('   ✅ Node SDK broadcast() passed.');

        // 1d. Get Stream Stats
        const statsRes = await sdkClient.getStreamStats();
        assert.strictEqual(statsRes.status, 'success');
        assert.strictEqual(typeof statsRes.data.totalActiveSessions, 'number');
        console.log('   ✅ Node SDK getStreamStats() passed.');

        // 1e. Get Stored Events & Pings
        const eventsRes = await sdkClient.getEvents({ workspace_id: 'ws_sdk_test_node' });
        assert.strictEqual(eventsRes.status, 'success');
        assert.strictEqual(eventsRes.count > 0, true);

        const pingsRes = await sdkClient.getPings({ workspace_id: 'ws_sdk_test_node' });
        assert.strictEqual(pingsRes.status, 'success');
        assert.strictEqual(pingsRes.count > 0, true);
        console.log('   ✅ Node SDK getEvents() and getPings() storage query endpoints passed.');

        // 1f. WebSocket Telemetry Streaming Integration via SDK
        console.log('   Testing Node SDK WebSocket Streaming integration...');
        let wsAckReceived = false;
        let wsTelemetryReceived = false;

        await new Promise((wsResolve, wsReject) => {
          sdkClient.on('ack', (frame) => {
            assert.strictEqual(frame.status, 'CONNECTED');
            wsAckReceived = true;
            // Send ping to trigger real-time WS telemetry broadcast
            sdkClient.sendPing({
              model: 'gpt-4o',
              prompt_tokens: 500,
              completion_tokens: 200,
              task_id: 'task_ws_stream_01'
            }).catch(wsReject);
          });

          sdkClient.on('telemetry', (frame) => {
            if (frame.event_type === 'TOKEN_STREAM') {
              assert.strictEqual(frame.workspace_id, 'ws_sdk_test_node');
              assert.strictEqual(frame.metrics.total_tokens, 700);
              wsTelemetryReceived = true;
              sdkClient.disconnectWebSocket();
              wsResolve();
            }
          });

          sdkClient.on('error', wsReject);
          sdkClient.connectWebSocket();
        });

        assert.strictEqual(wsAckReceived, true);
        assert.strictEqual(wsTelemetryReceived, true);
        console.log('   ✅ Node SDK connectWebSocket() & real-time telemetry streaming passed.');

        // 1g. Node SDK v2.8.0 Methods (Replay, Probes, Remediation)
        const replayRes = await sdkClient.startTelemetryReplay({
          replay_name: 'test_replay_session',
          session_id: 'sess_sdk_123'
        });
        assert.strictEqual(replayRes.status, 'success');

        const probeRes = await sdkClient.registerSyntheticProbe({
          probe_name: 'test_synthetic_probe',
          endpoint_url: 'https://api.agent-ping.io/health'
        });
        assert.strictEqual(probeRes.status, 'success');

        const probeExecRes = await sdkClient.executeSyntheticProbe({
          probe_name: 'test_synthetic_probe',
          probe_status: 'HEALTHY'
        });
        assert.strictEqual(probeExecRes.status, 'success');

        const remRes = await sdkClient.registerAnomalyRemediationPolicy({
          policy_name: 'test_remediation_policy',
          anomaly_type: 'LATENCY_SPIKE'
        });
        assert.strictEqual(remRes.status, 'success');

        const triggerRes = await sdkClient.triggerAnomalyRemediation({
          policy_name: 'test_remediation_policy',
          anomaly_type: 'LATENCY_SPIKE',
          policy_status: 'TRIGGERED'
        });
        assert.strictEqual(triggerRes.status, 'success');
        console.log('   ✅ Node SDK v2.8.0 Replay, Synthetic Probes, and Remediation methods passed.');

        // -------------------------------------------------------------
        // PART 2: Python SDK Package Verification
        // -------------------------------------------------------------
        console.log('\n2. Testing Python SDK Package (src/client/agent_ping_sdk.py)...');
        await new Promise((pyRes, pyRej) => {
          const { exec } = require('child_process');
          exec(`python tests/test_python_sdk.py ${baseUrl}`, { encoding: 'utf-8' }, (err, stdout, stderr) => {
            if (err) {
              console.error('❌ Python SDK execution failed:', stdout || stderr || err.message);
              return pyRej(err);
            }
            console.log(stdout);
            console.log('   ✅ Python SDK Sync & Async test suite passed.');
            pyRes();
          });
        });

        stopWebSocketServer();
        server.close(resolve);
        console.log('\n🎉 ALL AGENT-PING V1.6.0 SDK PACKAGE TESTS PASSED SUCCESSFULLY!');
      } catch (err) {
        stopWebSocketServer();
        server.close();
        reject(err);
      }
    });
  });
}

if (typeof describe === 'function') {
  describe('Node & Python SDK Packages Suite', () => {
    test('executes Node.js and Python SDK package integration tests', async () => {
      await runSdkPackageTests();
    }, 30000);
  });
}

if (require.main === module) {
  runSdkPackageTests().catch(err => {
    console.error('❌ SDK Package Tests Failed:', err);
    process.exit(1);
  });
}

module.exports = { runSdkPackageTests };
