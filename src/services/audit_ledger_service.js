const crypto = require('crypto');

/**
 * AuditLedgerService
 * Provides Merkle tree construction, SHA-256 payload hashing, and HMAC cryptographic
 * audit ledger verification for Agent-Ping multi-agent telemetry streams.
 */
class AuditLedgerService {
  constructor() {
    this.defaultSecret = process.env.AGENT_PING_AUDIT_SECRET || 'agent_ping_audit_sec_v220';
    this.sequenceTracker = new Map();
    this.lastMerkleRootMap = new Map();
  }

  /**
   * Computes SHA-256 hash of a given payload object or string.
   * @param {Object|string} payload 
   * @returns {string} SHA-256 hash in hex format
   */
  hashPayload(payload) {
    const data = typeof payload === 'string' ? payload : JSON.stringify(payload);
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  /**
   * Constructs a Merkle Tree from an array of SHA-256 hashes and returns the Merkle Root.
   * @param {string[]} hashes Array of leaf SHA-256 hashes
   * @returns {string} Merkle Root SHA-256 hash
   */
  generateMerkleRoot(hashes) {
    if (!hashes || hashes.length === 0) {
      return this.hashPayload('EMPTY_MERKLE_TREE');
    }
    if (hashes.length === 1) {
      return hashes[0];
    }

    let layer = [...hashes];
    while (layer.length > 1) {
      const nextLayer = [];
      for (let i = 0; i < layer.length; i += 2) {
        if (i + 1 < layer.length) {
          const combined = layer[i] + layer[i + 1];
          nextLayer.push(this.hashPayload(combined));
        } else {
          // Odd leaf is duplicated to maintain binary tree parity
          const combined = layer[i] + layer[i];
          nextLayer.push(this.hashPayload(combined));
        }
      }
      layer = nextLayer;
    }
    return layer[0];
  }

  /**
   * Signs a Merkle Root using HMAC-SHA256.
   * @param {string} merkleRoot 
   * @param {string} [secretKey] 
   * @returns {string} HMAC-SHA256 signature in hex format
   */
  signLedgerBlock(merkleRoot, secretKey) {
    const key = secretKey || this.defaultSecret;
    return crypto.createHmac('sha256', key).update(merkleRoot).digest('hex');
  }

  /**
   * Verifies an HMAC-SHA256 signature against a Merkle Root.
   * @param {string} merkleRoot 
   * @param {string} signature 
   * @param {string} [secretKey] 
   * @returns {boolean}
   */
  verifyLedgerSignature(merkleRoot, signature, secretKey) {
    const expected = this.signLedgerBlock(merkleRoot, secretKey);
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  }

  /**
   * Creates a tamper-evident audit record for a batch of telemetry pings.
   * @param {string} workspaceId 
   * @param {Array<Object>} telemetryBatch 
   * @param {string} [secretKey] 
   * @returns {Object} Audit ledger record object
   */
  createAuditRecord(workspaceId, telemetryBatch, secretKey) {
    const batch = Array.isArray(telemetryBatch) ? telemetryBatch : [telemetryBatch];
    const leafHashes = batch.map(item => this.hashPayload(item));
    const merkleRoot = this.generateMerkleRoot(leafHashes);

    const prevSeq = this.sequenceTracker.get(workspaceId) || 0;
    const seq = prevSeq + 1;
    this.sequenceTracker.set(workspaceId, seq);

    const prevMerkleRoot = this.lastMerkleRootMap.get(workspaceId) || this.hashPayload('GENESIS_BLOCK');
    this.lastMerkleRootMap.set(workspaceId, merkleRoot);

    const ledgerId = `ledg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const signature = this.signLedgerBlock(`${seq}:${prevMerkleRoot}:${merkleRoot}`, secretKey);

    return {
      ledger_id: ledgerId,
      sequence_number: seq,
      workspace_id: workspaceId,
      batch_size: batch.length,
      payload_hash: leafHashes[0],
      prev_merkle_root: prevMerkleRoot,
      merkle_root: merkleRoot,
      signature: signature,
      verified: true,
      created_at: new Date().toISOString()
    };
  }

  /**
   * Validates sequential Merkle linkage and cryptographic signatures across a series of ledger blocks.
   * @param {Array<Object>} records 
   * @param {string} [secretKey] 
   * @returns {{ valid: boolean, errors: string[], verifiedCount: number }} Validation report
   */
  verifyAuditLedgerChain(records, secretKey) {
    const errors = [];
    if (!records || records.length === 0) {
      return { valid: true, errors: [], verifiedCount: 0 };
    }

    const sortedRecords = [...records].sort((a, b) => Number(a.sequence_number) - Number(b.sequence_number));
    let prevRoot = sortedRecords[0].prev_merkle_root;

    for (let i = 0; i < sortedRecords.length; i++) {
      const rec = sortedRecords[i];

      // Check prev Merkle linkage
      if (rec.prev_merkle_root !== prevRoot && i > 0) {
        errors.push(`Ledger #${rec.sequence_number}: Merkle root chain broken. Expected prev '${prevRoot}', got '${rec.prev_merkle_root}'`);
      }

      // Verify HMAC Signature
      const expectedSig = this.signLedgerBlock(`${rec.sequence_number}:${rec.prev_merkle_root}:${rec.merkle_root}`, secretKey);
      if (rec.signature !== expectedSig) {
        errors.push(`Ledger #${rec.sequence_number}: Signature mismatch. Block may have been tampered with.`);
      }

      prevRoot = rec.merkle_root;
    }

    return {
      valid: errors.length === 0,
      errors,
      verifiedCount: records.length
    };
  }

  /**
   * Constructs an audit record for telemetry batch and persists it into active storage adapter.
   * @param {string} workspaceId 
   * @param {Array<Object>|Object} telemetryBatch 
   * @param {string} [secretKey] 
   * @returns {Promise<Object>}
   */
  async recordAuditLedger(workspaceId, telemetryBatch, secretKey) {
    const record = this.createAuditRecord(workspaceId, telemetryBatch, secretKey);
    try {
      const { StorageAdapter } = require('../db/storage_adapter');
      if (StorageAdapter && StorageAdapter.isInitialized) {
        await StorageAdapter.saveAuditLedgerRecord(record);
      }
    } catch (err) {
      console.warn('[AuditLedgerService] Storage persistence warning:', err.message);
    }
    return record;
  }

  /**
   * Retrieves audit ledger records for workspace from storage.
   * @param {Object} options 
   * @returns {Promise<Array<Object>>}
   */
  async getAuditLedgerRecords(options = {}) {
    const { StorageAdapter } = require('../db/storage_adapter');
    return await StorageAdapter.getAuditLedgerRecords(options);
  }
}

module.exports = new AuditLedgerService();

