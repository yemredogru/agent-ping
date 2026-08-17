import assert from 'assert';
import { Heartbeat, DeadlockDetector, MultiAgentMonitor } from './monitor.js';
import { Publisher } from './publisher.js';
import { config } from './config.js';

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

    console.log('✅ All tests passed successfully!');
  } catch (err) {
    console.error('❌ Test suite failed:', err);
    process.exit(1);
  }
}

testPipeline();
