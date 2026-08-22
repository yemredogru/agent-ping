/**
 * Agent-Ping v3.8.0 Neural Compression, Trace Graph Synthesis & Swarm Mesh Policy Controller
 */

const neuralCompressionService = require('../services/neural_compression_service');
const traceGraphSynthesisService = require('../services/trace_graph_synthesis_service');
const swarmMeshPolicyService = require('../services/swarm_mesh_policy_service');

class V38Controller {
  /**
   * POST /api/v3.8/telemetry/neural-compress
   */
  async compressTelemetry(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.body.workspace_id || req.body.workspaceId || 'default';
      const result = await neuralCompressionService.compressTelemetryPayload({ ...req.body, workspaceId });
      return res.status(201).json({
        status: 'success',
        success: true,
        message: 'Telemetry payload compressed using neural delta quantization.',
        data: result,
        result
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  /**
   * POST /api/v3.8/telemetry/neural-decompress
   */
  async decompressTelemetry(req, res) {
    try {
      const { compressionId } = req.body;
      const result = await neuralCompressionService.decompressTelemetryPayload({ compressionId });
      return res.status(200).json({
        status: 'success',
        success: true,
        message: 'Telemetry payload decompressed successfully.',
        data: result,
        result
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  /**
   * GET /api/v3.8/telemetry/neural-stats
   */
  async getNeuralStats(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.query.workspace_id || req.query.workspaceId || null;
      const stats = await neuralCompressionService.getCompressionStats(workspaceId);
      return res.status(200).json({ status: 'success', success: true, stats, data: stats });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  /**
   * POST /api/v3.8/trace/graph-synthesis
   */
  async synthesizeTraceGraph(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.body.workspace_id || req.body.workspaceId || 'default';
      const graph = await traceGraphSynthesisService.synthesizeTraceGraph({ ...req.body, workspaceId });
      return res.status(201).json({
        status: 'success',
        success: true,
        message: 'Trace execution DAG topology synthesized successfully.',
        graph,
        data: graph
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  /**
   * GET /api/v3.8/trace/graph-topology
   */
  async getTraceGraphTopology(req, res) {
    try {
      const traceId = req.query.traceId || req.query.trace_id || 'default-trace';
      const workspaceId = req.headers['x-workspace-id'] || req.query.workspace_id || req.query.workspaceId || 'default';
      const graph = await traceGraphSynthesisService.getTraceGraphTopology(traceId, workspaceId);
      return res.status(200).json({ status: 'success', success: true, graph, data: graph });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  /**
   * POST /api/v3.8/swarm/policy/create
   */
  async createPolicy(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.body.workspace_id || req.body.workspaceId || 'default';
      const policy = await swarmMeshPolicyService.createPolicy({ ...req.body, workspaceId });
      return res.status(201).json({
        status: 'success',
        success: true,
        message: 'Swarm mesh governance policy created.',
        policy,
        data: policy
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  /**
   * POST /api/v3.8/swarm/policy/evaluate
   */
  async evaluatePolicy(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.body.workspace_id || req.body.workspaceId || 'default';
      const evaluation = await swarmMeshPolicyService.evaluatePolicy({ context: req.body.context || req.body, workspaceId });
      return res.status(200).json({
        status: 'success',
        success: true,
        evaluation,
        data: evaluation
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  /**
   * GET /api/v3.8/swarm/policy/rules
   */
  async getPolicies(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.query.workspace_id || req.query.workspaceId || null;
      const policies = await swarmMeshPolicyService.getPolicies(workspaceId);
      return res.status(200).json({ status: 'success', success: true, policies, data: policies });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }
}

module.exports = new V38Controller();
