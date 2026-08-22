const crypto = require('crypto');

class GuardrailService {
  constructor() {
    // workspace_id -> Array of rules
    this.rulesMap = new Map();
    // workspace_id -> { tokens, lastRefill, capacity, refillRate }
    this.tokenBuckets = new Map();
    
    // Default system fallback rule per workspace
    this.defaultCapacity = 100;
    this.defaultRefillRate = 20; // 20 tokens / sec
  }

  getRules(workspaceId = 'default') {
    return this.rulesMap.get(workspaceId) || [
      {
        id: `rule_default_${workspaceId}`,
        workspace_id: workspaceId,
        rule_name: 'Default Enterprise Guardrail',
        max_prompt_tokens: 8192,
        max_cost_per_query_usd: 2.50,
        max_subagent_recursion_depth: 5,
        rate_limit_capacity: 100,
        rate_limit_refill_rate_per_sec: 20,
        action_on_breach: 'block',
        is_active: true,
        created_at: new Date().toISOString()
      }
    ];
  }

  setRules(workspaceId = 'default', rules = []) {
    const sanitizedRules = rules.map((r, idx) => ({
      id: r.id || `rule_${Date.now()}_${idx}`,
      workspace_id: workspaceId,
      rule_name: r.rule_name || `Guardrail Rule ${idx + 1}`,
      max_prompt_tokens: Number(r.max_prompt_tokens || 8192),
      max_cost_per_query_usd: Number(r.max_cost_per_query_usd || 2.50),
      max_subagent_recursion_depth: Number(r.max_subagent_recursion_depth || 5),
      rate_limit_capacity: Number(r.rate_limit_capacity || 100),
      rate_limit_refill_rate_per_sec: Number(r.rate_limit_refill_rate_per_sec || 20),
      action_on_breach: r.action_on_breach || 'block',
      is_active: r.is_active !== undefined ? Boolean(r.is_active) : true,
      created_at: r.created_at || new Date().toISOString()
    }));

    this.rulesMap.set(workspaceId, sanitizedRules);
    
    // Update token bucket parameters for this workspace
    const primaryRule = sanitizedRules[0];
    if (primaryRule) {
      const bucket = this._getOrInitBucket(workspaceId, primaryRule.rate_limit_capacity, primaryRule.rate_limit_refill_rate_per_sec);
      bucket.capacity = primaryRule.rate_limit_capacity;
      bucket.refillRate = primaryRule.rate_limit_refill_rate_per_sec;
    }

    return sanitizedRules;
  }

  _getOrInitBucket(workspaceId, capacity = 100, refillRate = 20) {
    if (!this.tokenBuckets.has(workspaceId)) {
      this.tokenBuckets.set(workspaceId, {
        tokens: capacity,
        lastRefill: Date.now(),
        capacity: capacity,
        refillRate: refillRate
      });
    }
    const bucket = this.tokenBuckets.get(workspaceId);
    this._refillBucket(bucket);
    return bucket;
  }

  _refillBucket(bucket) {
    const now = Date.now();
    const elapsedSec = (now - bucket.lastRefill) / 1000;
    if (elapsedSec > 0) {
      bucket.tokens = Math.min(bucket.capacity, bucket.tokens + elapsedSec * bucket.refillRate);
      bucket.lastRefill = now;
    }
  }

  getRateLimitStats(workspaceId = 'default') {
    const rules = this.getRules(workspaceId);
    const primary = rules[0] || {};
    const capacity = primary.rate_limit_capacity || this.defaultCapacity;
    const refillRate = primary.rate_limit_refill_rate_per_sec || this.defaultRefillRate;
    
    const bucket = this._getOrInitBucket(workspaceId, capacity, refillRate);
    
    return {
      workspace_id: workspaceId,
      available_tokens: Math.floor(bucket.tokens),
      capacity: bucket.capacity,
      refill_rate_per_sec: bucket.refillRate,
      window_reset_sec: bucket.tokens < bucket.capacity ? Math.ceil((bucket.capacity - bucket.tokens) / bucket.refillRate) : 0,
      is_throttled: bucket.tokens < 1
    };
  }

  evaluate(workspaceId = 'default', payload = {}) {
    const rules = this.getRules(workspaceId).filter(r => r.is_active);
    const violations = [];
    let recommendedAction = 'allow';

    // 1. Evaluate Token Bucket Rate Limiting
    const primaryRule = rules[0];
    const capacity = primaryRule ? primaryRule.rate_limit_capacity : this.defaultCapacity;
    const refillRate = primaryRule ? primaryRule.rate_limit_refill_rate_per_sec : this.defaultRefillRate;
    const bucket = this._getOrInitBucket(workspaceId, capacity, refillRate);

    if (bucket.tokens < 1) {
      violations.push({
        type: 'RATE_LIMIT_EXCEEDED',
        message: `Token bucket depleted. Available: ${Math.floor(bucket.tokens)} tokens.`,
        limit: bucket.capacity
      });
      recommendedAction = 'block';
    } else {
      // Consume 1 token from bucket
      bucket.tokens -= 1;
    }

    // 2. Evaluate Rule Constraints
    const promptTokens = Number(payload.prompt_tokens || 0);
    const estimatedCostUsd = Number(payload.estimated_cost_usd || 0);
    const recursionDepth = Number(payload.subagent_depth || payload.depth || 0);
    const promptText = payload.prompt || '';

    for (const rule of rules) {
      // Prompt token threshold check
      if (promptTokens > rule.max_prompt_tokens) {
        violations.push({
          rule_id: rule.id,
          type: 'MAX_PROMPT_TOKENS_EXCEEDED',
          message: `Prompt tokens (${promptTokens}) exceeds max allowed limit (${rule.max_prompt_tokens}).`,
          threshold: rule.max_prompt_tokens,
          value: promptTokens
        });
        if (rule.action_on_breach === 'block' || recommendedAction !== 'block') {
          recommendedAction = rule.action_on_breach;
        }
      }

      // Query cost check
      if (estimatedCostUsd > rule.max_cost_per_query_usd) {
        violations.push({
          rule_id: rule.id,
          type: 'MAX_QUERY_COST_EXCEEDED',
          message: `Estimated query cost ($${estimatedCostUsd.toFixed(4)}) exceeds max budget ($${rule.max_cost_per_query_usd.toFixed(4)}).`,
          threshold: rule.max_cost_per_query_usd,
          value: estimatedCostUsd
        });
        if (rule.action_on_breach === 'block' || recommendedAction !== 'block') {
          recommendedAction = rule.action_on_breach;
        }
      }

      // Recursion depth check
      if (recursionDepth > rule.max_subagent_recursion_depth) {
        violations.push({
          rule_id: rule.id,
          type: 'MAX_RECURSION_DEPTH_EXCEEDED',
          message: `Subagent recursion depth (${recursionDepth}) exceeds max depth limit (${rule.max_subagent_recursion_depth}).`,
          threshold: rule.max_subagent_recursion_depth,
          value: recursionDepth
        });
        if (rule.action_on_breach === 'block' || recommendedAction !== 'block') {
          recommendedAction = rule.action_on_breach;
        }
      }
    }

    const passed = violations.length === 0;

    return {
      passed,
      workspace_id: workspaceId,
      action: passed ? 'allow' : recommendedAction,
      violations,
      rate_limit_remaining: Math.floor(bucket.tokens),
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = new GuardrailService();
