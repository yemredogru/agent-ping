import { execSync } from 'child_process';
import os from 'os';
import axios from 'axios';
import { config } from './config.js';

/**
 * 1. Health & Diagnostics module (Heartbeat Checker).
 */
export class Heartbeat {
  async checkLLMTarget(target) {
    const startTime = Date.now();
    const type = target.type || 'gemini';
    const apiKey = target.apiKey || '';
    const url = target.url || '';

    if (config.mockMode || !apiKey) {
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, Math.random() * 150 + 50));
      return {
        id: target.id || 'simulated',
        name: target.name || 'Simulated API',
        type,
        status: 'OK',
        latencyMs: Math.round(Math.random() * 100 + 40),
        details: 'Simulated connection healthy (Mock Mode)'
      };
    }

    try {
      let response;
      if (type === 'gemini') {
        const targetUrl = url || `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent`;
        response = await axios.post(
          `${targetUrl}?key=${apiKey}`,
          { contents: [{ parts: [{ text: "ping" }] }] },
          { timeout: 5000 }
        );
      } else if (type === 'openai') {
        const targetUrl = url || `https://api.openai.com/v1/models`;
        response = await axios.get(
          targetUrl,
          {
            headers: { Authorization: `Bearer ${apiKey}` },
            timeout: 5000
          }
        );
      } else if (type === 'claude') {
        const targetUrl = url || `https://api.anthropic.com/v1/messages`;
        response = await axios.post(
          targetUrl,
          {
            model: "claude-3-haiku-20240307",
            max_tokens: 1,
            messages: [{ role: "user", content: "ping" }]
          },
          {
            headers: {
              'x-api-key': apiKey,
              'anthropic-version': '2023-06-01',
              'content-type': 'application/json'
            },
            timeout: 5000
          }
        );
      } else {
        // Custom HTTP monitor
        const targetUrl = url || 'http://localhost:8000/health';
        response = await axios.get(targetUrl, { timeout: 5000 });
      }

      const latencyMs = Date.now() - startTime;
      return {
        id: target.id,
        name: target.name,
        type,
        status: 'OK',
        latencyMs,
        details: `Connection healthy (HTTP ${response.status})`
      };
    } catch (err) {
      const latencyMs = Date.now() - startTime;
      return {
        id: target.id,
        name: target.name,
        type,
        status: 'CRITICAL',
        latencyMs,
        error: err.message,
        details: err.response?.data ? JSON.stringify(err.response.data) : err.message
      };
    }
  }

  async checkLLM(apiKey = '') {
    return this.checkLLMTarget({
      id: 'default-gemini',
      name: 'Default Gemini API',
      type: 'gemini',
      apiKey: apiKey
    });
  }

  checkTools() {
    try {
      const output = execSync('echo ping_liveness', { encoding: 'utf8', timeout: 3000 });
      if (output.trim() === 'ping_liveness') {
        return { status: 'OK', details: 'Bash commands running successfully' };
      }
      throw new Error(`Unexpected shell output: ${output}`);
    } catch (err) {
      return { status: 'CRITICAL', error: err.message };
    }
  }

  checkMemory() {
    const totalMemBytes = os.totalmem();
    const freeMemBytes = os.freemem();
    const freeMemPercent = (freeMemBytes / totalMemBytes) * 100;
    
    const processMemory = process.memoryUsage();
    const heapUsedMB = (processMemory.heapUsed / 1024 / 1024).toFixed(2);

    const status = freeMemPercent < 5.0 ? 'WARNING' : 'OK';

    return {
      status,
      totalMemoryGB: (totalMemBytes / 1024 / 1024 / 1024).toFixed(2),
      freeMemoryGB: (freeMemBytes / 1024 / 1024 / 1024).toFixed(2),
      freeMemoryPercent: freeMemPercent.toFixed(1) + '%',
      heapUsedMB: heapUsedMB + 'MB',
      details: status === 'WARNING' ? 'System free memory is critically low (<5%)' : 'Memory allocations healthy'
    };
  }

  async runDiagnostics(targets = [], fallbackApiKey = '') {
    console.log(`[Heartbeat] 🩺 Sistem ve LLM sağlık teşhisi başlatılıyor...`);
    const toolsResult = this.checkTools();
    const memoryResult = this.checkMemory();

    const llmResults = [];
    if (!targets || targets.length === 0) {
      const defaultRes = await this.checkLLM(fallbackApiKey);
      llmResults.push(defaultRes);
    } else {
      for (const target of targets) {
        const res = await this.checkLLMTarget(target);
        llmResults.push(res);
        const icon = res.status === 'OK' ? '🟢' : '🔴';
        console.log(`[Heartbeat] ${icon} LLM Monitör: '${res.name}' (${res.type.toUpperCase()}) -> Durum: ${res.status} | Gecikme: ${res.latencyMs || 0}ms`);
      }
    }

    const allLlmsHealthy = llmResults.every(r => r.status === 'OK');
    const isAllOk = allLlmsHealthy && toolsResult.status === 'OK' && memoryResult.status !== 'CRITICAL';

    console.log(`[Heartbeat] 📊 Teşhis Tamamlandı: Sistem: ${isAllOk ? 'SAĞLIKLI (OK)' : 'UYARI (DEGRADED)'} | Bellek: ${memoryResult.freeMemoryGB}GB Boş / ${memoryResult.totalMemoryGB}GB | Shell: ${toolsResult.status}`);

    return {
      timestamp: new Date().toISOString(),
      healthy: isAllOk,
      checks: {
        llm: llmResults[0] || { status: 'OK', details: 'No targets monitored' },
        llms: llmResults,
        tools: toolsResult,
        memory: memoryResult
      }
    };
  }
}

