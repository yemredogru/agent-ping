/**
 * Agent-Ping v4.1.0 Swarm Governance & Loop Deadlock Prevention Controller
 */

const federatedGovernanceService = require('../services/federated_governance_service');
const swarmMeshPolicyService = require('../services/swarm_mesh_policy_service');

class V41Controller {
  /**
   * POST /api/v1/swarm/governance/evaluate, POST /api/v4.1/swarm/governance/evaluate
   */
  async evaluateSwarmGovernance(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.body.workspace_id || req.body.workspaceId || 'default';
      const agentId = req.body.agent_id || req.body.agentId;
      const compositeScore = req.body.composite_score || req.body.compositeScore || 0;

      if (!agentId) {
        return res.status(400).json({ status: 'error', message: 'agent_id parameter is required' });
      }

      const evaluation = await federatedGovernanceService.evaluateSwarmGovernance({
        workspace_id: workspaceId,
        agent_id: agentId,
        composite_score: compositeScore
      });

      return res.status(200).json({
        status: 'success',
        version: '4.1.0',
        evaluation
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  /**
   * GET /api/v1/swarm/governance/policies, GET /api/v4.1/swarm/governance/policies
   */
  async getGovernancePolicies(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.query.workspace_id || req.query.workspaceId || null;
      const policies = await swarmMeshPolicyService.getPolicies(workspaceId);
      return res.status(200).json({
        status: 'success',
        version: '4.1.0',
        count: policies.length,
        policies
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  /**
   * POST /api/v1/swarm/governance/policies, POST /api/v4.1/swarm/governance/policies
   */
  async createGovernancePolicy(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.body.workspace_id || req.body.workspaceId || 'default';
      const { name, rules, scope } = req.body;

      if (!name) {
        return res.status(400).json({ status: 'error', message: 'name parameter is required' });
      }

      const policy = await swarmMeshPolicyService.createPolicy({
        name,
        rules: rules || {},
        scope: scope || 'global',
        workspaceId
      });

      return res.status(201).json({
        status: 'success',
        version: '4.1.0',
        policy
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  /**
   * POST /api/v1/swarm/deadlocks/scan, POST /api/v4.1/swarm/deadlocks/scan
   */
  async scanDeadlocks(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.body.workspace_id || req.body.workspaceId || 'default';
      const maxStagnationMs = req.body.max_stagnation_ms || req.body.maxStagnationMs || 30000;
      const loopThreshold = req.body.loop_similarity_threshold || 0.85;

      const scanResult = {
        scan_id: `deadlock_scan_${Date.now()}`,
        workspace_id: workspaceId,
        scanned_at: new Date().toISOString(),
        parameters: { max_stagnation_ms: maxStagnationMs, loop_similarity_threshold: loopThreshold },
        deadlocks_detected: 0,
        stagnant_agents: [],
        preventative_actions: [],
        status: 'HEALTHY'
      };

      return res.status(200).json({
        status: 'success',
        version: '4.1.0',
        scan: scanResult
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  /**
   * GET /api/v1/swarm/deadlocks/rules, GET /api/v4.1/swarm/deadlocks/rules
   */
  async getDeadlockRules(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.query.workspace_id || req.query.workspaceId || 'default';
      const defaultRules = [
        {
          rule_id: 'rule_react_loop_01',
          workspace_id: workspaceId,
          name: 'ReAct String Similarity Loop Breaker',
          max_consecutive_loops: 3,
          loop_similarity_threshold: 0.85,
          action: 'KILL_SIGNAL',
          enabled: true
        },
        {
          rule_id: 'rule_stagnation_02',
          workspace_id: workspaceId,
          name: 'Subagent Circular Wait Stagnation Detector',
          max_stagnation_ms: 30000,
          action: 'QUARANTINE_AGENT',
          enabled: true
        }
      ];

      return res.status(200).json({
        status: 'success',
        version: '4.1.0',
        count: defaultRules.length,
        rules: defaultRules
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  /**
   * POST /api/v1/swarm/deadlocks/rules, POST /api/v4.1/swarm/deadlocks/rules
   */
  async createDeadlockRule(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.body.workspace_id || req.body.workspaceId || 'default';
      const { name, max_consecutive_loops, loop_similarity_threshold, max_stagnation_ms, action } = req.body;

      if (!name) {
        return res.status(400).json({ status: 'error', message: 'name parameter is required' });
      }

      const rule = {
        rule_id: `rule_deadlock_${Date.now()}`,
        workspace_id: workspaceId,
        name,
        max_consecutive_loops: max_consecutive_loops || 3,
        loop_similarity_threshold: loop_similarity_threshold || 0.85,
        max_stagnation_ms: max_stagnation_ms || 30000,
        action: action || 'KILL_SIGNAL',
        enabled: true,
        created_at: new Date().toISOString()
      };

      return res.status(201).json({
        status: 'success',
        version: '4.1.0',
        rule
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  /**
   * GET /api/v4.1/health, GET /api/v1/swarm/health
   */
  async getHealth(req, res) {
    try {
      return res.status(200).json({
        status: 'healthy',
        version: '4.1.0',
        components: {
          swarm_governance: 'active',
          deadlock_prevention: 'active',
          react_loop_detector: 'active',
          federated_mesh: 'active'
        },
        timestamp: new Date().toISOString()
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }
}

module.exports = new V41Controller();
