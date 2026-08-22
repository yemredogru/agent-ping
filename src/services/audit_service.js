const crypto = require('crypto');
const { StorageAdapter } = require('../db/storage_adapter');

class AuditService {
  constructor() {
    this.secretKey = process.env.AUDIT_HMAC_SECRET || 'agent-ping-enterprise-secret-key-v2';
    this.inMemoryLogs = [];
  }

  _computeHmac(dataObj) {
    const canonicalString = JSON.stringify({
      id: dataObj.id,
      workspace_id: dataObj.workspace_id,
      trace_id: dataObj.trace_id || null,
      event_type: dataObj.event_type,
      agent_id: dataObj.agent_id,
      severity: dataObj.severity || 'INFO',
      created_at: dataObj.created_at
    });
    return crypto.createHmac('sha256', this.secretKey).update(canonicalString).digest('hex');
  }

  async logEvent(workspaceId = 'default', event = {}) {
    const id = `audit_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const createdAt = new Date().toISOString();

    const logEntry = {
      id,
      workspace_id: workspaceId,
      trace_id: event.trace_id || event.traceparent || null,
      event_type: event.event_type || 'SYSTEM_AUDIT',
      agent_id: event.agent_id || event.agent_name || 'system',
      severity: event.severity || 'INFO',
      payload: event.payload || event.details || {},
      created_at: createdAt
    };

    logEntry.hmac_signature = this._computeHmac(logEntry);

    this.inMemoryLogs.unshift(logEntry);
    if (this.inMemoryLogs.length > 2000) {
      this.inMemoryLogs.pop();
    }

    // Persist to StorageAdapter
    try {
      await StorageAdapter.recordAuditLog(logEntry);
    } catch (err) {
      // Non-blocking fallback
    }

    return logEntry;
  }

  async getAuditLogs(workspaceId = 'default', options = {}) {
    const limit = Number(options.limit || 50);
    const traceId = options.trace_id;
    const agentId = options.agent_id;
    const eventType = options.event_type;

    let logs = await StorageAdapter.getAuditLogs({ workspace_id: workspaceId, ...options });
    if (!logs || logs.length === 0) {
      logs = this.inMemoryLogs.filter(l => l.workspace_id === workspaceId);
    }

    if (traceId) {
      logs = logs.filter(l => l.trace_id === traceId);
    }
    if (agentId) {
      logs = logs.filter(l => l.agent_id === agentId);
    }
    if (eventType) {
      logs = logs.filter(l => l.event_type === eventType);
    }

    return logs.slice(0, limit);
  }

  verifyLog(logEntry) {
    if (!logEntry || !logEntry.hmac_signature) {
      return { valid: false, reason: 'Missing log entry or HMAC signature' };
    }

    const calculatedSignature = this._computeHmac(logEntry);
    const valid = crypto.timingSafeEqual(
      Buffer.from(logEntry.hmac_signature, 'hex'),
      Buffer.from(calculatedSignature, 'hex')
    );

    return {
      valid,
      provided_signature: logEntry.hmac_signature,
      calculated_signature: calculatedSignature,
      verified_at: new Date().toISOString()
    };
  }
}

module.exports = new AuditService();
