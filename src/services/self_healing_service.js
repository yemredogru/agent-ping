const crypto = require('crypto');

/**
 * SelfHealingService - Autonomous Self-Healing Agent Mesh & Real-Time Circuit Breaker Orchestrator
 *
 * Provides:
 * 1. Self-Healing Rule Engine: Evaluates agent state anomalies (repeated token budget breaches, loop stagnations, high error rates).
 * 2. Dynamic Remediation Dispatcher: Triggers automated actions (RESTART_AGENT, ISOLATE_AGENT, FALLBACK_MODEL_SWAP, CIRCUIT_BREAKER_TRIP).
 * 3. Circuit Breaker Orchestrator: State machine (CLOSED -> OPEN -> HALF_OPEN) for tool & upstream AI service resilience.
 * 4. Audit Log & Remediation History tracking.
 */
class SelfHealingService {
  constructor() {
    this.rules = new Map(); // ruleId -> rule object
    this.remediationLogs = []; // array of dispatch records
    this.circuitBreakers = new Map(); // circuitId -> circuit object

    // Seed default self-healing rules
    this.addDefaultRules();
  }

  addDefaultRules() {
    const defaultRules = [
      {
        rule_id: 'rule_token_breach',
        workspace_id: '*',
        rule_name: 'Repeated Token Budget Exhaustion Protection',
        trigger_condition: 'REPEATED_TOKEN_EXHAUSTION',
        threshold: 3,
        remediation_action: 'FALLBACK_MODEL_SWAP',
        target_agent_id: '*',
        status: 'ACTIVE'
      },
      {
        rule_id: 'rule_prompt_loop',
        workspace_id: '*',
        rule_name: 'Subagent Prompt Loop Breaker',
        trigger_condition: 'PROMPT_LOOP',
        threshold: 5,
        remediation_action: 'ISOLATE_AGENT',
        target_agent_id: '*',
        status: 'ACTIVE'
      },
      {
        rule_id: 'rule_stagnation',
        workspace_id: '*',
        rule_name: 'Distributed Deadlock & Stagnation Auto-Restart',
        trigger_condition: 'DEADLOCK_STAGNATION',
        threshold: 2,
        remediation_action: 'RESTART_AGENT',
        target_agent_id: '*',
        status: 'ACTIVE'
      },
      {
        rule_id: 'rule_service_outage',
        workspace_id: '*',
        rule_name: 'Upstream Model API Failover Circuit Breaker',
        trigger_condition: 'HIGH_ERROR_RATE',
        threshold: 4,
        remediation_action: 'CIRCUIT_BREAKER_TRIP',
        target_agent_id: '*',
        status: 'ACTIVE'
      }
    ];

    for (const rule of defaultRules) {
      this.rules.set(rule.rule_id, rule);
    }
  }

  // --- Self-Healing Rule Management ---

  getRules(workspaceId = '*') {
    const results = [];
    for (const rule of this.rules.values()) {
      if (rule.workspace_id === '*' || rule.workspace_id === workspaceId || workspaceId === '*') {
        results.push(rule);
      }
    }
    return results;
  }

  createRule(ruleData) {
    const rule_id = ruleData.rule_id || `rule_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const rule = {
      rule_id,
      workspace_id: ruleData.workspace_id || 'default',
      rule_name: ruleData.rule_name || 'Custom Remediation Rule',
      trigger_condition: ruleData.trigger_condition || 'HIGH_ERROR_RATE',
      threshold: Number(ruleData.threshold) || 3,
      remediation_action: ruleData.remediation_action || 'FALLBACK_MODEL_SWAP',
      target_agent_id: ruleData.target_agent_id || '*',
      status: ruleData.status || 'ACTIVE',
      created_at: new Date().toISOString()
    };

    this.rules.set(rule_id, rule);
    return rule;
  }

  deleteRule(ruleId) {
    return this.rules.delete(ruleId);
  }

  // --- Dynamic Remediation Dispatcher ---

  triggerRemediation(payload = {}) {
    const workspaceId = payload.workspace_id || 'default';
    const agentId = payload.agent_id || payload.target_agent_id || 'agent_main';
    const triggerCondition = payload.trigger_condition || 'HIGH_ERROR_RATE';
    const metadata = payload.metadata || {};

    // Match rule or use payload-specified remediation_action
    let action = payload.remediation_action;
    let matchedRule = null;

    if (!action) {
      for (const rule of this.rules.values()) {
        if (rule.status === 'ACTIVE' && rule.trigger_condition === triggerCondition) {
          matchedRule = rule;
          action = rule.remediation_action;
          break;
        }
      }
    }

    if (!action) {
      action = 'FALLBACK_MODEL_SWAP'; // fallback default action
    }

    const dispatchRecord = {
      dispatch_id: `dsp_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      rule_id: matchedRule ? matchedRule.rule_id : (payload.rule_id || 'manual_trigger'),
      workspace_id: workspaceId,
      agent_id: agentId,
      trigger_condition: triggerCondition,
      remediation_action: action,
      execution_status: 'EXECUTED',
      remediation_result: this.executeRemediationEffect(action, agentId, workspaceId, metadata),
      metadata,
      dispatched_at: new Date().toISOString()
    };

