/**
 * Agent-Ping v3.3.0 REST API Controller
 * Handles vector memory indexing & retrieval, context snapshot mirroring, and semantic cache operations.
 */

const vectorMemoryService = require('../services/vector_memory_retrieval_service');
const semanticCacheService = require('../services/semantic_cache_fabric_service');

class V33Controller {
  // --- Vector Memory Retrieval Endpoints ---
  async indexVectorMemory(req, res) {
    try {
      const memoryId = req.body.memoryId || req.body.memory_id;
      const workspaceId = req.body.workspaceId || req.body.workspace_id;
      const agentId = req.body.agentId || req.body.agent_id;
      const text = req.body.text;
      const vector = req.body.vector;
      const metadata = req.body.metadata;

      const record = await vectorMemoryService.indexMemory({
        memoryId,
        workspaceId,
        agentId,
        text,
        vector,
        metadata
      });
      return res.status(201).json({
        success: true,
        message: 'Vector memory indexed successfully.',
        memory: record
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  async queryVectorMemory(req, res) {
    try {
      const workspaceId = req.body.workspaceId || req.body.workspace_id;
      const agentId = req.body.agentId || req.body.agent_id;
      const queryVector = req.body.queryVector || req.body.query_vector;
      const queryText = req.body.queryText || req.body.query_text;
      const topK = req.body.topK !== undefined ? req.body.topK : (req.body.top_k || 5);
      const minScore = req.body.minScore !== undefined ? req.body.minScore : (req.body.min_score || 0.0);

      const result = await vectorMemoryService.queryTopK({
        workspaceId,
        agentId,
        queryVector,
        queryText,
        topK,
        minScore
      });
      return res.status(200).json({
        success: true,
        result
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  async getVectorMemoryStats(req, res) {
    try {
      const workspaceId = req.query.workspaceId || req.query.workspace_id || null;
      const stats = await vectorMemoryService.getStats(workspaceId);
      return res.status(200).json({
        success: true,
        stats
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  // --- Context Snapshot Mirroring Endpoints ---
  async mirrorContextSnapshot(req, res) {
    try {
      const snapshotId = req.body.snapshotId || req.body.snapshot_id;
      const workspaceId = req.body.workspaceId || req.body.workspace_id;
      const sourceAgentId = req.body.sourceAgentId || req.body.source_agent_id;
      const targetWorkspaceIds = req.body.targetWorkspaceIds || req.body.target_workspace_ids || [];
      const contextState = req.body.contextState || req.body.context_state || {};
      const vector = req.body.vector;

      if (!sourceAgentId) {
        return res.status(400).json({ success: false, error: 'sourceAgentId is required' });
      }

      const snapshot = await semanticCacheService.mirrorSnapshot({
        snapshotId,
        workspaceId,
        sourceAgentId,
        targetWorkspaceIds,
        contextState,
        vector
      });
      return res.status(201).json({
        success: true,
        message: 'Context snapshot mirrored successfully.',
        snapshot
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  async getContextSnapshot(req, res) {
    try {
      const { snapshotId } = req.params;
      const snapshot = await semanticCacheService.getSnapshot(snapshotId);
      if (!snapshot) {
        return res.status(404).json({ success: false, error: 'Context snapshot not found' });
      }
      return res.status(200).json({
        success: true,
        snapshot
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  // --- Real-Time Semantic Cache Endpoints ---
  async storeSemanticCache(req, res) {
    try {
      const key = req.body.key;
      const prompt = req.body.prompt;
      const response = req.body.response;
      const workspaceId = req.body.workspaceId || req.body.workspace_id;
      const agentId = req.body.agentId || req.body.agent_id;
      const vector = req.body.vector;
      const ttlMs = req.body.ttlMs || req.body.ttl_ms;
      const metadata = req.body.metadata;

      const entry = await semanticCacheService.storeCache({
        key,
        prompt,
        response,
        workspaceId,
        agentId,
        vector,
        ttlMs,
        metadata
      });
      return res.status(201).json({
        success: true,
        message: 'Semantic cache entry stored successfully.',
        entry
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  async querySemanticCache(req, res) {
    try {
      const prompt = req.body.prompt;
      const key = req.body.key;
      const workspaceId = req.body.workspaceId || req.body.workspace_id;
      const queryVector = req.body.queryVector || req.body.query_vector;
      const threshold = req.body.threshold !== undefined ? req.body.threshold : req.body.min_threshold;

      const result = await semanticCacheService.queryCache({
        prompt,
        key,
        workspaceId,
        queryVector,
        threshold
      });
      return res.status(200).json({
        success: true,
        cache: result
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  async getSemanticCacheStats(req, res) {
    try {
      const workspaceId = req.query.workspaceId || req.query.workspace_id || null;
      const stats = await semanticCacheService.getStats(workspaceId);
      return res.status(200).json({
        success: true,
        stats
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
}

module.exports = new V33Controller();
