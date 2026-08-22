/**
 * Agent-Ping v4.2.0 Autonomous Federated Multi-Cloud Telemetry Mesh & Security Attestation Controller
 */

const { defaultFederatedMeshService } = require('../services/federated_mesh_service');
const { defaultSecurityAttestationService } = require('../services/security_attestation_service');

class V42Controller {
  constructor(meshService = defaultFederatedMeshService, attestationService = defaultSecurityAttestationService) {
    this.meshService = meshService;
    this.attestationService = attestationService;
  }

  /**
   * Register a multi-cloud federated mesh node.
   */
  async registerNode(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.body.workspaceId || 'default';
      const node = await this.meshService.registerNode({ ...req.body, workspaceId });
      return res.status(201).json({
        status: 'success',
        message: 'Federated mesh node registered successfully',
        data: node
      });
    } catch (error) {
      return res.status(500).json({
        status: 'error',
        code: 'FEDERATED_NODE_REGISTER_FAILED',
        message: error.message
      });
    }
  }

  /**
   * List registered federated nodes.
   */
  async listNodes(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.query.workspaceId || null;
      const nodes = await this.meshService.listNodes(workspaceId);
      return res.status(200).json({
        status: 'success',
        count: nodes.length,
        data: nodes
      });
    } catch (error) {
      return res.status(500).json({
        status: 'error',
        code: 'LIST_FEDERATED_NODES_FAILED',
        message: error.message
      });
    }
  }

  /**
   * Sync cross-region telemetry event.
   */
  async syncCrossRegionEvent(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.body.workspaceId || 'default';
      const event = await this.meshService.syncCrossRegionEvent({ ...req.body, workspaceId });
      return res.status(201).json({
        status: 'success',
        message: 'Cross-region telemetry event synchronized',
        data: event
      });
    } catch (error) {
      return res.status(500).json({
        status: 'error',
        code: 'CROSS_REGION_SYNC_FAILED',
        message: error.message
      });
    }
  }

  /**
   * Get vector clock state.
   */
  async getVectorClock(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.query.workspaceId || 'default';
      const state = await this.meshService.getVectorClockState(workspaceId);
      return res.status(200).json({
        status: 'success',
        workspaceId,
        data: state
      });
    } catch (error) {
      return res.status(500).json({
        status: 'error',
        code: 'GET_VECTOR_CLOCK_FAILED',
        message: error.message
      });
    }
  }

  /**
   * Verify token attestation.
   */
  async verifyAttestation(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.body.workspaceId || 'default';
      const attestation = await this.attestationService.verifyTokenAttestation({ ...req.body, workspaceId });
      return res.status(200).json({
        status: attestation.isValid && !attestation.rogueFlag ? 'success' : 'warning',
        message: attestation.rogueFlag ? 'Rogue or unverified agent token detected' : 'Token attestation verified',
        data: attestation
      });
    } catch (error) {
      return res.status(500).json({
        status: 'error',
        code: 'ATTESTATION_VERIFY_FAILED',
        message: error.message
      });
    }
  }

  /**
   * Get attestation logs.
   */
  async getAttestationLogs(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.query.workspaceId || null;
      const logs = await this.attestationService.getAttestationLogs(workspaceId);
      return res.status(200).json({
        status: 'success',
        count: logs.length,
        data: logs
      });
    } catch (error) {
      return res.status(500).json({
        status: 'error',
        code: 'GET_ATTESTATION_LOGS_FAILED',
        message: error.message
      });
    }
  }

  /**
   * Combined health and summary endpoint for v4.2.0.
   */
  async getHealth(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.query.workspaceId || null;
      const meshSummary = await this.meshService.getHealthSummary(workspaceId);
      const securitySummary = await this.attestationService.getSecuritySummary(workspaceId);

      return res.status(200).json({
        status: 'success',
        version: '4.2.0',
        engine: 'Autonomous Federated Multi-Cloud Telemetry Mesh & Real-Time Security Attestation Engine',
        mesh: meshSummary,
        security: securitySummary,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      return res.status(500).json({
        status: 'error',
        code: 'V42_HEALTH_CHECK_FAILED',
        message: error.message
      });
    }
  }
}

module.exports = new V42Controller();
