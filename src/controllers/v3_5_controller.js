/**
 * Agent-Ping v3.5.0 REST API Controller
 * Handles Zero-Trust Agent Mesh Security, Mutual TLS (mTLS) Attestation, and Policy-Enforced Access Control Fabric endpoints.
 */

const zeroTrustMeshService = require('../services/zero_trust_mesh_service');
const meshAccessControlService = require('../services/mesh_access_control_service');

class V35Controller {
  // --- Zero-Trust Mesh & mTLS Attestation Endpoints ---
  async registerIdentity(req, res) {
    try {
      const workspaceId = req.body.workspaceId || req.body.workspace_id || req.headers['x-workspace-id'] || 'default';
      const payload = { ...req.body, workspaceId };
      const identity = await zeroTrustMeshService.registerIdentity(payload);
      return res.status(201).json({
        status: 'success',
        success: true,
        message: 'Agent zero-trust cryptographic identity registered successfully.',
        identity,
        data: identity
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  async getIdentity(req, res) {
    try {
      const { agentId } = req.params;
      const identity = await zeroTrustMeshService.getIdentity(agentId);
      if (!identity) {
        return res.status(404).json({ status: 'error', success: false, error: 'Agent identity not found' });
      }
      return res.status(200).json({
        status: 'success',
        success: true,
        identity,
        data: identity
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  async issueAttestation(req, res) {
    try {
      const workspaceId = req.body.workspaceId || req.body.workspace_id || req.headers['x-workspace-id'] || 'default';
      const payload = { ...req.body, workspaceId };
      const attestation = await zeroTrustMeshService.issueAttestationToken(payload);
      return res.status(201).json({
        status: 'success',
        success: true,
        message: 'mTLS zero-trust attestation token issued successfully.',
        attestation,
        data: attestation
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  async verifyAttestation(req, res) {
    try {
      const token = req.body.token || req.headers['authorization'] || req.query.token;
      const result = await zeroTrustMeshService.verifyAttestationToken(token);
      if (!result.valid) {
        return res.status(401).json({
          status: 'error',
          success: false,
          error: result.error
        });
      }
      return res.status(200).json({
        status: 'success',
        success: true,
        valid: true,
        attestation: result.attestation,
        data: {
          valid: true,
          attestation: result.attestation
        }
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  async createSession(req, res) {
    try {
      const workspaceId = req.body.workspaceId || req.body.workspace_id || req.headers['x-workspace-id'] || 'default';
      const payload = { ...req.body, workspaceId };
      const session = await zeroTrustMeshService.createSession(payload);
      return res.status(201).json({
        status: 'success',
        success: true,
        message: 'Zero-trust mTLS session established successfully.',
        session,
        data: session
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  async getZeroTrustStats(req, res) {
    try {
      const workspaceId = req.query.workspaceId || req.query.workspace_id || req.headers['x-workspace-id'] || null;
      const stats = await zeroTrustMeshService.getStats(workspaceId);
      return res.status(200).json({
        status: 'success',
        success: true,
        stats,
        data: stats
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  // --- Policy-Enforced Access Control Fabric Endpoints ---
  async createPolicyRule(req, res) {
    try {
      const workspaceId = req.body.workspaceId || req.body.workspace_id || req.headers['x-workspace-id'] || 'default';
      const payload = { ...req.body, workspaceId };
      const policy = await meshAccessControlService.createPolicyRule(payload);
      return res.status(201).json({
        status: 'success',
        success: true,
        message: 'Mesh access control policy rule created successfully.',
        policy,
        data: policy
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  async getPolicyRules(req, res) {
    try {
      const workspaceId = req.query.workspaceId || req.query.workspace_id || req.headers['x-workspace-id'] || null;
      const policies = await meshAccessControlService.getPolicyRules(workspaceId);
      return res.status(200).json({
        status: 'success',
        success: true,
        policies,
        data: policies
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  async deletePolicyRule(req, res) {
    try {
      const { policyId } = req.params;
      const deleted = await meshAccessControlService.deletePolicyRule(policyId);
      if (!deleted) {
        return res.status(404).json({ status: 'error', success: false, error: 'Policy rule not found' });
      }
      return res.status(200).json({
        status: 'success',
        success: true,
        message: 'Policy rule deleted successfully.',
        data: { deleted: true }
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  async evaluateAccessPolicy(req, res) {
    try {
      const workspaceId = req.body.workspaceId || req.body.workspace_id || req.headers['x-workspace-id'] || 'default';
      const payload = { ...req.body, workspaceId };
      const evaluation = await meshAccessControlService.evaluateAccessPolicy(payload);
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

  async getViolationLogs(req, res) {
    try {
      const workspaceId = req.query.workspaceId || req.query.workspace_id || req.headers['x-workspace-id'] || null;
      const violations = await meshAccessControlService.getViolationLogs(workspaceId);
      return res.status(200).json({
        status: 'success',
        success: true,
        violations,
        data: violations
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  async getAccessControlStats(req, res) {
    try {
      const workspaceId = req.query.workspaceId || req.query.workspace_id || req.headers['x-workspace-id'] || null;
      const stats = await meshAccessControlService.getStats(workspaceId);
      return res.status(200).json({
        status: 'success',
        success: true,
        stats,
        data: stats
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }
}

module.exports = new V35Controller();
