/**
 * Agent-Ping v4.1.0 Swarm Governance, Real-Time Loop Deadlock Prevention & Token Rate-Limiting Service
 */

class SwarmGovernanceService {
  constructor() {
    // In-memory governance rules
    this.rules = [
      {
        id: 'rule_max_recursion_depth',
        name: 'Max Agent Call Chain Recursion Depth',
        enabled: true,
        maxDepth: 5,
        action: 'circuit_break'
      },
      {
        id: 'rule_token_rate_limit',
        name: 'Token Velocity & Budget Rate Limit',
        enabled: true,
        maxTokensPerMin: 100000,
        maxCostPerMinUsd: 5.0,
        action: 'throttle'
      },
      {
        id: 'rule_loop_deadlock_detection',
        name: 'Duplicate Payload Cycle Detection',
        enabled: true,
        maxDuplicatePayloads: 3,
        action: 'circuit_break'
      }
    ];

    // Call chain history: session -> array of { agentId, parentAgentId, payloadHash, timestamp }
    this.callChains = new Map();
    // Rate limit window: agentId -> { tokensUsed, costUsd, windowStart }
    this.rateLimitWindows = new Map();
    // Active deadlocks: deadlockId -> deadlock object
    this.activeDeadlocks = new Map();
    // Audit log of governance events
    this.governanceEvents = [];
  }

  /**
   * Evaluate a swarm agent call for loop deadlocks and rate limits
   */
  evaluateCall(agentId, parentAgentId, traceId, payloadHash, tokensUsed = 0, costUsd = 0) {
    const now = Date.now();

    // 1. Rate Limit Evaluation
    let window = this.rateLimitWindows.get(agentId);
    if (!window || now - window.windowStart > 60000) {
      window = { tokensUsed: 0, costUsd: 0.0, windowStart: now };
      this.rateLimitWindows.set(agentId, window);
    }
    window.tokensUsed += tokensUsed;
    window.costUsd += costUsd;

    const rateRule = this.rules.find(r => r.id === 'rule_token_rate_limit' && r.enabled);
    let rateLimitExceeded = false;
    if (rateRule && (window.tokensUsed > rateRule.maxTokensPerMin || window.costUsd > rateRule.maxCostPerMinUsd)) {
      rateLimitExceeded = true;
    }

    // 2. Call Chain Recursion Depth & Cycle Detection
    const chainKey = traceId || `trace_${agentId}`;
    let chain = this.callChains.get(chainKey) || [];
    
    // Check depth
    const recursionDepth = chain.filter(c => c.agentId === agentId).length + 1;
    const maxDepthRule = this.rules.find(r => r.id === 'rule_max_recursion_depth' && r.enabled);
    const depthExceeded = maxDepthRule && recursionDepth > maxDepthRule.maxDepth;

    // Check duplicate payload cycle
    const payloadRule = this.rules.find(r => r.id === 'rule_loop_deadlock_detection' && r.enabled);
    const duplicateCount = payloadHash ? chain.filter(c => c.agentId === agentId && c.payloadHash === payloadHash).length + 1 : 1;
    const cycleDetected = payloadRule && duplicateCount >= payloadRule.maxDuplicatePayloads;

    // Append to chain
    chain.push({ agentId, parentAgentId, payloadHash, timestamp: now });
    this.callChains.set(chainKey, chain.slice(-20)); // keep last 20

    // Deadlock determination
    let action = 'allow';
    let status = 'approved';
    let deadlockDetails = null;

    if (depthExceeded || cycleDetected) {
      action = 'circuit_break';
      status = 'deadlock_blocked';
      const deadlockId = `dl_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      deadlockDetails = {
        deadlockId,
        agentId,
        parentAgentId,
        traceId: chainKey,
        reason: cycleDetected ? 'Duplicate payload cycle detected' : 'Max call chain recursion depth exceeded',
        recursionDepth,
        duplicateCount,
        detectedAt: new Date().toISOString(),
        status: 'active'
      };
      this.activeDeadlocks.set(deadlockId, deadlockDetails);
    } else if (rateLimitExceeded) {
      action = 'throttle';
      status = 'rate_limited';
    }

    const event = {
      eventId: `gov_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      agentId,
      parentAgentId,
      traceId: chainKey,
      status,
      action,
      recursionDepth,
      tokensUsedWindow: window.tokensUsed,
      costUsdWindow: window.costUsd,
      deadlockId: deadlockDetails ? deadlockDetails.deadlockId : null,
      timestamp: new Date().toISOString()
    };

    this.governanceEvents.unshift(event);
    if (this.governanceEvents.length > 500) this.governanceEvents.pop();

    return {
      allowed: action === 'allow',
      action,
      status,
      recursionDepth,
      rateLimitExceeded,
      windowTokens: window.tokensUsed,
      windowCostUsd: window.costUsd,
      deadlock: deadlockDetails,
      event
    };
  }

  getRules() {
    return this.rules;
  }

  setRules(newRules) {
    this.rules = newRules;
    return this.rules;
  }

  getDeadlocks() {
    return Array.from(this.activeDeadlocks.values());
  }

  resolveDeadlock(deadlockId) {
    if (this.activeDeadlocks.has(deadlockId)) {
      const dl = this.activeDeadlocks.get(deadlockId);
      dl.status = 'resolved';
      dl.resolvedAt = new Date().toISOString();
      this.activeDeadlocks.delete(deadlockId);
      return { resolved: true, deadlock: dl };
    }
    return { resolved: false, message: 'Deadlock ID not found' };
  }

  getRateLimits(agentId = null) {
    if (agentId) {
      return this.rateLimitWindows.get(agentId) || { tokensUsed: 0, costUsd: 0.0, windowStart: Date.now() };
    }
    const result = {};
    for (const [key, val] of this.rateLimitWindows.entries()) {
      result[key] = val;
    }
    return result;
  }

  getStats() {
    return {
      activeRules: this.rules.filter(r => r.enabled).length,
      activeDeadlocks: this.activeDeadlocks.size,
      totalGovernanceEvents: this.governanceEvents.length,
      trackedAgents: this.rateLimitWindows.size
    };
  }
}

module.exports = new SwarmGovernanceService();
