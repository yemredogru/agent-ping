import assert from 'assert';
import { Heartbeat, DeadlockDetector, MultiAgentMonitor } from './monitor.js';
import { Publisher } from './publisher.js';
import { config } from './config.js';
import { calculateTokenCost, PRICING_RATES } from './server.js';

async function testPipeline() {
  console.log('🧪 Starting agent-ping verification tests...');

  try {
    // Force mockMode for pipeline validation tests
    config.mockMode = true;

    // Test 1: Config loading
    console.log('Testing config parsing...');
    assert.ok(config, 'Config should be defined');

    // Test 2: Heartbeat Diagnostic checks
    console.log('Testing Heartbeat diagnostics...');
    const heartbeat = new Heartbeat();
    const heartbeatReport = await heartbeat.runDiagnostics();
    assert.ok(heartbeatReport.timestamp, 'Report must contain timestamp');
    assert.strictEqual(heartbeatReport.checks.tools.status, 'OK', 'Shell tools test should pass');
    assert.ok(heartbeatReport.checks.memory.totalMemoryGB, 'Memory check must return total Memory');

    // Test 3: Deadlock Detection (Repetitive tool loops)
    console.log('Testing Deadlock loop detection...');
    const detector = new DeadlockDetector();
    
    // Non-repeating inputs
    detector.recordExecution('agent-1', 'read_file', { file: 'a.js' });
    detector.recordExecution('agent-1', 'write_to_file', { file: 'a.js' });
    assert.strictEqual(detector.detectLoop('agent-1').deadlockDetected, false, 'No deadlock should be flagged yet');

    // Consecutive repeating inputs
    detector.recordExecution('agent-1', 'read_file', { file: 'a.js' });
    detector.recordExecution('agent-1', 'read_file', { file: 'a.js' });
    detector.recordExecution('agent-1', 'read_file', { file: 'a.js' });
    const deadlockStatus = detector.detectLoop('agent-1', 3);
    assert.strictEqual(deadlockStatus.deadlockDetected, true, 'Deadlock loop must be detected after 3 consecutive identical calls');
    assert.strictEqual(deadlockStatus.offendingTool, 'read_file');

    // Test 4: Multi-Agent liveness auditing
    console.log('Testing Multi-Agent liveness tracking...');
    const agentMonitor = new MultiAgentMonitor();
    agentMonitor.registerAgent('coder', 'Coder Agent', 'Developer');
    agentMonitor.registerAgent('tester', 'Tester Agent', 'QA');

    // Manually push tester's lastActive timestamp back in time to simulate inactivity
    agentMonitor.agents['tester'].lastActive = Date.now() - 200;

    // Ping coder right now to refresh its timestamp
    agentMonitor.pingAgent('coder');

    // Run status check with 100ms threshold
    const audit = agentMonitor.checkAllStatuses(100);
    
    assert.strictEqual(audit.unresponsiveCount, 1, 'Exactly one agent should be unresponsive');
    assert.strictEqual(audit.unresponsiveAgents[0].id, 'tester', 'Tester agent should be marked unresponsive');
    assert.strictEqual(audit.registrySnapshot['coder'].status, 'ACTIVE', 'Coder agent should remain active');

    // Test 5: Telegram Publication simulation
    console.log('Testing Telegram publisher mock...');
    const publisher = new Publisher();
    const pubResult = await publisher.publish("Test message alert");
    assert.strictEqual(pubResult.status, 'SIMULATED', 'Publication should return SIMULATED status');

    // Test 6: 2026 Model Pricing Engine & Sanitization
    console.log('Testing 2026 Token Pricing & Sanitization...');
    assert.ok(PRICING_RATES['claude-3-7-sonnet'], 'Claude 3.7 Sonnet rate must be defined');
    assert.ok(PRICING_RATES['deepseek-r1'], 'DeepSeek R1 rate must be defined');
    assert.ok(PRICING_RATES['gemini-2-0-flash'], 'Gemini 2.0 Flash rate must be defined');

    // Claude 3.7 Sonnet cost check: 1M input ($3.00) + 1M output ($15.00) = $18.00
    const claudeCost = calculateTokenCost('claude-3.7-sonnet', 1000000, 1000000);
    assert.strictEqual(claudeCost, 18.0, 'Claude 3.7 Sonnet cost for 1M in / 1M out must be $18.00');

    // DeepSeek R1 cost check: 1M in ($0.55) + 1M out ($2.19) = $2.74
    const r1Cost = calculateTokenCost('deepseek-r1', 1000000, 1000000);
    assert.strictEqual(r1Cost, 2.74, 'DeepSeek R1 cost for 1M in / 1M out must be $2.74');

    // Sanitization: null/undefined/negative numbers should not produce NaN
    const sanitizedCost = calculateTokenCost('deepseek-v3', -50, null);
    assert.strictEqual(sanitizedCost, 0, 'Invalid token inputs must safely evaluate to 0 cost');

    console.log('✅ All tests passed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Test suite failed:', err);
    process.exit(1);
  }
}

testPipeline();

