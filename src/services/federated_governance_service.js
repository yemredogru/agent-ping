const { StorageAdapter } = require('../db/storage_adapter');

class FederatedGovernanceService {
  constructor() {
    this.storage = StorageAdapter;
    this.inMemoryNodes = new Map();
    this.inMemoryAnomalies = [];
    this.inMemoryQuarantines = new Map();
    this.inMemorySynthesisRules = new Map();
  }

  // --- Federated Telemetry Mesh ---

  async registerFederatedNode({ cluster_id = 'cluster_default', node_id, endpoint, region = 'us-east-1', weight = 1.0 }) {
    if (!node_id || !endpoint) {
      throw new Error('node_id and endpoint are required for federated node registration');
    }

    const nodeRecord = {
      node_id,
      cluster_id,
      endpoint,
      region,
      weight,
      status: 'ONLINE',
      registered_at: new Date().toISOString(),
      last_heartbeat: new Date().toISOString()
    };

    try {
      if (typeof this.storage.saveFederatedNode === 'function') {
        return await this.storage.saveFederatedNode(nodeRecord);
      }
    } catch (err) {
      console.warn('[FederatedGovernanceService] Storage error, falling back to memory:', err.message);
    }

    this.inMemoryNodes.set(node_id, nodeRecord);
    return nodeRecord;
  }

  async heartbeatFederatedNode({ node_id, metrics = {} }) {
    if (!node_id) {
      throw new Error('node_id is required for node heartbeat');
    }

    let node = null;
    try {
      if (typeof this.storage.getFederatedNodes === 'function') {
        const nodes = await this.storage.getFederatedNodes({ node_id });
        if (Array.isArray(nodes) && nodes.length > 0) node = nodes[0];
      }
    } catch (err) {
      // Fallback
    }

    if (!node) {
      node = this.inMemoryNodes.get(node_id);
    }

    if (!node) {
      throw new Error(`Federated node '${node_id}' not found`);
    }

    node.last_heartbeat = new Date().toISOString();
    node.metrics = metrics;
    node.status = 'ONLINE';

    try {
      if (typeof this.storage.saveFederatedNode === 'function') {
        await this.storage.saveFederatedNode(node);
      }
    } catch (err) {
      // Memory fallback
    }

    this.inMemoryNodes.set(node_id, node);
    return node;
  }

  async getFederatedNodes({ cluster_id = 'all', region = 'all' }) {
    try {
      if (typeof this.storage.getFederatedNodes === 'function') {
        const nodes = await this.storage.getFederatedNodes({ cluster_id, region });
        if (Array.isArray(nodes) && nodes.length > 0) return nodes;
      }
    } catch (err) {
      // Fallback
    }

    return Array.from(this.inMemoryNodes.values()).filter(n => {
      const matchCluster = cluster_id === 'all' || n.cluster_id === cluster_id;
      const matchRegion = region === 'all' || n.region === region;
      return matchCluster && matchRegion;
    });
  }

  async syncFederatedCluster({ cluster_id = 'cluster_default' }) {
    const nodes = await this.getFederatedNodes({ cluster_id });
    const now = Date.now();

    const activeNodes = nodes.map(n => {
      const lastHbMs = new Date(n.last_heartbeat).getTime();
      const isStale = (now - lastHbMs) > 60000;
      return {
        ...n,
        status: isStale ? 'DEGRADED' : 'ONLINE'
      };
    });

    return {
      status: 'FEDERATED_SYNC_COMPLETE',
      cluster_id,
      synced_at: new Date().toISOString(),
      total_nodes: activeNodes.length,
      online_nodes: activeNodes.filter(n => n.status === 'ONLINE').length,
      degraded_nodes: activeNodes.filter(n => n.status === 'DEGRADED').length,
      mesh_topology: activeNodes
    };
  }

  // --- Real-Time Anomaly Synthesis ---

