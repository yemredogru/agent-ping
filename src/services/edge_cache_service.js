const crypto = require('crypto');

/**
 * EdgeCacheService - Edge Gateway Cache & Inflight Event Bloom Filter Deduplication Engine
 *
 * Provides:
 * 1. Low-latency LRU/TTL edge cache for query responses and agent metadata.
 * 2. Sliding window Bloom Filter deduplicator to drop duplicate agent ping heartbeats.
 * 3. Operational telemetry statistics on cache hit rates and byte savings.
 */
class EdgeCacheService {
  constructor(options = {}) {
    this.ttlMs = options.ttlMs || 60000; // 1 min default TTL
    this.maxSize = options.maxSize || 5000;
    this.cache = new Map(); // key -> { value, expiresAt, sizeBytes }

    // Bloom Filter simulation (sliding window bit set / set of hashes)
    this.dedupWindowMs = options.dedupWindowMs || 300000; // 5 mins
    this.seenEventHashes = new Map(); // hash -> timestamp

    // Cache Stats
    this.hits = 0;
    this.misses = 0;
    this.dedupHits = 0;
    this.totalCachedBytes = 0;
  }

  /**
   * Generates a hash key for telemetry deduplication.
   * @param {string|Object} event 
   * @returns {string} SHA-256 hex string truncated to 16 chars
   */
  hashEvent(event) {
    if (typeof event === 'string') {
      return crypto.createHash('sha256').update(event).digest('hex').substring(0, 16);
    }
    const keyStr = `${event.workspace_id || ''}:${event.agent_name || ''}:${event.task_id || ''}:${event.timestamp || event.created_at || ''}:${event.model || ''}:${event.prompt_tokens || 0}:${event.completion_tokens || 0}`;
    return crypto.createHash('sha256').update(keyStr).digest('hex').substring(0, 16);
  }

  /**
   * Checks if an event is a duplicate within the sliding deduplication window.
   * @param {string|Object} event 
   * @returns {boolean} true if duplicate, false if new
   */
  checkDuplicate(event) {
    this.cleanupDeduplicator();
    const hash = this.hashEvent(event);
    const now = Date.now();

    if (this.seenEventHashes.has(hash)) {
      this.dedupHits++;
      return true; // Duplicate detected
    }

    this.seenEventHashes.set(hash, now);
    return false;
  }

  /**
   * Retrieves an item from the Edge Gateway Cache.
   * @param {string} key 
   * @returns {any|null}
   */
  get(key) {
    const entry = this.cache.get(key);
    if (!entry) {
      this.misses++;
      return null;
    }

    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      this.totalCachedBytes -= entry.sizeBytes;
      this.misses++;
      return null;
    }

    this.hits++;
    return entry.value;
  }

  /**
   * Stores an item in the Edge Gateway Cache.
   * @param {string} key 
   * @param {any} value 
   * @param {number} customTtlMs 
   */
  set(key, value, customTtlMs) {
    const ttl = customTtlMs || this.ttlMs;
    const expiresAt = Date.now() + ttl;
    const jsonStr = JSON.stringify(value);
    const sizeBytes = Buffer.byteLength(jsonStr, 'utf8');

    // Evict oldest if max size exceeded
    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey) {
        const evicted = this.cache.get(firstKey);
        if (evicted) this.totalCachedBytes -= evicted.sizeBytes;
        this.cache.delete(firstKey);
      }
    }

    if (this.cache.has(key)) {
      const old = this.cache.get(key);
      this.totalCachedBytes -= old.sizeBytes;
    }

    this.cache.set(key, { value, expiresAt, sizeBytes });
    this.totalCachedBytes += sizeBytes;
  }

  /**
   * Removes expired hashes from sliding window deduplicator.
   */
  cleanupDeduplicator() {
    const now = Date.now();
    for (const [hash, ts] of this.seenEventHashes.entries()) {
      if (now - ts > this.dedupWindowMs) {
        this.seenEventHashes.delete(hash);
      }
    }
  }

  /**
   * Clears the cache.
   */
  clear() {
    this.cache.clear();
    this.seenEventHashes.clear();
    this.hits = 0;
    this.misses = 0;
    this.dedupHits = 0;
    this.totalCachedBytes = 0;
  }

  /**
   * Returns operational statistics for the edge cache & deduplicator.
   * @returns {Object}
   */
  getStats() {
    const totalRequests = this.hits + this.misses;
    const hitRatePercent = totalRequests > 0 
      ? parseFloat(((this.hits / totalRequests) * 100).toFixed(2))
      : 0;

    return {
      entriesCount: this.cache.size,
      totalCachedKB: parseFloat((this.totalCachedBytes / 1024).toFixed(2)),
      hits: this.hits,
      misses: this.misses,
      hitRatePercent,
      dedupHits: this.dedupHits,
      uniqueEventsTracked: this.seenEventHashes.size
    };
  }
}

module.exports = new EdgeCacheService();