/**
 * 2. Deadlock & Infinite Loop Detector.
 */
export class DeadlockDetector {
  constructor() {
    this.history = {}; // agentId -> Array of { toolName, argsString, timestamp }
  }

  recordExecution(agentId, toolName, args = {}) {
    if (!this.history[agentId]) {
      this.history[agentId] = [];
    }

    const argsString = typeof args === 'object' ? JSON.stringify(args) : String(args);
    this.history[agentId].push({
      toolName,
      argsString,
      timestamp: Date.now()
    });

    if (this.history[agentId].length > 20) {
      this.history[agentId].shift();
    }
  }

  detectLoop(agentId, consecutiveLimit = 3) {
    const traces = this.history[agentId] || [];
    if (traces.length < consecutiveLimit) {
      return { deadlockDetected: false };
    }

    const lastTraces = traces.slice(-consecutiveLimit);
    const firstTrace = lastTraces[0];

    const isStuck = lastTraces.every(
      (trace) => trace.toolName === firstTrace.toolName && trace.argsString === firstTrace.argsString
    );

    if (isStuck) {
      return {
        deadlockDetected: true,
        reason: `Infinite loop deadlock detected: Agent '${agentId}' called tool '${firstTrace.toolName}' consecutively ${consecutiveLimit} times with identical arguments: ${firstTrace.argsString}`,
        offendingTool: firstTrace.toolName,
        offendingArgs: firstTrace.argsString
      };
    }

    return { deadlockDetected: false };
  }

  detectTimeout(agentId, traceStartTime, timeoutMs = 60000) {
    const elapsed = Date.now() - traceStartTime;
    if (elapsed > timeoutMs) {
      return {
        deadlockDetected: true,
        reason: `Execution timeout deadlock: Agent '${agentId}' has been executing a tool call for ${elapsed}ms (Limit: ${timeoutMs}ms)`
      };
    }
    return { deadlockDetected: false };
  }
}

/**
 * 3. Multi-Agent Tracking Engine.
 */
export class MultiAgentMonitor {
  constructor() {
    this.agents = {}; // agentId -> { name, role, lastActive, status, startTime, endTime, durationSeconds, errorDetails }
  }

