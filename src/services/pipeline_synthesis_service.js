const { StorageAdapter } = require('../db/storage_adapter');

class PipelineSynthesisService {
  async synthesizePipeline(workspaceId, { agent_roles = [], steps = [], target_sla_ms = 50 }) {
    const pipelineId = `pipe_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const stepCount = steps.length || 1;
    const dagStructure = {
      nodes: (agent_roles.length ? agent_roles : ['coordinator', 'executor']).map((role, idx) => ({
        id: `node_${idx + 1}`,
        role,
        capabilities: ['attested']
      })),
      edges: steps.map((s, idx) => ({
        from: s.from || `node_${idx + 1}`,
        to: s.to || `node_${idx + 2}`,
        dependency: s.dependency || 'sequential'
      }))
    };

    const record = {
      workspace_id: workspaceId || 'default',
      pipeline_id: pipelineId,
      dag_structure: dagStructure,
      step_count: stepCount,
      target_sla_ms: Number(target_sla_ms) || 50,
      status: 'SYNTHESIZED',
      created_at: new Date().toISOString()
    };

    await StorageAdapter.saveSwarmPipelineSynthesis(record);
    return record;
  }

  async getPipeline(workspaceId, pipelineId) {
    const records = await StorageAdapter.getSwarmPipelineSyntheses({
      workspace_id: workspaceId,
      pipeline_id: pipelineId
    });
    return records[0] || null;
  }

  async getPipelineStats(workspaceId) {
    const records = await StorageAdapter.getSwarmPipelineSyntheses({ workspace_id: workspaceId });
    const count = records.length;
    const avgSteps = count ? records.reduce((acc, r) => acc + (r.step_count || 1), 0) / count : 0;
    const avgSla = count ? records.reduce((acc, r) => acc + (r.target_sla_ms || 50), 0) / count : 50;

    return {
      workspace_id: workspaceId || 'default',
      total_synthesized_pipelines: count,
      average_step_count: Math.round(avgSteps * 100) / 100,
      average_target_sla_ms: Math.round(avgSla * 100) / 100,
      status: 'OPTIMAL'
    };
  }
}

module.exports = new PipelineSynthesisService();
