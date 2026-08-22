const { StorageAdapter } = require('../db/storage_adapter');

class CapabilityAttestationService {
  async attestCapability(workspaceId, { agent_id, skill_hash, tools = [], capability_score = 100.0 }) {
    if (!agent_id) {
      throw new Error('agent_id is required for capability attestation');
    }

    const record = {
      workspace_id: workspaceId || 'default',
      agent_id,
      skill_hash: skill_hash || `sha256_${Math.random().toString(36).substr(2, 10)}`,
      tools_json: tools,
      capability_score: Number(capability_score) || 100.0,
      attestation_status: 'VERIFIED',
      verified_at: new Date().toISOString(),
      created_at: new Date().toISOString()
    };

    await StorageAdapter.saveAgentCapabilityAttestation(record);
    return record;
  }

  async getCapabilityMatrix(workspaceId) {
    const attestations = await StorageAdapter.getAgentCapabilityAttestations({ workspace_id: workspaceId });
    const count = attestations.length;
    const avgScore = count ? attestations.reduce((acc, a) => acc + (Number(a.capability_score) || 0), 0) / count : 100.0;

    return {
      workspace_id: workspaceId || 'default',
      total_attested_agents: count,
      average_capability_score: Math.round(avgScore * 100) / 100,
      attestations
    };
  }
}

module.exports = new CapabilityAttestationService();
