/**
 * Agent-Ping v3.1.0 - Controller for Autonomous Multi-Agent Consensus,
 * Dynamic Provider Routing & Zero-Downtime Hot-Swapping Engine.
 */

const consensusSyncService = require('../services/consensus_sync_service');
const dynamicRoutingService = require('../services/dynamic_routing_service');
const agentHotswapService = require('../services/agent_hotswap_service');

// --- Consensus Sync Endpoints ---

async function submitConsensusSnapshot(req, res) {
  try {
    const workspaceId = req.headers['x-workspace-id'] || req.body.workspace_id || 'default';
    const snapshot = consensusSyncService.submitSnapshot({ ...req.body, workspace_id: workspaceId });
    return res.status(201).json({
      status: 'success',
      message: 'Telemetry consensus snapshot submitted',
      data: snapshot
    });
  } catch (err) {
    return res.status(400).json({ status: 'error', message: err.message });
  }
}

async function reconcileConsensusState(req, res) {
  try {
    const workspaceId = req.headers['x-workspace-id'] || req.body.workspace_id || 'default';
    const result = consensusSyncService.reconcileState({ ...req.body, workspace_id: workspaceId });
    return res.status(200).json({
      status: 'success',
      message: 'Global state reconciliation completed',
      data: result
    });
  } catch (err) {
    return res.status(400).json({ status: 'error', message: err.message });
  }
}

async function getConsensusState(req, res) {
  try {
    const workspaceId = req.headers['x-workspace-id'] || req.query.workspace_id || 'default';
    const state = consensusSyncService.getConsensusState(workspaceId);
    return res.status(200).json({
      status: 'success',
      data: state
    });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
}

// --- Dynamic Provider Routing Endpoints ---

async function predictTaskCost(req, res) {
  try {
    const result = dynamicRoutingService.predictTaskCost(req.body);
    return res.status(200).json({
      status: 'success',
      data: result
    });
  } catch (err) {
    return res.status(400).json({ status: 'error', message: err.message });
  }
}

async function optimizeRouting(req, res) {
  try {
    const workspaceId = req.headers['x-workspace-id'] || req.body.workspace_id || 'default';
    const result = dynamicRoutingService.optimizeRouting({ ...req.body, workspace_id: workspaceId });
    return res.status(200).json({
      status: 'success',
      message: 'Dynamic provider routing matrix optimized',
      data: result
    });
  } catch (err) {
    return res.status(400).json({ status: 'error', message: err.message });
  }
}

async function getRoutingMatrix(req, res) {
  try {
    const workspaceId = req.headers['x-workspace-id'] || req.query.workspace_id || 'default';
    const matrix = dynamicRoutingService.getRoutingMatrix(workspaceId);
    return res.status(200).json({
      status: 'success',
      data: matrix
    });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
}

// --- Zero-Downtime Hot-Swapping Endpoints ---

async function triggerHotSwap(req, res) {
  try {
    const workspaceId = req.headers['x-workspace-id'] || req.body.workspace_id || 'default';
    const result = agentHotswapService.triggerHotSwap({ ...req.body, workspace_id: workspaceId });
    return res.status(200).json({
      status: 'success',
      message: 'Agent zero-downtime hot-swap executed successfully',
      data: result
    });
  } catch (err) {
    return res.status(400).json({ status: 'error', message: err.message });
  }
}

async function getOrchestrationHealth(req, res) {
  try {
    const workspaceId = req.headers['x-workspace-id'] || req.query.workspace_id || 'default';
    const health = agentHotswapService.getOrchestrationHealth(workspaceId);
    return res.status(200).json({
      status: 'success',
      data: health
    });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
}

module.exports = {
  submitConsensusSnapshot,
  reconcileConsensusState,
  getConsensusState,
  predictTaskCost,
  optimizeRouting,
  getRoutingMatrix,
  triggerHotSwap,
  getOrchestrationHealth
};
