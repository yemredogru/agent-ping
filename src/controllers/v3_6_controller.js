/**
 * Agent-Ping v3.6.0 REST API Controller
 * Handles Edge Telemetry Mesh Federation, Real-Time Distributed Trace Aggregation,
 * and Multi-Agent Health Consensus endpoints.
 */

const edgeMeshFederationService = require('../services/edge_mesh_federation_service');
const distributedTraceAggregatorService = require('../services/distributed_trace_aggregator_service');
const agentHealthConsensusService = require('../services/agent_health_consensus_service');

class V36Controller {
  // --- Edge Telemetry Mesh Federation Endpoints ---
  async registerEdgeNode(req, res) {
    try {
      const workspaceId = req.body.workspaceId || req.body.workspace_id || req.headers['x-workspace-id'] || 'default';
      const payload = { ...req.body, workspaceId };
      const node = await edgeMeshFederationService.registerEdgeNode(payload);
      return res.status(201).json({
        status: 'success',
        success: true,
        message: 'Edge mesh cluster node registered successfully.',
        node,
        data: node
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  async getEdgeNode(req, res) {
    try {
      const { nodeId } = req.params;
      const node = await edgeMeshFederationService.getEdgeNode(nodeId);
      if (!node) {
        return res.status(404).json({ status: 'error', success: false, error: 'Edge mesh node not found' });
      }
      return res.status(200).json({
        status: 'success',
        success: true,
        node,
        data: node
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  async syncMeshState(req, res) {
    try {
      const workspaceId = req.body.workspaceId || req.body.workspace_id || req.headers['x-workspace-id'] || 'default';
      const payload = { ...req.body, workspaceId };
      const state = await edgeMeshFederationService.syncMeshState(payload);
      return res.status(200).json({
        status: 'success',
        success: true,
        message: 'Cross-cluster edge mesh state synchronized successfully.',
        state,
        data: state
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  async getTopology(req, res) {
    try {
      const workspaceId = req.query.workspaceId || req.query.workspace_id || req.headers['x-workspace-id'] || null;
      const topology = await edgeMeshFederationService.getTopology(workspaceId);
      return res.status(200).json({
        status: 'success',
        success: true,
        topology,
        data: topology
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  // --- Real-Time Distributed Trace Aggregation Endpoints ---
  async ingestSpan(req, res) {
    try {
      const workspaceId = req.body.workspaceId || req.body.workspace_id || req.headers['x-workspace-id'] || 'default';
      const payload = { ...req.body, workspaceId };
      const span = await distributedTraceAggregatorService.ingestSpan(payload);
      return res.status(201).json({
        status: 'success',
        success: true,
        message: 'Distributed trace span ingested successfully.',
        span,
        data: span
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  async getTraceTree(req, res) {
    try {
      const { traceId } = req.params;
      const tree = await distributedTraceAggregatorService.getTraceTree(traceId);
      if (!tree) {
        return res.status(404).json({ status: 'error', success: false, error: 'Distributed trace tree not found' });
      }
      return res.status(200).json({
        status: 'success',
        success: true,
        tree,
        data: tree
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  async detectTraceAnomalies(req, res) {
    try {
      const { traceId } = req.params;
      const anomalies = await distributedTraceAggregatorService.detectAnomalies(traceId);
      return res.status(200).json({
        status: 'success',
        success: true,
        anomalies,
        data: anomalies
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  // --- Multi-Agent Health Consensus Endpoints ---
  async submitHealthVote(req, res) {
    try {
      const workspaceId = req.body.workspaceId || req.body.workspace_id || req.headers['x-workspace-id'] || 'default';
      const payload = { ...req.body, workspaceId };
      const vote = await agentHealthConsensusService.submitVote(payload);
      return res.status(201).json({
        status: 'success',
        success: true,
        message: 'Health consensus vote submitted successfully.',
        vote,
        data: vote
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  async getQuorumStatus(req, res) {
    try {
      const { agentId } = req.params;
      const quorumStatus = await agentHealthConsensusService.getQuorumStatus(agentId);
      return res.status(200).json({
        status: 'success',
        success: true,
        quorumStatus,
        data: quorumStatus
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }

  async getConsensusSummary(req, res) {
    try {
      const workspaceId = req.query.workspaceId || req.query.workspace_id || req.headers['x-workspace-id'] || null;
      const summary = await agentHealthConsensusService.getConsensusSummary(workspaceId);
      return res.status(200).json({
        status: 'success',
        success: true,
        summary,
        data: summary
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', success: false, error: err.message });
    }
  }
}

module.exports = new V36Controller();
