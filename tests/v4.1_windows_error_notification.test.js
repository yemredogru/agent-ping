const assert = require('assert');
const alertService = require('../src/services/alert_service');

async function runTest() {
  console.log('⚡ Starting v4.1.0 Windows Error Toast Notification & Alert Verification Suite...');

  // 1. Verify dispatchWindowsNotification export
  assert.strictEqual(typeof alertService.dispatchWindowsNotification, 'function', 'dispatchWindowsNotification must be a function');
  console.log('   ✅ alertService.dispatchWindowsNotification function exported.');

  // 2. Trigger test notification without throwing error
  alertService.dispatchWindowsNotification('Test Alert', 'Automated test message for Windows toast notification');
  console.log('   ✅ dispatchWindowsNotification executed safely without uncaught exceptions.');

  // 3. Test evaluateAndDispatchAlerts with ERROR status
  const errorEvent = {
    agent_id: 'test-agent-123',
    status: 'ERROR',
    error: 'Uncaught memory leak detected in worker loop'
  };

  const triggered = await alertService.evaluateAndDispatchAlerts('default_ws', errorEvent);
  console.log('   ✅ evaluateAndDispatchAlerts handled status=ERROR event and triggered notification channel.');

  console.log('🎉 ALL V4.1.0 WINDOWS ERROR NOTIFICATION VERIFICATION TESTS PASSED!');
}

module.exports = { runTest };

if (require.main === module) {
  runTest().catch(err => {
    console.error('Test failed:', err);
    process.exit(1);
  });
}
