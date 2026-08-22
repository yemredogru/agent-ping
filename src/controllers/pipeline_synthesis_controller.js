/**
 * Agent-Ping v3.7.0 Pipeline Synthesis & Swarm Intelligence Controller
 */

const pipelineSynthesisService = require('../services/pipeline_synthesis_service');
const meshOptimizerService = require('../services/mesh_optimizer_service');
const capabilityAttestationService = require('../services/capability_attestation_service');

class PipelineSynthesisController {
  /**
   * POST /api/v3.7/pipeline/synthesize
   */
  async synthesizePipeline(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.body.workspace_id || req.body.workspaceId || 'default';
      const result = await pipelineSynthesisService.synthesizePipeline({ ...req.body, workspaceId });
      return res.status(201).json({
        status: 'success',
        success: true,
        message: 'Agent execution pipeline synthesized successfully.',
        pipeline: result,
        data: result
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  /**
   * GET /api/v3.7/pipeline/:pipelineId
   */
  async getPipeline(req, res) {
    try {
      const { pipelineId } = req.params;
      const pipeline = await pipelineSynthesisService.getPipeline(pipelineId);
      if (!pipeline) {
        return res.status(404).json({ status: 'error', success: false, error: `Pipeline ID ${pipelineId} not found.` });
      }
      return res.status(200).json({ status: 'success', success: true, pipeline, data: pipeline });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  /**
   * GET /api/v3.7/pipeline/stats
   */
  async getPipelineStats(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.query.workspace_id || req.query.workspaceId || null;
      const stats = await pipelineSynthesisService.getPipelineStats(workspaceId);
      return res.status(200).json({ status: 'success', success: true, stats, data: stats });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  /**
   * POST /api/v3.7/mesh/optimize
   */
  async optimizeMesh(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.body.workspace_id || req.body.workspaceId || 'default';
      const result = await meshOptimizerService.optimizeMesh({ ...req.body, workspaceId });
      return res.status(200).json({
        status: 'success',
        success: true,
        message: 'Telemetry mesh tuning parameters optimized.',
        result,
        data: result
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  /**
   * GET /api/v3.7/mesh/optimization-log
   */
  async getOptimizationLog(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.query.workspace_id || req.query.workspaceId || null;
      const log = await meshOptimizerService.getOptimizationLog(workspaceId);
      return res.status(200).json({ status: 'success', success: true, log, data: log });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  /**
   * POST /api/v3.7/swarm/capabilities/attest
   */
  async attestCapability(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.body.workspace_id || req.body.workspaceId || 'default';
      const attestation = await capabilityAttestationService.attestCapability({ ...req.body, workspaceId });
      return res.status(201).json({
        status: 'success',
        success: true,
        message: 'Agent capability and performance score attestation recorded.',
        attestation,
        data: attestation
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  /**
   * GET /api/v3.7/swarm/capabilities/matrix
   */
  async getCapabilityMatrix(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.query.workspace_id || req.query.workspaceId || null;
      const matrix = await capabilityAttestationService.getCapabilityMatrix(workspaceId);
      return res.status(200).json({ status: 'success', success: true, matrix, data: matrix });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }
}

module.exports = new PipelineSynthesisController();
