/**
 * Agent-Ping v3.6.0 Multi-Agent Health Consensus & Quorum Service
 * 
 * Aggregates peer agent health consensus votes, evaluates consensus quorum thresholds,
 * and manages automated quarantine/ejection transitions for unhealthy agents.
 */

const { StorageAdapter } = require('../db/storage_adapter');

class AgentHealthConsensusService {
  constructor(storageAdapter = StorageAdapter) {
    this.storageAdapter = storageAdapter;
    this.votes = new Map(); // targetAgentId -> array of vote objects
    this.states = new Map(); // targetAgentId -> health state object
  }

  setStorageAdapter(adapter) {
    this.storageAdapter = adapter;
  }

  /**
   * Submit a health consensus vote for a target agent.
   */
  async submitVote(payload = {}) {
    const voteId = `vote_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const targetAgentId = payload.targetAgentId || payload.target_agent_id || 'target-agent';
    const voterAgentId = payload.voterAgentId || payload.voter_agent_id || 'voter-agent';
    const vote = (payload.vote || 'healthy').toLowerCase(); // 'healthy', 'unhealthy', 'degraded'
    const latencyMs = typeof payload.latencyMs === 'number' ? payload.latencyMs : (payload.latency_ms || 20);
    const errorRate = typeof payload.errorRate === 'number' ? payload.errorRate : (payload.error_rate || 0.0);
    const workspaceId = payload.workspaceId || payload.workspace_id || 'default';

    const voteRecord = {
      voteId,
      targetAgentId,
      voterAgentId,
      vote,
      latencyMs,
      errorRate,
      workspaceId,
      timestamp: new Date().toISOString()
    };

    if (!this.votes.has(targetAgentId)) {
      this.votes.set(targetAgentId, []);
    }
    this.votes.get(targetAgentId).push(voteRecord);

    if (this.storageAdapter && typeof this.storageAdapter.saveHealthConsensusVote === 'function') {
      try {
        await this.storageAdapter.saveHealthConsensusVote(voteRecord);
      } catch (e) {
        // Fallback
      }
    }

    // Re-evaluate quorum after vote
    await this.evaluateQuorum(targetAgentId, workspaceId);

    return voteRecord;
  }

  /**
   * Evaluate health consensus quorum for a target agent.
   */
  async evaluateQuorum(targetAgentId, workspaceId = 'default') {
    let agentVotes = [];

    if (this.storageAdapter && typeof this.storageAdapter.getHealthConsensusVotes === 'function') {
      try {
        agentVotes = await this.storageAdapter.getHealthConsensusVotes(targetAgentId);
      } catch (e) {
        // Fallback
      }
    }

    if (!agentVotes || agentVotes.length === 0) {
      agentVotes = this.votes.get(targetAgentId) || [];
    }

    const totalVotes = agentVotes.length;
    if (totalVotes === 0) {
      return {
        targetAgentId,
        consensusStatus: 'healthy',
        quorumReached: false,
        healthyRatio: 1.0,
        totalVotes: 0
      };
    }

    const healthyVotes = agentVotes.filter(v => v.vote === 'healthy').length;
    const unhealthyVotes = agentVotes.filter(v => v.vote === 'unhealthy').length;
    const degradedVotes = agentVotes.filter(v => v.vote === 'degraded').length;

    const healthyRatio = healthyVotes / totalVotes;
    const unhealthyRatio = unhealthyVotes / totalVotes;

    let consensusStatus = 'healthy';
    if (unhealthyRatio >= 0.5) {
      consensusStatus = 'quarantined';
    } else if (degradedVotes > 0 || healthyRatio < 0.8) {
      consensusStatus = 'degraded';
    }

    const state = {
      targetAgentId,
      workspaceId,
      consensusStatus,
      quorumReached: totalVotes >= 3,
      healthyVotes,
      unhealthyVotes,
      degradedVotes,
      totalVotes,
      healthyRatio: Math.round(healthyRatio * 100) / 100,
      evaluatedAt: new Date().toISOString()
    };

    this.states.set(targetAgentId, state);

    return state;
  }

  /**
   * Get health consensus state for a target agent.
   */
  async getQuorumStatus(targetAgentId) {
    if (this.states.has(targetAgentId)) {
      return this.states.get(targetAgentId);
    }
    return this.evaluateQuorum(targetAgentId);
  }

  /**
   * Get overall consensus status summary.
   */
  async getConsensusSummary(workspaceId = null) {
    let stateList = Array.from(this.states.values());
    if (workspaceId) {
      stateList = stateList.filter(s => s.workspaceId === workspaceId);
    }

    const healthyAgents = stateList.filter(s => s.consensusStatus === 'healthy').length;
    const degradedAgents = stateList.filter(s => s.consensusStatus === 'degraded').length;
    const quarantinedAgents = stateList.filter(s => s.consensusStatus === 'quarantined').length;

    return {
      workspaceId: workspaceId || 'all',
      totalAgentsEvaluated: stateList.length,
      healthyAgents,
      degradedAgents,
      quarantinedAgents,
      consensusEngineVersion: 'v3.6.0-Consensus',
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = new AgentHealthConsensusService();
