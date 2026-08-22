/**
 * Agent-Ping v3.4.0 REST API Controller
 * Handles adaptive telemetry sampling, root-cause diagnostics, and self-tuning performance mesh endpoints.
 */

const adaptiveSamplingService = require('../services/adaptive_sampling_service');
const rootCauseDiagnosticsService = require('../services/root_cause_diagnostics_service');

class V34Controller {
  // --- Adaptive Sampling Endpoints ---
  async updateSamplingConfig(req, res) {
    try {
      const workspaceId = req.body.workspaceId || req.body.workspace_id || req.headers['x-workspace-id'] || 'default';
      const payload = { ...req.body, workspaceId };
      const config = await adaptiveSamplingService.updateConfig(payload);
      return res.status(200).json({
        success: true,
        message: 'Adaptive sampling configuration updated successfully.',
        config
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  async getSamplingConfig(req, res) {
    try {
      const workspaceId = req.query.workspaceId || req.query.workspace_id || req.headers['x-workspace-id'] || 'default';
      const config = await adaptiveSamplingService.getConfig(workspaceId);
      return res.status(200).json({
        success: true,
        config
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  async evaluateSampling(req, res) {
    try {
      const workspaceId = req.body.workspaceId || req.body.workspace_id || req.headers['x-workspace-id'] || 'default';
      const payload = { ...req.body, workspaceId };
      const result = await adaptiveSamplingService.evaluatePayload(payload);
      return res.status(200).json({
        success: true,
        evaluation: result
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  async getSamplingStats(req, res) {
    try {
      const workspaceId = req.query.workspaceId || req.query.workspace_id || req.headers['x-workspace-id'] || null;
      const stats = await adaptiveSamplingService.getStats(workspaceId);
      return res.status(200).json({
        success: true,
        stats
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  // --- Root-Cause Diagnostics Endpoints ---
  async analyzeRootCause(req, res) {
    try {
      const workspaceId = req.body.workspaceId || req.body.workspace_id || req.headers['x-workspace-id'] || 'default';
      const payload = { ...req.body, workspaceId };
      const report = await rootCauseDiagnosticsService.analyzeRootCause(payload);
      return res.status(201).json({
        success: true,
        message: 'Root-cause diagnostic analysis completed successfully.',
        report
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  async getDiagnosticReports(req, res) {
    try {
      const workspaceId = req.query.workspaceId || req.query.workspace_id || req.headers['x-workspace-id'] || null;
      const reports = await rootCauseDiagnosticsService.getReports(workspaceId);
      return res.status(200).json({
        success: true,
        reports
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  async getDiagnosticReport(req, res) {
    try {
      const { reportId } = req.params;
      const report = await rootCauseDiagnosticsService.getReport(reportId);
      if (!report) {
        return res.status(404).json({ success: false, error: 'Diagnostic report not found' });
      }
      return res.status(200).json({
        success: true,
        report
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  async executeSelfTuning(req, res) {
    try {
      const workspaceId = req.body.workspaceId || req.body.workspace_id || req.headers['x-workspace-id'] || 'default';
      const payload = { ...req.body, workspaceId };
      const tuningLog = await rootCauseDiagnosticsService.executeSelfTuning(payload);
      return res.status(200).json({
        success: true,
        message: 'Self-tuning performance optimization action executed successfully.',
        tuningLog
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  async getDiagnosticsStats(req, res) {
    try {
      const workspaceId = req.query.workspaceId || req.query.workspace_id || req.headers['x-workspace-id'] || null;
      const stats = await rootCauseDiagnosticsService.getStats(workspaceId);
      return res.status(200).json({
        success: true,
        stats
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
}

module.exports = new V34Controller();
