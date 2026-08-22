/**
 * Agent-Ping v3.5.0 Policy-Enforced Agent Access Control Fabric Service
 * 
 * Manages fine-grained agent Access Control List (ACL) policies, evaluates inter-agent and
 * resource access requests, logs security access violations, and enforces mesh access policies.
 */

const { StorageAdapter } = require('../db/storage_adapter');

class MeshAccessControlService {
  constructor(storageAdapter = StorageAdapter) {
    this.storageAdapter = storageAdapter;
    this.policies = new Map();  // policyId -> policy object
    this.violations = [];       // array of security violation logs
    this.stats = { totalEvaluations: 0, totalAllowed: 0, totalDenied: 0 };
  }

  setStorageAdapter(adapter) {
    this.storageAdapter = adapter;
  }

  /**
   * Create or update a fine-grained access control policy rule.
   */
  async createPolicyRule(payload = {}) {
    const policyId = payload.policyId || payload.policy_id || `pol_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const workspaceId = payload.workspaceId || payload.workspace_id || 'default';
    const requesterAgentId = payload.requesterAgentId || payload.requester_agent_id || '*';
    const targetAgentId = payload.targetAgentId || payload.target_agent_id || '*';
    const resource = payload.resource || '*';
    const action = payload.action || '*';
    const effect = (payload.effect || 'allow').toLowerCase(); // 'allow' or 'deny'
    const priority = payload.priority !== undefined ? payload.priority : 10;

    const policy = {
      policyId,
      workspaceId,
      requesterAgentId,
      targetAgentId,
      resource,
      action,
      effect,
      priority,
      description: payload.description || 'Access control policy rule',
      createdAt: new Date().toISOString()
    };

    this.policies.set(policyId, policy);

    if (this.storageAdapter && typeof this.storageAdapter.saveMeshAccessPolicy === 'function') {
      try {
        await this.storageAdapter.saveMeshAccessPolicy(policy);
      } catch (e) {
        // Fallback
      }
    }

    return policy;
  }

  /**
   * Retrieve active policies for a workspace.
   */
  async getPolicyRules(workspaceId = null) {
    let list = Array.from(this.policies.values());
    if (this.storageAdapter && typeof this.storageAdapter.getMeshAccessPolicies === 'function') {
      try {
        const persisted = await this.storageAdapter.getMeshAccessPolicies(workspaceId);
        if (persisted && persisted.length > 0) return persisted;
      } catch (e) {
        // Fallback
      }
    }
    if (workspaceId) {
      list = list.filter(p => p.workspaceId === workspaceId);
    }
    return list.sort((a, b) => b.priority - a.priority);
  }

  /**
   * Delete an existing policy rule.
   */
  async deletePolicyRule(policyId) {
    const existed = this.policies.has(policyId);
    this.policies.delete(policyId);

    if (this.storageAdapter && typeof this.storageAdapter.deleteMeshAccessPolicy === 'function') {
      try {
        await this.storageAdapter.deleteMeshAccessPolicy(policyId);
      } catch (e) {
        // Fallback
      }
    }

    return existed;
  }

  /**
   * Evaluate whether an agent request is permitted by active access control policies.
   */
  async evaluateAccessPolicy(payload = {}) {
    const workspaceId = payload.workspaceId || payload.workspace_id || 'default';
    const requesterAgentId = payload.requesterAgentId || payload.requester_agent_id || 'unknown';
    const targetAgentId = payload.targetAgentId || payload.target_agent_id || '*';
    const resource = payload.resource || '*';
    const action = payload.action || 'read';

    this.stats.totalEvaluations++;

    const activePolicies = await this.getPolicyRules(workspaceId);

    // Default policy: if no explicit deny, evaluate rules matching requester, target, resource, action
    let decision = 'allow'; // Default permissive unless explicit deny matching rule exists
    let matchedPolicy = null;

    for (const policy of activePolicies) {
      const matchRequester = policy.requesterAgentId === '*' || policy.requesterAgentId === requesterAgentId;
      const matchTarget = policy.targetAgentId === '*' || policy.targetAgentId === targetAgentId;
      const matchResource = policy.resource === '*' || policy.resource === resource || resource.startsWith(policy.resource.replace('*', ''));
      const matchAction = policy.action === '*' || policy.action === action;

      if (matchRequester && matchTarget && matchResource && matchAction) {
        matchedPolicy = policy;
        if (policy.effect === 'deny') {
          decision = 'deny';
          break;
        } else if (policy.effect === 'allow') {
          decision = 'allow';
        }
      }
    }

    const evaluation = {
      workspaceId,
      requesterAgentId,
      targetAgentId,
      resource,
      action,
      decision, // 'allow' or 'deny'
      matchedPolicyId: matchedPolicy ? matchedPolicy.policyId : null,
      evaluatedAt: new Date().toISOString()
    };

    if (decision === 'allow') {
      this.stats.totalAllowed++;
    } else {
      this.stats.totalDenied++;
      const violation = {
        violationId: `viol_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        workspaceId,
        requesterAgentId,
        targetAgentId,
        resource,
        action,
        reason: matchedPolicy ? `Explicit DENY by policy ${matchedPolicy.policyId}` : 'Policy check failed',
        timestamp: new Date().toISOString()
      };

      this.violations.push(violation);

      if (this.storageAdapter && typeof this.storageAdapter.saveMeshAccessViolation === 'function') {
        try {
          await this.storageAdapter.saveMeshAccessViolation(violation);
        } catch (e) {
          // Fallback
        }
      }
    }

    return evaluation;
  }

  /**
   * Get logged security violations.
   */
  async getViolationLogs(workspaceId = null) {
    if (this.storageAdapter && typeof this.storageAdapter.getMeshAccessViolations === 'function') {
      try {
        const persisted = await this.storageAdapter.getMeshAccessViolations(workspaceId);
        if (persisted && persisted.length > 0) return persisted;
      } catch (e) {
        // Fallback
      }
    }

    let list = this.violations;
    if (workspaceId) {
      list = list.filter(v => v.workspaceId === workspaceId);
    }
    return list;
  }

  /**
   * Get access control stats.
   */
  async getStats(workspaceId = null) {
    const policies = await this.getPolicyRules(workspaceId);
    const violations = await this.getViolationLogs(workspaceId);

    return {
      workspaceId: workspaceId || 'all',
      totalPolicies: policies.length,
      totalEvaluations: this.stats.totalEvaluations,
      totalAllowed: this.stats.totalAllowed,
      totalDenied: this.stats.totalDenied,
      totalViolationsLogged: violations.length,
      fabricStatus: 'active',
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = new MeshAccessControlService();