  registerAgent(agentId, name, role, status = 'ACTIVE') {
    const now = Date.now();
    this.agents[agentId] = {
      name,
      role,
      lastActive: now,
      startTime: now,
      endTime: null,
      durationSeconds: 0,
      status: status,
      errorDetails: null
    };
    console.log(`[MultiAgentMonitor] Registered sub-agent: ${name} (${role}) [ID: ${agentId}, Status: ${status}]`);
  }

  pingAgent(agentId, status = 'ACTIVE', errorDetails = null) {
    const now = Date.now();
    if (!this.agents[agentId]) {
      this.registerAgent(agentId, `Agent-${agentId}`, 'GenericWorker', status);
    }

    const agent = this.agents[agentId];
    const previousStatus = agent.status;
    agent.lastActive = now;

    if (status === 'ACTIVE') {
      if (agent.status !== 'ACTIVE') {
        agent.startTime = now;
        agent.endTime = null;
      }
      agent.status = 'ACTIVE';
      agent.errorDetails = null;
    } else {
      agent.status = status;
      agent.endTime = now;
      agent.errorDetails = errorDetails;
      if (agent.startTime) {
        agent.durationSeconds = Math.max(1, Math.round((agent.endTime - agent.startTime) / 1000));
      }
    }

    console.log(`[MultiAgentMonitor] 📢 '${agent.name}' (${agentId}) için '${status}' durum isteği alındı. Önceki Durum: [${previousStatus}] -> Mevcut Durum: [${agent.status}]${agent.durationSeconds ? ` | Çalışma Süresi: ${agent.durationSeconds} sn` : ''}${errorDetails ? ` | Hata: ${errorDetails}` : ''}`);
  }

  stopAgent(agentId, status = 'PASSIVE', errorDetails = null) {
    const now = Date.now();
    if (!this.agents[agentId]) {
      this.registerAgent(agentId, `Agent-${agentId}`, 'GenericWorker', status);
    }
    const agent = this.agents[agentId];
    const previousStatus = agent.status;
    agent.lastActive = now;
    agent.status = status;
    agent.endTime = now;
    agent.errorDetails = errorDetails;
    if (agent.startTime) {
      agent.durationSeconds = Math.max(1, Math.round((agent.endTime - agent.startTime) / 1000));
    }
    console.log(`[MultiAgentMonitor] ⏹️ '${agent.name}' (${agentId}) sonlandırma isteği işlendi. Önceki Durum: [${previousStatus}] -> Yeni Durum: [${agent.status}] | Toplam Süre: ${agent.durationSeconds} sn${errorDetails ? ` | Hata: ${errorDetails}` : ''}`);
  }

  checkAllStatuses(timeoutMs = 90000) {
    const now = Date.now();
    const unresponsiveList = [];

    Object.entries(this.agents).forEach(([id, agent]) => {
      // Only transition to UNRESPONSIVE or CRITICAL if the agent was expected to be ACTIVE
      if (agent.status === 'ACTIVE') {
        const elapsed = now - agent.lastActive;

        if (elapsed > timeoutMs * 2) {
          agent.status = 'CRITICAL';
          agent.endTime = now;
          if (agent.startTime) {
            agent.durationSeconds = Math.round((agent.endTime - agent.startTime) / 1000);
          }
          unresponsiveList.push({ id, ...agent, elapsedMs: elapsed });
        } else if (elapsed > timeoutMs) {
          agent.status = 'UNRESPONSIVE';
          unresponsiveList.push({ id, ...agent, elapsedMs: elapsed });
        }
      }
    });

    return {
      timestamp: new Date().toISOString(),
      totalAgents: Object.keys(this.agents).length,
      unresponsiveCount: unresponsiveList.length,
      unresponsiveAgents: unresponsiveList,
      registrySnapshot: { ...this.agents }
    };
  }
}