  async configureAnomalySynthesisRule({ rule_name, metric = 'token_cost_usd', threshold = 10.0, action = 'TRIGGER_ANOMALY' }) {
    if (!rule_name) {
      throw new Error('rule_name is required for anomaly synthesis rule');
    }

    const rule = {
      rule_id: `synth_rule_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      rule_name,
      metric,
      threshold,
      action,
      created_at: new Date().toISOString()
    };

    this.inMemorySynthesisRules.set(rule.rule_id, rule);
    return rule;
  }

  async synthesizeAnomaly({ workspace_id = 'default', agent_id, metric = 'latency_ms', value = 0, anomaly_type = 'LATENCY_SPIKE' }) {
    if (!agent_id) {
      throw new Error('agent_id is required for anomaly synthesis');
    }

    // Calculate synthetic anomaly composite risk score (0 - 100)
    let baseScore = 20;
    if (metric === 'token_cost_usd' && value > 5.0) baseScore += 50;
    if (metric === 'latency_ms' && value > 3000) baseScore += 40;
    if (metric === 'error_rate' && value > 0.2) baseScore += 60;
    const compositeRiskScore = Math.min(100, baseScore);

    const anomalyRecord = {
      anomaly_id: `synth_anom_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      workspace_id,
      agent_id,
      metric,
      value,
      anomaly_type,
      risk_score: compositeRiskScore,
      severity: compositeRiskScore >= 75 ? 'CRITICAL' : (compositeRiskScore >= 50 ? 'HIGH' : 'MEDIUM'),
      synthesized_at: new Date().toISOString()
    };

    try {
      if (typeof this.storage.saveSynthesizedAnomaly === 'function') {
        await this.storage.saveSynthesizedAnomaly(anomalyRecord);
      }
    } catch (err) {
      console.warn('[FederatedGovernanceService] Anomaly storage error, memory fallback used:', err.message);
    }

    this.inMemoryAnomalies.unshift(anomalyRecord);
    return anomalyRecord;
  }

  async getSynthesizedAnomalies({ workspace_id = 'default', agent_id = 'all', limit = 50 }) {
    try {
      if (typeof this.storage.getSynthesizedAnomalies === 'function') {
        const list = await this.storage.getSynthesizedAnomalies({ workspace_id, agent_id, limit });
        if (Array.isArray(list) && list.length > 0) return list;
      }
    } catch (err) {
      // Fallback
    }

    return this.inMemoryAnomalies
      .filter(a => (workspace_id === 'all' || a.workspace_id === workspace_id) && (agent_id === 'all' || a.agent_id === agent_id))
      .slice(0, limit);
  }

  // --- Autonomous Swarm Self-Governance ---

  async evaluateSwarmGovernance({ workspace_id = 'default', agent_id, composite_score = 0 }) {
    if (!agent_id) {
      throw new Error('agent_id is required for governance evaluation');
    }

    const isQuarantineRequired = composite_score >= 80;
    let quarantineRecord = null;

    if (isQuarantineRequired) {
      quarantineRecord = await this.quarantineAgent({
        workspace_id,
        agent_id,
        reason: `Governance quorum violation: Composite Risk Score ${composite_score} exceeds quarantine threshold 80`,
        quarantine_ttl_sec: 3600
      });
    }

    return {
      evaluation_id: `gov_eval_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      workspace_id,
      agent_id,
      composite_score,
      governance_action: isQuarantineRequired ? 'QUARANTINE_AGENT' : 'MONITOR_AGENT',
      quarantine_details: quarantineRecord,
      evaluated_at: new Date().toISOString()
    };
  }

  async quarantineAgent({ workspace_id = 'default', agent_id, reason = 'Quarantine threshold exceeded', quarantine_ttl_sec = 3600 }) {
    if (!agent_id) {
      throw new Error('agent_id is required for agent quarantine');
    }

    const quarantineRecord = {
      quarantine_id: `quar_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      workspace_id,
      agent_id,
      reason,
      status: 'ACTIVE',
      quarantine_ttl_sec,
      quarantined_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + quarantine_ttl_sec * 1000).toISOString()
    };

    try {
      if (typeof this.storage.saveQuarantinedAgent === 'function') {
        await this.storage.saveQuarantinedAgent(quarantineRecord);
      }
    } catch (err) {
      console.warn('[FederatedGovernanceService] Quarantine storage error, memory fallback used:', err.message);
    }

    this.inMemoryQuarantines.set(agent_id, quarantineRecord);
    return quarantineRecord;
  }

  async getGovernanceQuorumStatus({ workspace_id = 'default' }) {
    const nodes = await this.getFederatedNodes({ cluster_id: 'all' });
    const anomalies = await this.getSynthesizedAnomalies({ workspace_id, limit: 100 });
    const activeQuarantines = Array.from(this.inMemoryQuarantines.values()).filter(q => q.status === 'ACTIVE');

    const totalNodes = Math.max(1, nodes.length);
    const healthyNodes = nodes.filter(n => n.status === 'ONLINE').length;
    const quorumPercentage = Math.round((healthyNodes / totalNodes) * 100);

    return {
      status: 'GOVERNANCE_QUORUM_HEALTHY',
      workspace_id,
      quorum_healthy: quorumPercentage >= 50,
      quorum_percentage: quorumPercentage,
      total_mesh_nodes: totalNodes,
      active_quarantines_count: activeQuarantines.length,
      synthesized_anomalies_count: anomalies.length,
      active_quarantines: activeQuarantines,
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = new FederatedGovernanceService();
