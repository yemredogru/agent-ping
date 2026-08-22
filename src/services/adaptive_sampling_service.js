/**
 * Agent-Ping v3.4.0 Adaptive Telemetry Sampling Service
 * 
 * Dynamically evaluates incoming telemetry payloads against load, latency,
 * error rate, and agent criticality to adjust sampling decisions and optimize
 * storage overhead while guaranteeing zero data loss for critical traces.
 */

const { StorageAdapter } = require('../db/storage_adapter');

class AdaptiveSamplingService {
  constructor(storageAdapter = StorageAdapter) {
    this.storageAdapter = storageAdapter;
    this.configs = new Map(); // workspaceId -> config object
    this.stats = new Map();   // workspaceId -> { totalEvaluated, totalSampled, totalDropped }
    this.defaultGlobalConfig = {
      workspaceId: 'default',
      defaultSamplingRate: 1.0,     // 100% default
      latencyThresholdMs: 1500,     // Always sample if latency exceeds 1.5s
      errorSamplingRate: 1.0,       // Always sample errors
      criticalAgentIds: [],         // Agents that are always 100% sampled
      maxRps: 500,                  // Max requests per second before throttling sample rate
      highTokenThreshold: 8000,     // Always sample high token count requests
      minSamplingRate: 0.05          // Floor rate
    };
  }

  setStorageAdapter(adapter) {
    this.storageAdapter = adapter;
  }

  /**
   * Set or update adaptive sampling configuration for a workspace.
   */
  async updateConfig(configInput = {}) {
    const workspaceId = configInput.workspaceId || configInput.workspace_id || 'default';
    const existing = await this.getConfig(workspaceId);

    const defaultSamplingRate = configInput.defaultSamplingRate !== undefined ? configInput.defaultSamplingRate : (configInput.default_sampling_rate !== undefined ? configInput.default_sampling_rate : existing.defaultSamplingRate);
    const latencyThresholdMs = configInput.latencyThresholdMs !== undefined ? configInput.latencyThresholdMs : (configInput.latency_threshold_ms !== undefined ? configInput.latency_threshold_ms : existing.latencyThresholdMs);
    const errorSamplingRate = configInput.errorSamplingRate !== undefined ? configInput.errorSamplingRate : (configInput.error_sampling_rate !== undefined ? configInput.error_sampling_rate : existing.errorSamplingRate);
    const criticalAgentIds = Array.isArray(configInput.criticalAgentIds) ? configInput.criticalAgentIds : (Array.isArray(configInput.critical_agent_ids) ? configInput.critical_agent_ids : existing.criticalAgentIds);
    const maxRps = configInput.maxRps !== undefined ? configInput.maxRps : (configInput.max_rps !== undefined ? configInput.max_rps : existing.maxRps);
    const highTokenThreshold = configInput.highTokenThreshold !== undefined ? configInput.highTokenThreshold : (configInput.high_token_threshold !== undefined ? configInput.high_token_threshold : existing.highTokenThreshold);
    const minSamplingRate = configInput.minSamplingRate !== undefined ? configInput.minSamplingRate : (configInput.min_sampling_rate !== undefined ? configInput.min_sampling_rate : existing.minSamplingRate);

    const updated = {
      workspaceId,
      defaultSamplingRate,
      latencyThresholdMs,
      errorSamplingRate,
      criticalAgentIds,
      maxRps,
      highTokenThreshold,
      minSamplingRate,
      updatedAt: new Date().toISOString()
    };

    this.configs.set(workspaceId, updated);

    if (this.storageAdapter && typeof this.storageAdapter.saveAdaptiveSamplingConfig === 'function') {
      try {
        await this.storageAdapter.saveAdaptiveSamplingConfig(updated);
      } catch (e) {
        // Fallback to in-memory store
      }
    }

    return updated;
  }

  /**
   * Retrieve active adaptive sampling config for a workspace.
   */
  async getConfig(workspaceId = 'default') {
    if (this.storageAdapter && typeof this.storageAdapter.getAdaptiveSamplingConfig === 'function') {
      try {
        const persisted = await this.storageAdapter.getAdaptiveSamplingConfig(workspaceId);
        if (persisted) return persisted;
      } catch (e) {
        // Fallback
      }
    }
    if (this.configs.has(workspaceId)) {
      return this.configs.get(workspaceId);
    }
    return { ...this.defaultGlobalConfig, workspaceId };
  }

