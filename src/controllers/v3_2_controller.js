/**
 * Agent-Ping v3.2.0 - Controller for Workflow Engine, Event Sourcing & State Reconstitution API
 */

const workflowEngineService = require('../services/workflow_engine_service');
const eventSourcingService = require('../services/event_sourcing_service');
const stateReconstitutionService = require('../services/state_reconstitution_service');

class V32Controller {
  // Workflow Engine Endpoints
  dispatchWorkflow(req, res) {
    try {
      const workspace_id = req.headers['x-workspace-id'] || req.body.workspace_id || 'default';
      const result = workflowEngineService.dispatchWorkflow({ ...req.body, workspace_id });
      res.status(200).json({
        status: 'success',
        data: result
      });
    } catch (err) {
      res.status(400).json({ status: 'error', message: err.message });
    }
  }

  getWorkflow(req, res) {
    try {
      const workflow_id = req.params.workflowId || req.query.workflow_id;
      const result = workflowEngineService.getWorkflow(workflow_id);
      res.status(200).json({
        status: 'success',
        data: result
      });
    } catch (err) {
      res.status(400).json({ status: 'error', message: err.message });
    }
  }

  cancelWorkflow(req, res) {
    try {
      const workflow_id = req.params.workflowId || req.body.workflow_id;
      const reason = req.body.reason || 'USER_CANCELLED';
      const result = workflowEngineService.cancelWorkflow(workflow_id, reason);
      res.status(200).json({
        status: 'success',
        data: result
      });
    } catch (err) {
      res.status(400).json({ status: 'error', message: err.message });
    }
  }

  // Event Sourcing Endpoints
  appendEvent(req, res) {
    try {
      const workspace_id = req.headers['x-workspace-id'] || req.body.workspace_id || 'default';
      const result = eventSourcingService.appendEvent({ ...req.body, workspace_id });
      res.status(200).json({
        status: 'success',
        data: result
      });
    } catch (err) {
      res.status(400).json({ status: 'error', message: err.message });
    }
  }

  getStream(req, res) {
    try {
      const workspace_id = req.headers['x-workspace-id'] || req.query.workspace_id || 'default';
      const from_offset = parseInt(req.query.from_offset || '1', 10);
      const to_offset = req.query.to_offset ? parseInt(req.query.to_offset, 10) : null;
      const limit = parseInt(req.query.limit || '50', 10);
      const result = eventSourcingService.getStream({ workspace_id, from_offset, to_offset, limit });
      res.status(200).json({
        status: 'success',
        data: result
      });
    } catch (err) {
      res.status(400).json({ status: 'error', message: err.message });
    }
  }

  replayEvents(req, res) {
    try {
      const workspace_id = req.headers['x-workspace-id'] || req.body.workspace_id || 'default';
      const result = eventSourcingService.replayEvents({ ...req.body, workspace_id });
      res.status(200).json({
        status: 'success',
        data: result
      });
    } catch (err) {
      res.status(400).json({ status: 'error', message: err.message });
    }
  }

  // State Reconstitution Endpoints
  createSnapshot(req, res) {
    try {
      const workspace_id = req.headers['x-workspace-id'] || req.body.workspace_id || 'default';
      const result = stateReconstitutionService.createSnapshot({ ...req.body, workspace_id });
      res.status(200).json({
        status: 'success',
        data: result
      });
    } catch (err) {
      res.status(400).json({ status: 'error', message: err.message });
    }
  }

  rehydrateState(req, res) {
    try {
      const workspace_id = req.headers['x-workspace-id'] || req.body.workspace_id || 'default';
      const result = stateReconstitutionService.rehydrateState({ ...req.body, workspace_id });
      res.status(200).json({
        status: 'success',
        data: result
      });
    } catch (err) {
      res.status(400).json({ status: 'error', message: err.message });
    }
  }

  getFabricStatus(req, res) {
    try {
      const workspace_id = req.headers['x-workspace-id'] || req.query.workspace_id || 'default';
      const result = stateReconstitutionService.getFabricStatus(workspace_id);
      res.status(200).json({
        status: 'success',
        data: result
      });
    } catch (err) {
      res.status(400).json({ status: 'error', message: err.message });
    }
  }
}

module.exports = new V32Controller();
