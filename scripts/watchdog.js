import http from 'http';
import https from 'https';
import { config } from '../src/config.js';

const TARGET_URL = process.env.WATCHDOG_TARGET_URL || `http://localhost:${config.port}/api/status`;
const SLA_THRESHOLD = 99.9; // 99.9% SLA threshold

class HealthWatchdog {
  constructor() {
    this.totalChecks = 0;
    this.successfulChecks = 0;
    this.failedChecks = 0;
    this.latencies = [];
  }

  async pingEndpoint(url) {
    return new Promise((resolve) => {
      const startTime = Date.now();
      const protocol = url.startsWith('https') ? https : http;

      const req = protocol.get(url, { timeout: 5000 }, (res) => {
        const latency = Date.now() - startTime;
        let body = '';
        res.on('data', chunk => body += chunk);
        res.on('end', () => {
          if (res.statusCode >= 200 && res.statusCode < 400) {
            resolve({ healthy: true, statusCode: res.statusCode, latency, body });
          } else {
            resolve({ healthy: false, statusCode: res.statusCode, latency, error: `HTTP ${res.statusCode}` });
          }
        });
      });

      req.on('error', (err) => {
        const latency = Date.now() - startTime;
        resolve({ healthy: false, statusCode: 0, latency, error: err.message });
      });

      req.on('timeout', () => {
        req.destroy();
        const latency = Date.now() - startTime;
        resolve({ healthy: false, statusCode: 0, latency, error: 'Connection Timeout (5000ms)' });
      });
    });
  }

  async runDiagnostics() {
    console.log(`📡 [SRE Watchdog] Target: ${TARGET_URL}`);
    console.log(`🎯 [SRE Watchdog] SLA Uptime Target: ${SLA_THRESHOLD}%`);
    console.log('--------------------------------------------------');

    const result = await this.pingEndpoint(TARGET_URL);
    this.totalChecks++;

    if (result.healthy) {
      this.successfulChecks++;
      this.latencies.push(result.latency);
      console.log(`✅ [SRE Watchdog] Status: UP | HTTP ${result.statusCode} | Latency: ${result.latency}ms`);
    } else {
      this.failedChecks++;
      console.error(`❌ [SRE Watchdog] Status: DOWN | ${result.error} | Latency: ${result.latency}ms`);
    }

    const uptimePct = ((this.successfulChecks / this.totalChecks) * 100).toFixed(3);
    const avgLatency = this.latencies.length > 0 
      ? (this.latencies.reduce((a, b) => a + b, 0) / this.latencies.length).toFixed(1) 
      : 0;

    console.log(`📊 [SRE Watchdog] Stats -> Total: ${this.totalChecks} | Success: ${this.successfulChecks} | Failed: ${this.failedChecks}`);
    console.log(`⏱️ [SRE Watchdog] Avg Latency: ${avgLatency}ms | Current Uptime: ${uptimePct}%`);

    // Alert triggering
    if (parseFloat(uptimePct) < SLA_THRESHOLD) {
      console.error(`🚨 =========================================================`);
      console.error(`🚨 SLA ALERT: UPTIME DROPPED BELOW SLA TARGET (${SLA_THRESHOLD}%)!`);
      console.error(`🚨 CURRENT UPTIME: ${uptimePct}% (Successful: ${this.successfulChecks}/${this.totalChecks})`);
      console.error(`🚨 CRITICAL: Immediate engineer intervention required!`);
      console.error(`🚨 =========================================================`);
    }

    return {
      healthy: result.healthy,
      uptimePct: parseFloat(uptimePct),
      avgLatency: parseFloat(avgLatency),
      slaMet: parseFloat(uptimePct) >= SLA_THRESHOLD
    };
  }
}

// CLI Execution runner
if (process.argv[1] && process.argv[1].endsWith('watchdog.js')) {
  const watchdog = new HealthWatchdog();
  watchdog.runDiagnostics()
    .then(summary => {
      if (!summary.healthy) {
        process.exit(1);
      }
      process.exit(0);
    })
    .catch(err => {
      console.error('Watchdog error:', err);
      process.exit(1);
    });
}

export { HealthWatchdog };
