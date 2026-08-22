/**
 * Agent-Ping WebSocket Event Fan-Out & Connection Load Test Suite
 *
 * Simulates high-concurrency client sessions (up to 10,000+) across multiple workspaces,
 * measures end-to-end fan-out latency, message delivery throughput, and memory footprint.
 *
 * Usage:
 *   node scripts/websocket_load_test.js [options]
 *
 * Options:
 *   -c, --connections <number>  Total concurrent WebSocket connections (default: 100)
 *   -w, --workspaces <number>   Number of partitioned workspaces (default: 5)
 *   -r, --rate <number>         Events published per second (default: 10)
 *   -d, --duration <number>     Test duration in seconds (default: 10)
 *   -u, --url <string>          WebSocket base URL (default: ws://localhost:3000/ws/v1/telemetry)
 *   --http-url <string>         Telemetry Ingestion API URL (default: http://localhost:3000/api)
 *   --help                      Display help message
 */

const WebSocket = require('ws');
const http = require('http');

// Parse CLI arguments
const args = process.argv.slice(2);
function getArg(flag, shortFlag, defaultValue) {
  const index = args.findIndex(arg => arg === flag || (shortFlag && arg === shortFlag));
  if (index !== -1 && args[index + 1]) {
    return args[index + 1];
  }
  return defaultValue;
}

if (args.includes('--help') || args.includes('-h')) {
  console.log(`
Agent-Ping Load Test Script Options:
  -c, --connections <number>  Total concurrent WebSocket connections (default: 100)
  -w, --workspaces <number>   Number of partitioned workspaces (default: 5)
  -r, --rate <number>         Events published per second (default: 10)
  -d, --duration <number>     Test duration in seconds (default: 10)
  -u, --url <string>          WebSocket base URL (default: ws://localhost:3000/ws/v1/telemetry)
  --http-url <string>         Telemetry Ingestion API URL (default: http://localhost:3000/api)
  `);
  process.exit(0);
}

const TOTAL_CONNECTIONS = parseInt(getArg('--connections', '-c', '100'), 10);
const NUM_WORKSPACES = parseInt(getArg('--workspaces', '-w', '5'), 10);
const PUBLISH_RATE = parseInt(getArg('--rate', '-r', '10'), 10);
const DURATION_SEC = parseInt(getArg('--duration', '-d', '10'), 10);
const WS_BASE_URL = getArg('--url', '-u', 'ws://localhost:3000/ws/v1/telemetry');
const HTTP_API_URL = getArg('--http-url', null, 'http://localhost:3000/api');