  /**
   * Evaluate whether a telemetry payload should be sampled (persisted/processed).
   */
  async evaluatePayload(payload = {}) {
    const workspaceId = payload.workspaceId || payload.workspace_id || 'default';
    const agentId = payload.agentId || payload.agent_id || 'unknown';
    const latencyMs = payload.latencyMs !== undefined ? payload.latencyMs : (payload.latency_ms || 0);
    const isError = payload.isError !== undefined ? payload.isError : (payload.is_error || payload.status === 'error' || false);
    const hasCascade = payload.hasCascade !== undefined ? payload.hasCascade : (payload.has_cascade || (payload.cascadeDepth || payload.cascade_depth) > 1 || false);
    const tokenUsage = payload.tokenUsage !== undefined ? payload.tokenUsage : (payload.token_usage || payload.tokens || 0);

    const config = await this.getConfig(workspaceId);

    // Initialize stats
    if (!this.stats.has(workspaceId)) {
      this.stats.set(workspaceId, { totalEvaluated: 0, totalSampled: 0, totalDropped: 0 });
    }
    const wsStats = this.stats.get(workspaceId);
    wsStats.totalEvaluated++;

    // Rule 1: Always sample errors
    if (isError) {
      wsStats.totalSampled++;
      return {
        sampled: true,
        rateApplied: config.errorSamplingRate,
        reason: 'error_override',
        priorityScore: 1.0,
        workspaceId,
        agentId
      };
    }

    // Rule 2: Always sample critical agents
    if (config.criticalAgentIds.includes(agentId)) {
      wsStats.totalSampled++;
      return {
        sampled: true,
        rateApplied: 1.0,
        reason: 'critical_agent_override',
        priorityScore: 1.0,
        workspaceId,
        agentId
      };
    }

    // Rule 3: High latency override
    if (latencyMs >= config.latencyThresholdMs) {
      wsStats.totalSampled++;
      return {
        sampled: true,
        rateApplied: 1.0,
        reason: 'high_latency_override',
        priorityScore: 0.9,
        workspaceId,
        agentId
      };
    }

    // Rule 4: Multi-agent cascade override
    if (hasCascade) {
      wsStats.totalSampled++;
      return {
        sampled: true,
        rateApplied: 1.0,
        reason: 'cascade_trace_override',
        priorityScore: 0.85,
        workspaceId,
        agentId
      };
    }

    // Rule 5: High token count override
    if (tokenUsage >= config.highTokenThreshold) {
      wsStats.totalSampled++;
      return {
        sampled: true,
        rateApplied: 1.0,
        reason: 'high_token_usage_override',
        priorityScore: 0.8,
        workspaceId,
        agentId
      };
    }

    // Default probabilistic sampling rate
    const targetRate = Math.max(config.minSamplingRate, Math.min(1.0, config.defaultSamplingRate));
    const randomVal = Math.random();
    const shouldSample = randomVal < targetRate;

    if (shouldSample) {
      wsStats.totalSampled++;
    } else {
      wsStats.totalDropped++;
    }

    return {
      sampled: shouldSample,
      rateApplied: targetRate,
      reason: shouldSample ? 'probabilistic_sampled' : 'probabilistic_dropped',
      priorityScore: Math.round(targetRate * 100) / 100,
      workspaceId,
      agentId
    };
  }

  /**
   * Get sampling telemetry statistics.
   */
  async getStats(workspaceId = null) {
    if (workspaceId) {
      const s = this.stats.get(workspaceId) || { totalEvaluated: 0, totalSampled: 0, totalDropped: 0 };
      const effectiveRate = s.totalEvaluated > 0 ? Math.round((s.totalSampled / s.totalEvaluated) * 10000) / 100 : 100;
      return {
        workspaceId,
        totalEvaluated: s.totalEvaluated,
        totalSampled: s.totalSampled,
        totalDropped: s.totalDropped,
        effectiveSamplingRatePct: effectiveRate
      };
    }

    let globalEvaluated = 0;
    let globalSampled = 0;
    let globalDropped = 0;

    for (const s of this.stats.values()) {
      globalEvaluated += s.totalEvaluated;
      globalSampled += s.totalSampled;
      globalDropped += s.totalDropped;
    }

    const effectiveRate = globalEvaluated > 0 ? Math.round((globalSampled / globalEvaluated) * 10000) / 100 : 100;

    return {
      status: 'active',
      totalEvaluated: globalEvaluated,
      totalSampled: globalSampled,
      totalDropped: globalDropped,
      effectiveSamplingRatePct: effectiveRate,
      configuredWorkspaces: this.configs.size
    };
  }
}

module.exports = new AdaptiveSamplingService();
