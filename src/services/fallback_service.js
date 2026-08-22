/**
 * Model Fallback Routing & Token Budget Circuit Breaker Engine (v1.7.0)
 * 
 * Manages fallback model chains and circuit breakers per workspace when LLM providers
 * experience rate-limits, rate spikes, budget exhaustion, or 5xx failures.
 */

class FallbackService {
  constructor() {
    // Map of workspace_id -> Array of { primaryModel, fallbackModels: [], maxCostThresholdUsd }
    this.fallbackRules = new Map();
    // Map of workspaceId:model -> { state: 'CLOSED'|'OPEN'|'HALF_OPEN', failures: number, lastTrippedAt: number }
    this.circuitBreakers = new Map();
    
    this.DEFAULT_FAILURE_THRESHOLD = 3;
    this.DEFAULT_RESET_TIMEOUT_MS = 60000; // 1 minute
  }

  setRules(workspaceId, rules) {
    const wsId = workspaceId || 'default';
    if (!Array.isArray(rules)) {
      throw new Error('Rules must be an array of fallback rule configurations');
    }
    this.fallbackRules.set(wsId, rules);
    return this.getRules(wsId);
  }

  getRules(workspaceId) {
    const wsId = workspaceId || 'default';
    return this.fallbackRules.get(wsId) || [
      {
        primary_model: 'openrouter/anthropic/claude-3.5-sonnet',
        fallback_models: ['openrouter/meta-llama/llama-3.3-70b', 'ollama/deepseek-r1'],
        max_cost_threshold_usd: 5.0
      },
      {
        primary_model: 'gpt-4o',
        fallback_models: ['gpt-4o-mini', 'ollama/llama3.1'],
        max_cost_threshold_usd: 10.0
      }
    ];
  }

  getCircuitBreakerKey(workspaceId, model) {
    return `${workspaceId || 'default'}:${model || 'unknown'}`;
  }

  getCircuitBreakerState(workspaceId, model) {
    const key = this.getCircuitBreakerKey(workspaceId, model);
    const cb = this.circuitBreakers.get(key) || { state: 'CLOSED', failures: 0, lastTrippedAt: 0 };

    if (cb.state === 'OPEN' && Date.now() - cb.lastTrippedAt > this.DEFAULT_RESET_TIMEOUT_MS) {
      cb.state = 'HALF_OPEN';
      this.circuitBreakers.set(key, cb);
    }
    return cb;
  }

  recordFailure(workspaceId, model) {
    const key = this.getCircuitBreakerKey(workspaceId, model);
    const cb = this.getCircuitBreakerState(workspaceId, model);
    cb.failures += 1;

    if (cb.failures >= this.DEFAULT_FAILURE_THRESHOLD || cb.state === 'HALF_OPEN') {
      cb.state = 'OPEN';
      cb.lastTrippedAt = Date.now();
    }
    this.circuitBreakers.set(key, cb);
    return cb;
  }

  recordSuccess(workspaceId, model) {
    const key = this.getCircuitBreakerKey(workspaceId, model);
    const cb = { state: 'CLOSED', failures: 0, lastTrippedAt: Date.now() };
    this.circuitBreakers.set(key, cb);
    return cb;
  }

  evaluateFallback(workspaceId, pingData) {
    const wsId = workspaceId || pingData.workspace_id || 'default';
    const currentModel = pingData.model || pingData.model_name || 'unknown';
    const status = (pingData.status || '').toUpperCase();
    const errorMsg = (pingData.error || pingData.error_message || '').toLowerCase();
    const totalCost = pingData.total_cost_usd || pingData.cost_usd || 0;

    const cbState = this.getCircuitBreakerState(wsId, currentModel);

    const isErrorStatus = status === 'ERROR' || status === 'FAILED' || status === 'RATE_LIMIT';
    const isRateLimited = errorMsg.includes('429') || errorMsg.includes('rate limit') || errorMsg.includes('quota');
    const isServerError = errorMsg.includes('500') || errorMsg.includes('503') || errorMsg.includes('overloaded');

    const rules = this.getRules(wsId);
    const matchedRule = rules.find(r => r.primary_model === currentModel || currentModel.includes(r.primary_model));

    const maxCostExceeded = matchedRule && matchedRule.max_cost_threshold_usd && totalCost > matchedRule.max_cost_threshold_usd;

    if (cbState.state === 'OPEN') {
      const fallbackModels = (matchedRule && matchedRule.fallback_models) || ['ollama/deepseek-r1'];
      const recommendedFallback = fallbackModels[0];
      return {
        triggered: true,
        primary_model: currentModel,
        recommended_fallback_model: recommendedFallback,
        fallback_chain: fallbackModels,
        reason: 'CIRCUIT_BREAKER_OPEN',
        circuit_breaker: cbState
      };
    }

    const shouldTriggerFallback = isErrorStatus || isRateLimited || isServerError || maxCostExceeded;

    if (!shouldTriggerFallback) {
      const cb = this.recordSuccess(wsId, currentModel);
      return {
        triggered: false,
        active_model: currentModel,
        circuit_breaker: cb
      };
    }

    const cb = this.recordFailure(wsId, currentModel);
    const fallbackModels = (matchedRule && matchedRule.fallback_models) || ['ollama/deepseek-r1'];
    const recommendedFallback = fallbackModels[0];

    return {
      triggered: true,
      primary_model: currentModel,
      recommended_fallback_model: recommendedFallback,
      fallback_chain: fallbackModels,
      reason: maxCostExceeded ? 'COST_THRESHOLD_EXCEEDED' : isRateLimited ? 'RATE_LIMIT_EXCEEDED' : 'PROVIDER_ERROR',
      circuit_breaker: cb
    };
  }
}

module.exports = new FallbackService();
