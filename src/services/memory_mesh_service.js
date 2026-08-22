const { StorageAdapter } = require('../db/storage_adapter');

class MemoryMeshService {
  constructor() {
    this.memoryFrames = new Map(); // workspace_id -> Map(memory_id -> frame)
  }

  _cosineSimilarity(vecA, vecB) {
    if (!vecA || !vecB || vecA.length === 0 || vecB.length === 0 || vecA.length !== vecB.length) {
      return 0.0;
    }
    let dotProduct = 0.0;
    let normA = 0.0;
    let normB = 0.0;
    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }
    if (normA === 0 || normB === 0) return 0.0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  syncMemoryFrame({
    workspace_id = 'default',
    agent_id = 'unnamed-agent',
    memory_key,
    content,
    vector_embedding = [],
    tags = [],
    importance_score = 1.0
  }) {
    if (!memory_key || !content) {
      throw new Error('memory_key and content are required');
    }

    if (!this.memoryFrames.has(workspace_id)) {
      this.memoryFrames.set(workspace_id, new Map());
    }

    const wsFrames = this.memoryFrames.get(workspace_id);
    const memory_id = `mem_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const timestamp = new Date().toISOString();

    const frame = {
      memory_id,
      workspace_id,
      agent_id,
      memory_key,
      content,
      vector_embedding: Array.isArray(vector_embedding) ? vector_embedding : [],
      tags: Array.isArray(tags) ? tags : [],
      importance_score: Number(importance_score) || 1.0,
      timestamp,
      access_count: 0
    };

    wsFrames.set(memory_id, frame);

    // Save to storage adapter asynchronously / in-memory fallback
    if (StorageAdapter && typeof StorageAdapter.saveMemoryFrame === 'function') {
      StorageAdapter.saveMemoryFrame(frame).catch(() => {});
    }

    return {
      status: 'SUCCESS',
      memory_id,
      memory_key,
      agent_id,
      workspace_id,
      timestamp
    };
  }

  searchSemanticMemory({
    workspace_id = 'default',
    query_vector = [],
    query_keyword = '',
    min_similarity = 0.5,
    limit = 10
  }) {
    const wsFrames = this.memoryFrames.get(workspace_id);
    if (!wsFrames) {
      return { workspace_id, total_matches: 0, results: [] };
    }

    const results = [];
    const hasVector = Array.isArray(query_vector) && query_vector.length > 0;
    const lowerKeyword = (query_keyword || '').toLowerCase();

    for (const frame of wsFrames.values()) {
      let similarity = 0.0;
      let matched = false;

      if (hasVector && frame.vector_embedding.length === query_vector.length) {
        similarity = this._cosineSimilarity(query_vector, frame.vector_embedding);
        if (similarity >= min_similarity) {
          matched = true;
        }
      }

      if (!matched && lowerKeyword) {
        const textContent = `${frame.memory_key} ${frame.content} ${frame.tags.join(' ')}`.toLowerCase();
        if (textContent.includes(lowerKeyword)) {
          matched = true;
          similarity = Math.max(similarity, 0.85); // High relevance for keyword match
        }
      }

      if (!hasVector && !lowerKeyword) {
        // Return recent items if no filter specified
        matched = true;
        similarity = 1.0;
      }

      if (matched) {
        frame.access_count++;
        results.push({
          memory_id: frame.memory_id,
          agent_id: frame.agent_id,
          memory_key: frame.memory_key,
          content: frame.content,
          tags: frame.tags,
          importance_score: frame.importance_score,
          similarity: Number(similarity.toFixed(4)),
          timestamp: frame.timestamp
        });
      }
    }

    results.sort((a, b) => b.similarity - a.similarity);

    return {
      workspace_id,
      total_matches: results.length,
      results: results.slice(0, limit)
    };
  }

  getContextGraph(workspace_id = 'default') {
    const wsFrames = this.memoryFrames.get(workspace_id);
    if (!wsFrames) {
      return {
        workspace_id,
        nodes: [],
        edges: [],
        agent_count: 0,
        memory_count: 0
      };
    }

    const agentsMap = new Map();
    const edges = [];
    let memory_count = 0;

    for (const frame of wsFrames.values()) {
      memory_count++;
      if (!agentsMap.has(frame.agent_id)) {
        agentsMap.set(frame.agent_id, {
          agent_id: frame.agent_id,
          memory_keys: new Set(),
          total_memories: 0
        });
      }
      const agentInfo = agentsMap.get(frame.agent_id);
      agentInfo.memory_keys.add(frame.memory_key);
      agentInfo.total_memories++;
    }

    // Build edges for shared memory keys across agents
    const agentsList = Array.from(agentsMap.values());
    for (let i = 0; i < agentsList.length; i++) {
      for (let j = i + 1; j < agentsList.length; j++) {
        const agentA = agentsList[i];
        const agentB = agentsList[j];
        const sharedKeys = [...agentA.memory_keys].filter(k => agentB.memory_keys.has(k));
        if (sharedKeys.length > 0) {
          edges.push({
            source: agentA.agent_id,
            target: agentB.agent_id,
            shared_keys: sharedKeys,
            weight: sharedKeys.length
          });
        }
      }
    }

    const nodes = agentsList.map(a => ({
      id: a.agent_id,
      label: a.agent_id,
      total_memories: a.total_memories,
      unique_keys: a.memory_keys.size
    }));

    return {
      workspace_id,
      nodes,
      edges,
      agent_count: nodes.length,
      memory_count
    };
  }
}

const memoryMeshService = new MemoryMeshService();
module.exports = { memoryMeshService, MemoryMeshService };
