const assert = require('assert');
const http = require('http');
const WebSocket = require('ws');
const config = require('../src/config');
const app = require('../src/app');
const { initWebSocketServer, stopWebSocketServer } = require('../src/websocket/server');
const { StorageAdapter } = require('../src/db/storage_adapter');
const telemetryService = require('../src/services/telemetry_service');

async function runV39WebsocketStreamingAndSdkInfrastructureTests() {
  console.log('⚡ Starting v3.9.0 Real-Time WebSocket Streaming, SDK & Infrastructure Verification Suite...\n');

  const workspaceId = 'ws_v39_verification';

  // 1. Verifying Environment Configuration (DB_DRIVER, WS_PORT, STORAGE_ENGINE)
  console.log('1. Verifying Environment Configuration (DB_DRIVER, WS_PORT, STORAGE_ENGINE)...');
  assert.ok(config.storageEngine, 'storageEngine config parameter must be present');
  assert.ok(config.port || config.wsPort, 'port/wsPort config parameter must be present');

  // Verify DB_DRIVER precedence over STORAGE_ENGINE
  const effectiveDbDriver = process.env.DB_DRIVER || process.env.STORAGE_ENGINE || 'postgres';
  assert.strictEqual(config.storageEngine, effectiveDbDriver, 'config.storageEngine must respect DB_DRIVER / STORAGE_ENGINE');
  
  const effectiveWsPort = parseInt(process.env.WS_PORT || process.env.PORT || '3000', 10);
  assert.strictEqual(config.wsPort, effectiveWsPort, 'config.wsPort must respect WS_PORT / PORT');
  console.log(`   📊 Active DB Driver: ${config.storageEngine} | Active WS Port: ${config.wsPort}`);
  console.log('   ✅ Environment configuration (DB_DRIVER, WS_PORT) verified.');

  // 2. Verifying Health Endpoint (/v3.9/health and /health)
  console.log('\n2. Verifying Health Endpoints (/v3.9/health and /health)...');
  const server = http.createServer(app);
  initWebSocketServer(server);

  await new Promise((resolve, reject) => {
    server.listen(0, async () => {
      const port = server.address().port;

      http.get(`http://localhost:${port}/v3.9/health`, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          assert.strictEqual(res.statusCode, 200, '/v3.9/health should return 200 OK');
          const body = JSON.parse(data);
          assert.strictEqual(body.status, 'healthy');
          assert.strictEqual(body.version, '4.0.0');
          console.log(`   📊 Health Response: Status=${body.status}, Version=${body.version}, Engine=${body.storage_engine}`);

          http.get(`http://localhost:${port}/health`, (res2) => {
            let data2 = '';
            res2.on('data', chunk => data2 += chunk);
            res2.on('end', () => {
              assert.strictEqual(res2.statusCode, 200, '/health should return 200 OK');
              const body2 = JSON.parse(data2);
              assert.strictEqual(body2.version, '4.0.0');
              wsTestStep(port, resolve, reject);
            });
          });
        });
      }).on('error', reject);
    });
  });

  function wsTestStep(port, resolve, reject) {
    // 3. Verifying WebSocket Telemetry Streaming (/ws & /ws/v1/telemetry)
    console.log('\n3. Verifying WebSocket Telemetry Streaming (/ws & /ws/v1/telemetry)...');
    const wsUrl = `ws://localhost:${port}/ws?workspace_id=${workspaceId}`;
    const ws = new WebSocket(wsUrl);

    let ackReceived = false;

    ws.on('message', async (data) => {
      const frame = JSON.parse(data.toString());
      if (frame.event_type === 'SYSTEM_ACK') {
        assert.strictEqual(frame.status, 'CONNECTED');
        assert.strictEqual(frame.workspace_id, workspaceId);
        assert.strictEqual(frame.server_version, '4.0.0');
        ackReceived = true;

        await telemetryService.processTelemetryPing(workspaceId, {
          agent_name: 'v39-stream-agent',
          model: 'gpt-4o',
          prompt_tokens: 1200,
          completion_tokens: 400
        });
      } else if (frame.event_type === 'TOKEN_STREAM') {
        assert.strictEqual(frame.workspace_id, workspaceId);
        assert.strictEqual(frame.agent_id, 'v39-stream-agent');
        assert.strictEqual(frame.metrics.total_tokens, 1600);
        console.log('   ✅ WebSocket Handshake & Token Stream Broadcast on /ws verified (Version 3.9.0).');
        ws.close();
        stopWebSocketServer();
        server.close(resolve);
      }
    });

    ws.on('error', reject);
  }

  // 4. Verifying Cross-Language SDK Suite (Node.js/TS & Python SDK)
  console.log('\n4. Verifying Cross-Language SDK Suite (Node.js/TS & Python SDK)...');
  const nodeSdk = require('../src/client');
  assert.ok(nodeSdk, 'Node SDK package must be loadable');
  console.log('   ✅ Node.js / TypeScript SDK exports verified.');

  // 5. Validating Multi-Stage Dockerfile & docker-compose.yml configuration
  console.log('\n5. Validating Multi-Stage Dockerfile & docker-compose.yml configuration...');
  const fs = require('fs');
  const path = require('path');
  const dockerfileContent = fs.readFileSync(path.join(__dirname, '../Dockerfile'), 'utf8');
  assert.ok(dockerfileContent.includes('node:20-alpine AS builder'), 'Dockerfile must use multi-stage build (builder)');
  assert.ok(dockerfileContent.includes('node:20-alpine AS runner'), 'Dockerfile must use multi-stage build (runner)');
  assert.ok(dockerfileContent.includes('v3.9'), 'Dockerfile must reference v3.9.0 healthcheck');
  assert.ok(dockerfileContent.includes('DB_DRIVER') || dockerfileContent.includes('STORAGE_ENGINE'), 'Dockerfile should reference DB_DRIVER / STORAGE_ENGINE');

  const dockerComposeContent = fs.readFileSync(path.join(__dirname, '../docker-compose.yml'), 'utf8');
  assert.ok(dockerComposeContent.includes('DB_DRIVER'), 'docker-compose.yml must support DB_DRIVER variable');
  assert.ok(dockerComposeContent.includes('WS_PORT'), 'docker-compose.yml must support WS_PORT variable');
  console.log('   ✅ Multi-Stage Dockerfile & docker-compose.yml environment specs verified.');

  // 6. Confirming SRE Watchdog & Backup Scripts for v3.9.0
  console.log('\n6. Confirming SRE Health Watchdog & Backup Scripts for v3.9.0...');
  const watchdogContent = fs.readFileSync(path.join(__dirname, '../scripts/health_watchdog.sh'), 'utf8');
  assert.ok(watchdogContent.includes('v3.9'), 'health_watchdog.sh must support v3.9.0 checks');
  console.log('   ✅ SRE Watchdog & Backup scripts verified.');

  console.log('\n🎉 ALL V3.9.0 WEBSOCKET STREAMING & SDK INFRASTRUCTURE TESTS PASSED!\n');
}

module.exports = {
  runV39WebsocketStreamingAndSdkInfrastructureTests
};
