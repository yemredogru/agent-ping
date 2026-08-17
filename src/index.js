import { Heartbeat, DeadlockDetector, MultiAgentMonitor } from './monitor.js';
import { Publisher } from './publisher.js';
import { config } from './config.js';

async function runMonitorPing() {
  console.log(`================================================================`);
  console.log(`🚀 AGENT-PING DIAGNOSTIC RUN START`);
  console.log(`================================================================`);

  try {
    // 1. Run Diagnostics & Heartbeat Health Check
    const heartbeat = new Heartbeat();
    const healthReport = await heartbeat.runDiagnostics(config.telegram.botToken);

    // 2. Deadlock loop check (example trace check)
    const deadlockDetector = new DeadlockDetector();
    deadlockDetector.recordExecution('hermes-dev-agent', 'read_file', { path: 'src/index.js' });
    const loopStatus = deadlockDetector.detectLoop('hermes-dev-agent');
    if (loopStatus.deadlockDetected) {
      console.warn(`[Deadlock Warning] ${loopStatus.reason}`);
    }

    // 3. Multi-Agent Ping Monitoring status audit
    const agentMonitor = new MultiAgentMonitor();
    agentMonitor.registerAgent('hermes-coder-1', 'Hermes Coder 1', 'Lead Engineer');
    agentMonitor.registerAgent('hermes-review-1', 'Hermes Reviewer 1', 'QA & Review');
    
    // Simulate heartbeats
    agentMonitor.pingAgent('hermes-coder-1');
    // hermes-review-1 remains silent (simulated timeout)
    const auditReport = agentMonitor.checkAllStatuses(100); // 100ms threshold for simulation

    // 4. Format Ping Alert message
    let statusEmoji = healthReport.healthy && auditReport.unresponsiveCount === 0 ? '🟢' : '⚠️';
    let alertMessage = `
${statusEmoji} **Agent-Ping Durum Bildirimi**
**Zaman**: ${healthReport.timestamp}

🔍 **Sistem Sağlığı**: ${healthReport.healthy ? 'SAĞLIKLI (OK)' : 'DERECE KAYBI (DEGRADED)'}
- Tools/Bash: ${healthReport.checks.tools.status}
- Bellek Durumu: ${healthReport.checks.memory.details}

🤖 **Aktif Alt Ajan Taraması**:
- Toplam Kayıtlı Ajan: ${auditReport.totalAgents}
- Yanıt Vermeyen (Offline): ${auditReport.unresponsiveCount}
`.trim();

    if (auditReport.unresponsiveCount > 0) {
      alertMessage += `\n🚨 **Çevrimdışı Ajan Listesi**:\n`;
      auditReport.unresponsiveAgents.forEach(agent => {
        alertMessage += `- **${agent.name}** (${agent.role}) - ${agent.status}\n`;
      });
    }

    if (loopStatus.deadlockDetected) {
      alertMessage += `\n⚠️ **Deadlock Tespiti**:\n- ${loopStatus.reason}\n`;
    }

    // 5. Publish Telegram ping alert
    const publisher = new Publisher();
    await publisher.publish(alertMessage);

    console.log(`================================================================`);
    console.log(`🎉 AGENT-PING COMPLETED SUCCESSFULLY`);
    console.log(`================================================================`);

  } catch (err) {
    console.error(`❌ Monitor pipeline failed with error:`, err);
  }
}

runMonitorPing();
