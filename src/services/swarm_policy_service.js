const { StorageAdapter } = require('../db/storage_adapter');

class SwarmPolicyService {
  async evaluateSwarmPolicy(workspaceId, { policy_name = 'default_swarm_policy', rule_type = 'RATE_LIMIT', target_agent_selector = '*', action = 'ENFORCE' }) {
    const policyId = `spol_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    
    // Evaluate rule type against swarm policy rules
    const validRules = ['RATE_LIMIT', 'QUORUM_ENFORCE', 'TOKEN_CAP_GUARD', 'DEADLOCK_SHIELD'];
    const enforcedRule = validRules.includes(rule_type) ? rule_type : 'RATE_LIMIT';
    const enforcementStatus = 'ENFORCED';

    const record = {
      workspace_id: workspaceId || 'default',
      policy_id: policyId,
      policy_name: policy_name,
      rule_type: enforcedRule,
      target_agent_selector: target_agent_selector || '*',
      action: action || 'ENFORCE',
      enforcement_status: enforcementStatus,
      created_at: new Date().toISOString()
    };

    await StorageAdapter.saveSwarmMeshPolicy(record);
    return record;
  }

  async getSwarmPolicyScorecard(workspaceId) {
    const records = await StorageAdapter.getSwarmMeshPolicies({ workspace_id: workspaceId });
    const count = records.length;
    
    const ruleBreakdown = {
      RATE_LIMIT: 0,
      QUORUM_ENFORCE: 0,
      TOKEN_CAP_GUARD: 0,
      DEADLOCK_SHIELD: 0
    };

    records.forEach(r => {
      if (ruleBreakdown[r.rule_type] !== undefined) {
        ruleBreakdown[r.rule_type]++;
      }
    });

    const compliantCount = records.filter(r => r.enforcement_status === 'ENFORCED' || r.enforcement_status === 'COMPLIANT').length;
    const compliancePct = count ? Math.round((compliantCount / count) * 10000) / 100 : 100.0;

    return {
      workspace_id: workspaceId || 'default',
      total_active_policies: count,
      compliance_percentage: compliancePct,
      rule_type_breakdown: ruleBreakdown,
      status: 'ENFORCED'
    };
  }
}

module.exports = new SwarmPolicyService();
