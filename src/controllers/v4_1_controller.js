/**
 * Agent-Ping v4.1.0 Controller: Swarm Governance, Loop Deadlock Prevention & Token Rate-Limiting
 */

const swarmGovernanceService = require('../services/swarm_governance_service');

class V41Controller {
  /**
   * POST /api/v4.1/swarm/governance/evaluate, POST /api/v1/swarm/governance/evaluate
   */
  async evaluateGovernance(req, res) {
    try {
      const { agentId, parentAgentId, traceId, payloadHash, tokensUsed, costUsd } = req.body;
      if (!agentId) {
        return res.status(400).json({ status: 'error', message: 'agentId parameter is required' });
      }

      const evalResult = swarmGovernanceService.evaluateCall(
        agentId,
        parentAgentId || null,
        traceId || null,
        payloadHash || null,
        tokensUsed || 0,
        costUsd || 0.0
      );

      return res.status(200).json({
        status: 'success',
        version: '4.1.0',
        evaluation: evalResult
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  /**
   * GET /api/v4.1/swarm/governance/rules, GET /api/v1/swarm/governance/rules
   */
  async getRules(req, res) {
    try {
      const rules = swarmGovernanceService.getRules();
      return res.status(200).json({
        status: 'success',
        version: '4.1.0',
        count: rules.length,
        rules
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  /**
   * POST /api/v4.1/swarm/governance/rules, POST /api/v1/swarm/governance/rules
   */
  async setRules(req, res) {
    try {
      const { rules } = req.body;
      if (!Array.isArray(rules)) {
        return res.status(400).json({ status: 'error', message: 'rules parameter must be an array' });
      }
      const updatedRules = swarmGovernanceService.setRules(rules);
      return res.status(200).json({
        status: 'success',
        version: '4.1.0',
        rules: updatedRules
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  /**
   * GET /api/v4.1/swarm/deadlocks, GET /api/v1/swarm/governance/deadlocks
   */
  async getDeadlocks(req, res) {
    try {
      const deadlocks = swarmGovernanceService.getDeadlocks();
      return res.status(200).json({
        status: 'success',
        version: '4.1.0',
        count: deadlocks.length,
        deadlocks
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  /**
   * POST /api/v4.1/swarm/deadlocks/:deadlockId/resolve
   */
  async resolveDeadlock(req, res) {
    try {
      const { deadlockId } = req.params;
      const result = swarmGovernanceService.resolveDeadlock(deadlockId);
      if (!result.resolved) {
        return res.status(444).json({ status: 'error', message: result.message });
      }
      return res.status(200).json({
        status: 'success',
        version: '4.1.0',
        result
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  /**
   * GET /api/v4.1/swarm/rate-limits, GET /api/v1/swarm/governance/rate-limits
   */
  async getRateLimits(req, res) {
    try {
      const agentId = req.query.agentId || null;
      const rateLimits = swarmGovernanceService.getRateLimits(agentId);
      return res.status(200).json({
        status: 'success',
        version: '4.1.0',
        rateLimits
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  /**
   * GET /api/v4.1/health, GET /api/v1/swarm/governance/health
   */
  async getHealth(req, res) {
    try {
      const stats = swarmGovernanceService.getStats();
      return res.status(200).json({
        status: 'healthy',
        version: '4.1.0',
        components: {
          swarm_governance: 'active',
          loop_deadlock_prevention: 'active',
          token_rate_limiting: 'active'
        },
        stats,
        timestamp: new Date().toISOString()
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }
}

module.exports = new V41Controller();
