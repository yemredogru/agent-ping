/**
 * Agent-Ping v3.0.0 - Real-Time Adaptive Agent Load Orchestrator Service
 * Evaluates multi-agent workloads against node CPU/RAM, token consumption rate,
 * priority queues (CRITICAL, HIGH, NORMAL, BATCH), and executes load shedding.
 */

class LoadOrchestratorService {
  constructor() {
    this.policies = {
      max_queue_depth: 250,
      cpu_threshold_pct: 85,
      memory_threshold_pct: 90,
      shedding_mode: 'ADAPTIVE', // 'DISABLED', 'ADAPTIVE', 'AGGRESSIVE'
      priority_drop_levels: ['BATCH'] // drop BATCH first when under load
    };

    this.stats = {
      total_evaluations: 0,
      total_admitted: 0,
      total_shed: 0,
      shed_by_priority: {
        CRITICAL: 0,
        HIGH: 0,
        NORMAL: 0,
        BATCH: 0
      },
      last_shed_at: null
    };

    this.activeQueue = [];
  }

  /**
   * Evaluate incoming agent workload request against system capacity
   */
  evaluateWorkload(requestData = {}) {
    const {
      agent_id = 'agent_unk',
      workspace_id = 'default',
      priority = 'NORMAL', // CRITICAL, HIGH, NORMAL, BATCH
      estimated_tokens = 500,
      cpu_utilization_pct = 45,
      memory_utilization_pct = 50,
      queue_depth = this.activeQueue.length
    } = requestData;

    this.stats.total_evaluations += 1;
    const timestamp = new Date().toISOString();

    // Decision logic
    let admit = true;
    let action = 'ADMITTED';
    let reason = 'System capacity within operational limits';

    if (this.policies.shedding_mode !== 'DISABLED') {
      const isOverloaded = (cpu_utilization_pct > this.policies.cpu_threshold_pct) ||
                           (memory_utilization_pct > this.policies.memory_threshold_pct) ||
                           (queue_depth >= this.policies.max_queue_depth);

      if (isOverloaded) {
        if (priority === 'BATCH' || (isOverloaded && priority === 'NORMAL' && this.policies.shedding_mode === 'AGGRESSIVE')) {
          admit = false;
          action = 'SHED';
          reason = `System overloaded (CPU: ${cpu_utilization_pct}%, RAM: ${memory_utilization_pct}%, Queue: ${queue_depth}). Shedding priority: ${priority}`;
        }
      }
    }

    if (admit) {
      this.stats.total_admitted += 1;
      this.activeQueue.push({ agent_id, priority, timestamp });
      if (this.activeQueue.length > 300) this.activeQueue.shift();
    } else {
      this.stats.total_shed += 1;
      if (this.stats.shed_by_priority[priority] !== undefined) {
        this.stats.shed_by_priority[priority] += 1;
      }
      this.stats.last_shed_at = timestamp;
    }

    return {
      admit,
      action,
      reason,
      evaluated_priority: priority,
      current_queue_depth: queue_depth,
      shedding_mode: this.policies.shedding_mode,
      evaluated_at: timestamp
    };
  }

  /**
   * Configure load orchestrator policies
   */
  configurePolicies(newPolicies = {}) {
    if (newPolicies.max_queue_depth !== undefined) this.policies.max_queue_depth = newPolicies.max_queue_depth;
    if (newPolicies.cpu_threshold_pct !== undefined) this.policies.cpu_threshold_pct = newPolicies.cpu_threshold_pct;
    if (newPolicies.memory_threshold_pct !== undefined) this.policies.memory_threshold_pct = newPolicies.memory_threshold_pct;
    if (newPolicies.shedding_mode !== undefined) this.policies.shedding_mode = newPolicies.shedding_mode;
    if (newPolicies.priority_drop_levels !== undefined) this.policies.priority_drop_levels = newPolicies.priority_drop_levels;

    return { ...this.policies };
  }

  /**
   * Get load orchestrator stats and metrics
   */
  getStats() {
    return {
      policies: { ...this.policies },
      statistics: { ...this.stats },
      active_queue_depth: this.activeQueue.length,
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = new LoadOrchestratorService();
