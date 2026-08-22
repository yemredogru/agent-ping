/**
 * Agent-Ping v3.7.0 Pipeline Synthesis & Mesh Optimizer Routes
 */

const express = require('express');
const router = express.Router();
const controller = require('../controllers/pipeline_synthesis_controller');

// Pipeline Synthesis API
router.post('/pipeline/synthesize', (req, res) => controller.synthesizePipeline(req, res));
router.get('/pipeline/stats', (req, res) => controller.getPipelineStats(req, res));
router.get('/pipeline/:pipelineId', (req, res) => controller.getPipeline(req, res));

// Mesh Optimizer API
router.post('/mesh/optimize', (req, res) => controller.optimizeMesh(req, res));
router.get('/mesh/optimization-log', (req, res) => controller.getOptimizationLog(req, res));

// Swarm Capability Attestation Matrix API
router.post('/swarm/capabilities/attest', (req, res) => controller.attestCapability(req, res));
router.get('/swarm/capabilities/matrix', (req, res) => controller.getCapabilityMatrix(req, res));

module.exports = router;
