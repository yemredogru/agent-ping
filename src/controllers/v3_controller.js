/**
 * Agent-Ping v3.0.0 - Controller for Autonomous Multi-Cluster Fabric,
 * Quantum Cryptographic Mesh, and Adaptive Load Orchestrator.
 */

const fabricService = require('../services/fabric_service');
const quantumMeshService = require('../services/quantum_mesh_service');
const loadOrchestratorService = require('../services/load_orchestrator_service');

// --- Fabric Cluster Endpoints ---

async function registerClusterNode(req, res) {
  try {
    const node = fabricService.registerClusterNode(req.body);
    return res.status(201).json({
      status: 'success',
      message: 'Fabric cluster node registered successfully',
      data: node
    });
  } catch (err) {
    return res.status(400).json({ status: 'error', message: err.message });
  }
}

async function listClusterNodes(req, res) {
  try {
    const region = req.query.region || null;
    const nodes = fabricService.listClusterNodes(region);
    return res.status(200).json({
      status: 'success',
      count: nodes.length,
      data: nodes
    });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
}

async function processClusterHeartbeat(req, res) {
  try {
    const clusterId = req.body.cluster_id || req.headers['x-cluster-id'];
    if (!clusterId) {
      return res.status(400).json({ status: 'error', message: 'cluster_id is required' });
    }
    const node = fabricService.processHeartbeat(clusterId, req.body);
    return res.status(200).json({
      status: 'success',
      message: 'Fabric heartbeat processed',
      data: node
    });
  } catch (err) {
    return res.status(400).json({ status: 'error', message: err.message });
  }
}

async function getFabricTopology(req, res) {
  try {
    const topology = fabricService.getFabricTopology();
    return res.status(200).json({
      status: 'success',
      data: topology
    });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
}

// --- Quantum Mesh Cryptographic Endpoints ---

async function signQuantumPayload(req, res) {
  try {
    const workspaceId = req.headers['x-workspace-id'] || req.body.workspace_id || 'default';
    const payload = req.body.payload || req.body;
    const result = quantumMeshService.signPayload(payload, workspaceId);
    return res.status(200).json({
      status: 'success',
      message: 'Payload signed with post-quantum hybrid algorithm',
      data: result
    });
  } catch (err) {
    return res.status(400).json({ status: 'error', message: err.message });
  }
}

async function verifyQuantumPayload(req, res) {
  try {
    const workspaceId = req.headers['x-workspace-id'] || req.body.workspace_id || 'default';
    const { payload, signature, timestamp } = req.body;
    const result = quantumMeshService.verifyPayload(payload, signature, timestamp, workspaceId);
    return res.status(200).json({
      status: 'success',
      data: result
    });
  } catch (err) {
    return res.status(400).json({ status: 'error', message: err.message });
  }
}

async function rotateQuantumKey(req, res) {
  try {
    const result = quantumMeshService.rotateKey();
    return res.status(200).json({
      status: 'success',
      message: 'Post-quantum secret key rotated',
      data: result
    });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
}

// --- Adaptive Load Orchestrator Endpoints ---

async function evaluateLoad(req, res) {
  try {
    const workspaceId = req.headers['x-workspace-id'] || req.body.workspace_id || 'default';
    const result = loadOrchestratorService.evaluateWorkload({ ...req.body, workspace_id: workspaceId });
    const statusCode = result.admit ? 200 : 429;
    return res.status(statusCode).json({
      status: result.admit ? 'success' : 'shed',
      data: result
    });
  } catch (err) {
    return res.status(400).json({ status: 'error', message: err.message });
  }
}

async function getLoadStats(req, res) {
  try {
    const stats = loadOrchestratorService.getStats();
    return res.status(200).json({
      status: 'success',
      data: stats
    });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
}

async function configureLoadPolicies(req, res) {
  try {
    const policies = loadOrchestratorService.configurePolicies(req.body);
    return res.status(200).json({
      status: 'success',
      message: 'Load orchestrator policies updated',
      data: policies
    });
  } catch (err) {
    return res.status(400).json({ status: 'error', message: err.message });
  }
}

module.exports = {
  registerClusterNode,
  listClusterNodes,
  processClusterHeartbeat,
  getFabricTopology,
  signQuantumPayload,
  verifyQuantumPayload,
  rotateQuantumKey,
  evaluateLoad,
  getLoadStats,
  configureLoadPolicies
};
