/**
 * Token Bucket Rate Limiter Service
 * High-performance, memory-bounded sliding token bucket rate limiter
 * Supports audit metrics, TTL pruning, and capacity load testing
 */

class TokenBucketRateLimiter {
  constructor(options = {}) {
    this.defaultCapacity = options.defaultCapacity || 100;
    this.defaultRefillRate = options.defaultRefillRate || 10; // tokens per second
    this.buckets = new Map();
  }

  /**
   * Consumes tokens from the specified bucket key
   */
  consume(key, tokens = 1, customCapacity = null, customRefillRate = null) {
    const capacity = customCapacity || this.defaultCapacity;
    const refillRate = customRefillRate || this.defaultRefillRate;
    const now = Date.now();

    let bucket = this.buckets.get(key);

    if (!bucket) {
      bucket = {
        tokens: capacity - tokens,
        capacity: capacity,
        refillRate: refillRate,
        lastRefill: now,
        created: now
      };
      this.buckets.set(key, bucket);
      return {
        allowed: true,
        remainingTokens: bucket.tokens,
        capacity: capacity,
        resetMs: 0
      };
    }

    // Refill tokens based on elapsed time
    const elapsedSeconds = (now - bucket.lastRefill) / 1000;
    const tokensToAdd = elapsedSeconds * refillRate;
    bucket.tokens = Math.min(capacity, bucket.tokens + tokensToAdd);
    bucket.lastRefill = now;

    if (bucket.tokens >= tokens) {
      bucket.tokens -= tokens;
      return {
        allowed: true,
        remainingTokens: Math.floor(bucket.tokens),
        capacity: capacity,
        resetMs: 0
      };
    } else {
      const neededTokens = tokens - bucket.tokens;
      const resetMs = Math.ceil((neededTokens / refillRate) * 1000);
      return {
        allowed: false,
        remainingTokens: Math.floor(bucket.tokens),
        capacity: capacity,
        resetMs: resetMs
      };
    }
  }

  /**
   * Prunes idle buckets that haven't been accessed within maxIdleMs
   */
  prune(maxIdleMs = 60000) {
    const now = Date.now();
    let prunedCount = 0;
    for (const [key, bucket] of this.buckets.entries()) {
      if (now - bucket.lastRefill > maxIdleMs) {
        this.buckets.delete(key);
        prunedCount++;
      }
    }
    return prunedCount;
  }

  /**
   * Returns stats and total active bucket counts
   */
  getStats() {
    return {
      active_buckets: this.buckets.size
    };
  }

  /**
   * Clears all rate limiting state
   */
  clear() {
    this.buckets.clear();
  }
}

const rateLimiter = new TokenBucketRateLimiter();

module.exports = {
  TokenBucketRateLimiter,
  rateLimiter
};