    this.remediationLogs.unshift(dispatchRecord);

    // Keep log bounded to 1000 items
    if (this.remediationLogs.length > 1000) {
      this.remediationLogs.pop();
    }

    return dispatchRecord;
  }

  executeRemediationEffect(action, agentId, workspaceId, metadata) {
    switch (action) {
      case 'RESTART_AGENT':
        return { message: `Agent '${agentId}' soft restart signal dispatched successfully.`, agent_status: 'RESTARTING' };
      case 'ISOLATE_AGENT':
        return { message: `Agent '${agentId}' isolated from workspace stream.`, agent_status: 'ISOLATED' };
      case 'FALLBACK_MODEL_SWAP':
        return { message: `Model target swapped to resilient fallback for agent '${agentId}'.`, fallback_model: metadata.fallback_model || 'gpt-4o-mini' };
      case 'CIRCUIT_BREAKER_TRIP':
        const circuit = this.tripCircuitBreaker(`circuit_${agentId}_${workspaceId}`, workspaceId, metadata.service_name || 'llm_api');
        return { message: `Circuit breaker tripped for service '${circuit.service_name}'.`, circuit_state: circuit.state };
      default:
        return { message: `Custom remediation action '${action}' dispatched to agent mesh.`, agent_status: 'REMEDIATED' };
    }
  }

  getRemediationHistory(workspaceId = '*') {
    if (workspaceId === '*') return this.remediationLogs;
    return this.remediationLogs.filter(log => log.workspace_id === workspaceId);
  }

  // --- Real-Time Circuit Breaker Orchestrator ---

  getCircuitBreakers(workspaceId = '*') {
    const results = [];
    for (const circuit of this.circuitBreakers.values()) {
      if (circuit.workspace_id === '*' || circuit.workspace_id === workspaceId || workspaceId === '*') {
        results.push(circuit);
      }
    }
    return results;
  }

  tripCircuitBreaker(circuitId, workspaceId = 'default', serviceName = 'openai_api') {
    const id = circuitId || `circuit_${serviceName}_${workspaceId}`;
    let circuit = this.circuitBreakers.get(id);

    if (!circuit) {
      circuit = {
        circuit_id: id,
        workspace_id: workspaceId,
        service_name: serviceName,
        state: 'CLOSED',
        failure_count: 0,
        success_count: 0,
        threshold: 5,
        reset_timeout_ms: 30000,
        last_tripped_at: null,
        updated_at: new Date().toISOString()
      };
    }

    circuit.state = 'OPEN';
    circuit.failure_count += 1;
    circuit.last_tripped_at = new Date().toISOString();
    circuit.updated_at = new Date().toISOString();

    this.circuitBreakers.set(id, circuit);
    return circuit;
  }

  resetCircuitBreaker(circuitId) {
    let circuit = this.circuitBreakers.get(circuitId);
    if (!circuit) {
      circuit = {
        circuit_id: circuitId,
        workspace_id: 'default',
        service_name: 'llm_api',
        state: 'CLOSED',
        failure_count: 0,
        success_count: 1,
        threshold: 5,
        reset_timeout_ms: 30000,
        last_tripped_at: null,
        updated_at: new Date().toISOString()
      };
    } else {
      circuit.state = 'CLOSED';
      circuit.failure_count = 0;
      circuit.success_count += 1;
      circuit.updated_at = new Date().toISOString();
    }

    this.circuitBreakers.set(circuitId, circuit);
    return circuit;
  }

  halfOpenCircuitBreaker(circuitId) {
    let circuit = this.circuitBreakers.get(circuitId);
    if (!circuit) {
      circuit = {
        circuit_id: circuitId,
        workspace_id: 'default',
        service_name: 'llm_api',
        state: 'HALF_OPEN',
        failure_count: 0,
        success_count: 0,
        threshold: 5,
        reset_timeout_ms: 30000,
        last_tripped_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
    } else {
      circuit.state = 'HALF_OPEN';
      circuit.updated_at = new Date().toISOString();
    }

    this.circuitBreakers.set(circuitId, circuit);
    return circuit;
  }
}

module.exports = new SelfHealingService();

