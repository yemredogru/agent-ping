/**
 * Agent-Ping v3.3.0 Vector Memory Retrieval Service
 * 
 * Provides vector indexing, cosine similarity top-K search, and multi-agent
 * memory retrieval capabilities for autonomous agent networks.
 */

const { StorageAdapter } = require('../db/storage_adapter');

class VectorMemoryRetrievalService {
  constructor(storageAdapter = StorageAdapter) {
    this.storageAdapter = storageAdapter;
    this.inMemoryIndices = new Map(); // workspaceId -> Array of memory objects
    this.queryCount = 0;
    this.indexCount = 0;
  }

  setStorageAdapter(adapter) {
    this.storageAdapter = adapter;
  }

  /**
   * Helper: Calculate Cosine Similarity between two numeric vectors of equal dimension.
   */
  cosineSimilarity(vecA, vecB) {
    if (!vecA || !vecB || vecA.length !== vecB.length || vecA.length === 0) {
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

  /**
   * Index a memory chunk with embedding vector and metadata.
   */
  async indexMemory({ memoryId, workspaceId = 'default', agentId = 'system', text, vector, metadata = {} }) {
    const id = memoryId || `mem_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const timestamp = new Date().toISOString();
    
    // Ensure vector is numeric array
    const embedding = Array.isArray(vector) ? vector : this._generatePseudoVector(text || id);

    const memoryRecord = {
      memoryId: id,
      workspaceId,
      agentId,
      text: text || '',
      vector: embedding,
      metadata,
      createdAt: timestamp
    };

    if (this.storageAdapter && typeof this.storageAdapter.saveVectorMemory === 'function') {
      await this.storageAdapter.saveVectorMemory(memoryRecord);
    } else {
      if (!this.inMemoryIndices.has(workspaceId)) {
        this.inMemoryIndices.set(workspaceId, []);
      }
      this.inMemoryIndices.get(workspaceId).push(memoryRecord);
    }

    this.indexCount++;
    return memoryRecord;
  }

  /**
   * Query top-K most similar memories given a query vector or query text.
   */
  async queryTopK({ workspaceId = 'default', agentId = null, queryVector = null, queryText = null, topK = 5, minScore = 0.0 }) {
    this.queryCount++;
    const targetVector = Array.isArray(queryVector) ? queryVector : this._generatePseudoVector(queryText || '');

    let candidates = [];
    if (this.storageAdapter && typeof this.storageAdapter.getVectorMemories === 'function') {
      candidates = await this.storageAdapter.getVectorMemories(workspaceId, agentId);
    } else {
      const list = this.inMemoryIndices.get(workspaceId) || [];
      candidates = agentId ? list.filter(m => m.agentId === agentId) : list;
    }

    const scored = candidates.map(mem => {
      const sim = this.cosineSimilarity(targetVector, mem.vector);
      return {
        memoryId: mem.memoryId,
        workspaceId: mem.workspaceId,
        agentId: mem.agentId,
        text: mem.text,
        metadata: mem.metadata,
        similarityScore: Math.round(sim * 10000) / 10000,
        createdAt: mem.createdAt
      };
    });

    const filtered = scored
      .filter(item => item.similarityScore >= minScore)
      .sort((a, b) => b.similarityScore - a.similarityScore)
      .slice(0, topK);

    return {
      workspaceId,
      agentId,
      topK,
      totalIndexed: candidates.length,
      matches: filtered
    };
  }

  /**
   * Get vector memory statistics.
   */
  async getStats(workspaceId = null) {
    let totalMemories = 0;
    if (this.storageAdapter && typeof this.storageAdapter.getVectorMemoryCount === 'function') {
      totalMemories = await this.storageAdapter.getVectorMemoryCount(workspaceId);
    } else {
      if (workspaceId) {
        totalMemories = (this.inMemoryIndices.get(workspaceId) || []).length;
      } else {
        for (const list of this.inMemoryIndices.values()) {
          totalMemories += list.length;
        }
      }
    }

    return {
      status: 'active',
      totalMemories,
      indexedCount: this.indexCount,
      queriesExecuted: this.queryCount,
      dimensionSupport: [128, 256, 512, 1536],
      metric: 'cosine_similarity'
    };
  }

  /**
   * Internal helper: Generate deterministic pseudo-vector from string for fallback testing.
   */
  _generatePseudoVector(seedStr, dim = 128) {
    const vec = new Array(dim).fill(0);
    let hash = 0;
    for (let i = 0; i < seedStr.length; i++) {
      hash = (hash << 5) - hash + seedStr.charCodeAt(i);
      hash |= 0;
    }
    for (let i = 0; i < dim; i++) {
      vec[i] = Math.sin(hash + i * 0.1);
    }
    return vec;
  }
}

module.exports = new VectorMemoryRetrievalService();
