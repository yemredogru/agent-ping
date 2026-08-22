/**
 * Agent-Ping v3.3.0 Distributed Context Snapshot Mirroring & Real-Time Semantic Cache Fabric Service
 * 
 * Provides cross-agent context snapshot replication, real-time prompt/response semantic cache,
 * hit/miss tracking, TTL expiration, and cross-cluster snapshot mirroring.
 */

const vectorService = require('./vector_memory_retrieval_service');
const { StorageAdapter } = require('../db/storage_adapter');

class SemanticCacheFabricService {
  constructor(storageAdapter = StorageAdapter) {
    this.storageAdapter = storageAdapter;
    this.cacheEntries = new Map(); // cacheKey -> entry
    this.snapshots = new Map(); // snapshotId -> snapshot
    this.hits = 0;
    this.misses = 0;
    this.defaultTtlMs = 3600 * 1000; // 1 hour
    this.similarityThreshold = 0.92;
  }

  setStorageAdapter(adapter) {
    this.storageAdapter = adapter;
  }

  /**
   * Store an entry in the real-time semantic cache.
   */
  async storeCache({ key, prompt, response, workspaceId = 'default', agentId = 'system', vector = null, ttlMs = null, metadata = {} }) {
    const cacheKey = key || `cache_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = Date.now();
    const ttl = ttlMs || this.defaultTtlMs;
    const expiresAt = now + ttl;

    const embedding = Array.isArray(vector) ? vector : vectorService._generatePseudoVector(prompt || cacheKey);

    const entry = {
      key: cacheKey,
      prompt: prompt || '',
      response: response || {},
      workspaceId,
      agentId,
      vector: embedding,
      metadata,
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(expiresAt).toISOString()
    };

    if (this.storageAdapter && typeof this.storageAdapter.saveSemanticCache === 'function') {
      await this.storageAdapter.saveSemanticCache(entry);
    } else {
      this.cacheEntries.set(cacheKey, entry);
    }

    return entry;
  }

  /**
   * Query the semantic cache by prompt similarity or exact key.
   */
  async queryCache({ prompt, key = null, workspaceId = 'default', queryVector = null, threshold = null }) {
    const simThreshold = threshold || this.similarityThreshold;
    const targetVector = Array.isArray(queryVector) ? queryVector : vectorService._generatePseudoVector(prompt || key || '');

    // 1. Direct Key Check
    if (key) {
      let direct = null;
      if (this.storageAdapter && typeof this.storageAdapter.getSemanticCacheByKey === 'function') {
        direct = await this.storageAdapter.getSemanticCacheByKey(key);
      } else {
        direct = this.cacheEntries.get(key) || null;
      }
      if (direct && new Date(direct.expiresAt).getTime() > Date.now()) {
        this.hits++;
        return { hit: true, matchType: 'exact_key', score: 1.0, entry: direct };
      }
    }

    // 2. Vector Semantic Similarity Search
    let candidates = [];
    if (this.storageAdapter && typeof this.storageAdapter.getSemanticCacheEntries === 'function') {
      candidates = await this.storageAdapter.getSemanticCacheEntries(workspaceId);
    } else {
      candidates = Array.from(this.cacheEntries.values()).filter(e => e.workspaceId === workspaceId);
    }

    const now = Date.now();
    const active = candidates.filter(e => new Date(e.expiresAt).getTime() > now);

    let bestMatch = null;
    let bestScore = -1;

    for (const item of active) {
      const score = vectorService.cosineSimilarity(targetVector, item.vector);
      if (score > bestScore) {
        bestScore = score;
        bestMatch = item;
      }
    }

    if (bestMatch && bestScore >= simThreshold) {
      this.hits++;
      return {
        hit: true,
        matchType: 'semantic_vector',
        score: Math.round(bestScore * 10000) / 10000,
        entry: bestMatch
      };
    }

    this.misses++;
    return {
      hit: false,
      matchType: 'none',
      score: bestScore > 0 ? Math.round(bestScore * 10000) / 10000 : 0.0,
      entry: null
    };
  }

  /**
   * Mirror a distributed context snapshot across agent nodes/workspaces.
   */
  async mirrorSnapshot({ snapshotId, workspaceId = 'default', sourceAgentId, targetWorkspaceIds = [], contextState = {}, vector = null }) {
    const id = snapshotId || `snap_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const timestamp = new Date().toISOString();
    const stateVector = Array.isArray(vector) ? vector : vectorService._generatePseudoVector(JSON.stringify(contextState));

    const snapshot = {
      snapshotId: id,
      workspaceId,
      sourceAgentId,
      targetWorkspaceIds,
      contextState,
      stateVector,
      mirroredCount: targetWorkspaceIds.length,
      createdAt: timestamp,
      status: 'mirrored'
    };

    if (this.storageAdapter && typeof this.storageAdapter.saveContextSnapshot === 'function') {
      await this.storageAdapter.saveContextSnapshot(snapshot);
    } else {
      this.snapshots.set(id, snapshot);
    }

    return snapshot;
  }

  /**
   * Retrieve snapshot by ID.
   */
  async getSnapshot(snapshotId) {
    if (this.storageAdapter && typeof this.storageAdapter.getContextSnapshot === 'function') {
      return await this.storageAdapter.getContextSnapshot(snapshotId);
    }
    return this.snapshots.get(snapshotId) || null;
  }

  /**
   * Retrieve semantic cache stats.
   */
  async getStats(workspaceId = null) {
    let totalEntries = 0;
    if (this.storageAdapter && typeof this.storageAdapter.getSemanticCacheCount === 'function') {
      totalEntries = await this.storageAdapter.getSemanticCacheCount(workspaceId);
    } else {
      totalEntries = this.cacheEntries.size;
    }

    const totalRequests = this.hits + this.misses;
    const hitRatio = totalRequests > 0 ? Math.round((this.hits / totalRequests) * 10000) / 100 : 0;

    return {
      status: 'active',
      totalEntries,
      snapshotsMirrored: this.snapshots.size,
      hits: this.hits,
      misses: this.misses,
      hitRatioPercent: `${hitRatio}%`,
      similarityThreshold: this.similarityThreshold,
      defaultTtlMs: this.defaultTtlMs
    };
  }
}

module.exports = new SemanticCacheFabricService();