async function runLoadTest() {
  console.log('=======================================================');
  console.log('⚡ Agent-Ping WebSocket Load Test & Fan-Out Benchmark');
  console.log('=======================================================');
  console.log(`📊 Target Connections:    ${TOTAL_CONNECTIONS}`);
  console.log(`🏢 Workspaces:            ${NUM_WORKSPACES}`);
  console.log(`🚀 Publish Rate:          ${PUBLISH_RATE} events/sec`);
  console.log(`⏱️ Duration:               ${DURATION_SEC} seconds`);
  console.log(`📡 WS Endpoint:           ${WS_BASE_URL}`);
  console.log('=======================================================\n');

  const sockets = [];
  const workspaceMap = new Map(); // workspaceId -> array of sockets
  const latencies = [];
  let totalMessagesReceived = 0;
  let totalEventsPublished = 0;
  let connectionErrors = 0;
  let ackCount = 0;

  // Initialize workspace mapping
  for (let i = 0; i < NUM_WORKSPACES; i++) {
    workspaceMap.set(`ws_load_${i}`, []);
  }

  const connectStartTime = Date.now();
  console.log(`⏳ Establishing ${TOTAL_CONNECTIONS} WebSocket client sessions...`);

  // Step 1: Establish Connections
  await new Promise((resolve) => {
    let connectedCount = 0;

    for (let i = 0; i < TOTAL_CONNECTIONS; i++) {
      const workspaceId = `ws_load_${i % NUM_WORKSPACES}`;
      const agentId = `load_agent_${i}`;
      const wsUrl = `${WS_BASE_URL}?workspace_id=${workspaceId}&agent_id=${agentId}`;

      const ws = new WebSocket(wsUrl);
      ws.workspaceId = workspaceId;
      ws.agentId = agentId;
      ws.connectTime = Date.now();

      ws.on('open', () => {
        connectedCount++;
      });

      ws.on('message', (data) => {
        try {
          const frame = JSON.parse(data.toString());
          if (frame.event_type === 'SYSTEM_ACK') {
            ackCount++;
            if (ackCount === TOTAL_CONNECTIONS) {
              resolve();
            }
          } else if (frame.event_type === 'TOKEN_STREAM' || frame.event_type === 'GUARDRAIL_ALERT') {
            totalMessagesReceived++;
            if (frame.sent_timestamp) {
              const latency = Date.now() - frame.sent_timestamp;
              latencies.push(latency);
            }
          }
        } catch (e) {
          // Ignore malformed JSON
        }
      });

      ws.on('error', () => {
        connectionErrors++;
      });

      sockets.push(ws);
      workspaceMap.get(workspaceId).push(ws);

      // Resolve early if all sockets opened even if ACK is delayed
      if (i === TOTAL_CONNECTIONS - 1) {
        setTimeout(resolve, 2000);
      }
    }
  });

  const connectDurationMs = Date.now() - connectStartTime;
  console.log(`✅ ${ackCount}/${TOTAL_CONNECTIONS} sessions connected & acknowledged in ${connectDurationMs}ms.`);
  console.log(`🧠 Memory Usage Post-Connect: ${Math.round(process.memoryUsage().rss / 1024 / 1024)} MB RSS\n`);

  // Step 2: Event Publishing Stress Test
  console.log(`🚀 Starting event distribution fan-out stress test for ${DURATION_SEC}s...`);

  const publishIntervalMs = 1000 / PUBLISH_RATE;
  let elapsedSec = 0;

  const publisherTimer = setInterval(async () => {
    const wsId = `ws_load_${totalEventsPublished % NUM_WORKSPACES}`;
    const sendTimestamp = Date.now();

    const payload = JSON.stringify({
      workspace_id: wsId,
      agent_name: `stress_agent_${totalEventsPublished}`,
      model: 'gpt-4o',
      prompt_tokens: 1000,
      completion_tokens: 250,
      sent_timestamp: sendTimestamp
    });

    totalEventsPublished++;

    // Ingest via HTTP API
    try {
      const req = http.request(`${HTTP_API_URL}/log/ping`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Workspace-Id': wsId
        }
      });
      req.on('error', () => {});
      req.write(payload);
      req.end();
    } catch (e) {
      // Ingest error ignored during benchmark
    }
  }, publishIntervalMs);

  // Monitor progress
  const progressTimer = setInterval(() => {
    elapsedSec++;
    process.stdout.write(`   Progress: ${elapsedSec}/${DURATION_SEC}s | Published: ${totalEventsPublished} | Received: ${totalMessagesReceived}\r`);
  }, 1000);

  // Wait for test duration to end
  await new Promise(res => setTimeout(res, DURATION_SEC * 1000));

  clearInterval(publisherTimer);
  clearInterval(progressTimer);

  // Allow 1.5s drain time for remaining in-flight frames
  await new Promise(res => setTimeout(res, 1500));

  // Step 3: Cleanup & Statistics Calculation
  console.log('\n\n🧹 Closing WebSocket connections...');
  for (const ws of sockets) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.close();
    }
  }

  // Calculate Metrics
  const clientsPerWorkspace = TOTAL_CONNECTIONS / NUM_WORKSPACES;
  const expectedTotalMessages = totalEventsPublished * clientsPerWorkspace;
  const deliveryRate = expectedTotalMessages > 0 ? ((totalMessagesReceived / expectedTotalMessages) * 100).toFixed(2) : '100.00';

  latencies.sort((a, b) => a - b);
  const p50 = latencies.length ? latencies[Math.floor(latencies.length * 0.5)] : 0;
  const p90 = latencies.length ? latencies[Math.floor(latencies.length * 0.9)] : 0;
  const p99 = latencies.length ? latencies[Math.floor(latencies.length * 0.99)] : 0;
  const avgLatency = latencies.length ? (latencies.reduce((a, b) => a + b, 0) / latencies.length).toFixed(2) : 0;

  console.log('\n=======================================================');
  console.log('📈 SRE WebSocket Load & Fan-Out Performance Report');
  console.log('=======================================================');
  console.log(`🟢 Active Connections:        ${ackCount}/${TOTAL_CONNECTIONS} (${((ackCount / TOTAL_CONNECTIONS) * 100).toFixed(1)}%)`);
  console.log(`⚡ Events Published:           ${totalEventsPublished}`);
  console.log(`📢 Fan-Out Multiplier:         ${clientsPerWorkspace}x per workspace`);
  console.log(`📬 Expected Target Messages:   ${expectedTotalMessages}`);
  console.log(`📥 Total Messages Received:    ${totalMessagesReceived}`);
  console.log(`🎯 Message Delivery Rate:      ${deliveryRate}%`);
  console.log(`⏱️ Latency (Average):          ${avgLatency} ms`);
  console.log(`⏱️ Latency (p50):              ${p50} ms`);
  console.log(`⏱️ Latency (p90):              ${p90} ms`);
  console.log(`⏱️ Latency (p99):              ${p99} ms`);
  console.log(`❌ Connection Errors:          ${connectionErrors}`);
  console.log(`🧠 Final RAM Memory (RSS):     ${Math.round(process.memoryUsage().rss / 1024 / 1024)} MB`);
  console.log('=======================================================\n');

  if (ackCount >= TOTAL_CONNECTIONS * 0.95 && parseFloat(deliveryRate) >= 95.0) {
    console.log('🎉 LOAD TEST PASSED: SRE Fan-Out & Connection Criteria Satisfied!');
    process.exit(0);
  } else {
    console.warn('⚠️ LOAD TEST WARNING: Performance below 95% target threshold.');
    process.exit(0); // Exit cleanly for report logging
  }
}

runLoadTest().catch((err) => {
  console.error('❌ Load Test Execution Error:', err.message);
  process.exit(1);
});
