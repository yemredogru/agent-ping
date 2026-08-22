const EventEmitter = require('events');
const config = require('../config');
const postgresDb = require('./postgres');

/**
 * 1. DatabaseDriver Base Abstract Interface / Class
 */
class DatabaseDriver extends EventEmitter {
  constructor(name = 'base') {
    super();
    this.name = name;
    this.isInitialized = false;
  }

  async init() {
    this.isInitialized = true;
    return this;
  }

  async close() {
    this.isInitialized = false;
    return true;
  }

  async isHealthy() {
    return this.isInitialized;
  }

  async query(sql, params = []) {
    throw new Error('Method query() not implemented in DatabaseDriver.');
  }

  async saveTelemetryEvent(eventData) {
    throw new Error('Method saveTelemetryEvent() not implemented.');
  }

  async getTelemetryEvents(options = {}) {
    throw new Error('Method getTelemetryEvents() not implemented.');
  }

  async savePing(pingData) {
    throw new Error('Method savePing() not implemented.');
  }

  async getPings(options = {}) {
    throw new Error('Method getPings() not implemented.');
  }

  async saveGuardrailViolation(violationData) {
    throw new Error('Method saveGuardrailViolation() not implemented.');
  }

  async getGuardrailViolations(options = {}) {
    throw new Error('Method getGuardrailViolations() not implemented.');
  }

  async recordAuditLog(logData) {
    throw new Error('Method recordAuditLog() not implemented.');
  }

  async getAuditLogs(options = {}) {
    throw new Error('Method getAuditLogs() not implemented.');
  }

  async getAnalytics(options = {}) {
    throw new Error('Method getAnalytics() not implemented.');
  }

  getEngineType() {
    return this.name;
  }
}

/**
 * 2. MemoryDriver Implementation
 */
class MemoryDriver extends DatabaseDriver {
  constructor(options = {}) {
    super('memory');
    this.maxItems = options.maxItems || 10000;
    this.telemetryEvents = [];
    this.pings = [];
    this.guardrailViolations = [];
    this.auditLogs = [];
  }

  async init() {
    this.isInitialized = true;
    console.log('[DatabaseDriver:Memory] Initialized In-Memory database driver.');
    return this;
  }

  async close() {
    this.isInitialized = false;
    this.telemetryEvents = [];
    this.pings = [];
    this.guardrailViolations = [];
    this.auditLogs = [];
    return true;
  }

  async isHealthy() {
    return this.isInitialized;
  }

  async query(sql, params = []) {
    return { rows: [], rowCount: 0 };
  }

  async saveTelemetryEvent(eventData) {
    const payload = eventData.payload || eventData.metrics || eventData;
    const event = {
      event_id: eventData.event_id || `evt_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      workspace_id: eventData.workspace_id || 'default',
      agent_id: eventData.agent_id || eventData.agent_name || 'unnamed-agent',
      event_type: eventData.event_type || 'TOKEN_STREAM',
      task_id: eventData.task_id || null,
      payload: payload,
      created_at: eventData.created_at || new Date().toISOString()
    };
    this.telemetryEvents.unshift(event);
    if (this.telemetryEvents.length > this.maxItems) {
      this.telemetryEvents.pop();
    }
    return event;
  }

  async getTelemetryEvents(options = {}) {
    let results = [...this.telemetryEvents];
    if (options.workspace_id) results = results.filter(e => e.workspace_id === options.workspace_id);
    if (options.agent_id) results = results.filter(e => e.agent_id === options.agent_id);
    if (options.event_type) results = results.filter(e => e.event_type === options.event_type);
    if (options.task_id) results = results.filter(e => e.task_id === options.task_id);
    const limit = parseInt(options.limit || 50, 10);
    const offset = parseInt(options.offset || 0, 10);
    return results.slice(offset, offset + limit);
  }

  async savePing(pingData) {
    const ping = {
      id: pingData.id || `ping_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      workspace_id: pingData.workspace_id || 'default',
      agent_name: pingData.agent_name || pingData.agent_id || 'unnamed-agent',
      task_id: pingData.task_id || `task_${Date.now()}`,
      status: pingData.status || 'RUNNING',
      model: pingData.model || 'gpt-4o',
      prompt_tokens: parseInt(pingData.prompt_tokens || 0, 10),
      completion_tokens: parseInt(pingData.completion_tokens || 0, 10),
      usd_cost: parseFloat(pingData.usd_cost || pingData.total_cost_usd || 0),
      latency_ms: parseInt(pingData.latency_ms || 0, 10),
      created_at: pingData.created_at || new Date().toISOString()
    };
    this.pings.unshift(ping);
    if (this.pings.length > this.maxItems) {
      this.pings.pop();
    }
    return ping;
  }

  async getPings(options = {}) {
    let results = [...this.pings];
    if (options.workspace_id) results = results.filter(p => p.workspace_id === options.workspace_id);
    if (options.agent_name) results = results.filter(p => p.agent_name === options.agent_name);
    if (options.task_id) results = results.filter(p => p.task_id === options.task_id);
    const limit = parseInt(options.limit || 50, 10);
    const offset = parseInt(options.offset || 0, 10);
    return results.slice(offset, offset + limit);
  }

  async saveGuardrailViolation(violationData) {
    const violation = {
      id: violationData.id || `viol_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      workspace_id: violationData.workspace_id || 'default',
      agent_name: violationData.agent_name || 'unnamed-agent',
      task_id: violationData.task_id || 'unknown_task',
      violation_type: violationData.violation_type || 'BUDGET_EXCEEDED',
      action_taken: violationData.action_taken || 'WARN',
      details: violationData.details || {},
      created_at: violationData.created_at || new Date().toISOString()
    };
    this.guardrailViolations.unshift(violation);
    if (this.guardrailViolations.length > this.maxItems) {
      this.guardrailViolations.pop();
    }
    return violation;
  }

  async getGuardrailViolations(options = {}) {
    let results = [...this.guardrailViolations];
    if (options.workspace_id) results = results.filter(v => v.workspace_id === options.workspace_id);
    if (options.task_id) results = results.filter(v => v.task_id === options.task_id);
    const limit = parseInt(options.limit || 50, 10);
    const offset = parseInt(options.offset || 0, 10);
    return results.slice(offset, offset + limit);
  }

  async recordAuditLog(logData) {
    const entry = {
      id: logData.id || `audit_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      workspace_id: logData.workspace_id || 'default',
      event_type: logData.event_type || 'SYSTEM_AUDIT',
      agent_id: logData.agent_id || 'system',
      severity: logData.severity || 'INFO',
      payload: logData.payload || {},
      created_at: logData.created_at || new Date().toISOString()
    };
    this.auditLogs.unshift(entry);
    if (this.auditLogs.length > this.maxItems) {
      this.auditLogs.pop();
    }
    return entry;
  }

  async getAuditLogs(options = {}) {
    let results = [...this.auditLogs];
    if (options.workspace_id) results = results.filter(a => a.workspace_id === options.workspace_id);
    if (options.agent_id) results = results.filter(a => a.agent_id === options.agent_id);
    const limit = parseInt(options.limit || 50, 10);
    const offset = parseInt(options.offset || 0, 10);
    return results.slice(offset, offset + limit);
  }

  async getAnalytics(options = {}) {
    let pings = [...this.pings];
    let events = [...this.telemetryEvents];
    if (options.workspace_id) {
      pings = pings.filter(p => p.workspace_id === options.workspace_id);
      events = events.filter(e => e.workspace_id === options.workspace_id);
    }
    let totalPromptTokens = 0;
    let totalCompletionTokens = 0;
    let totalCostUsd = 0;
    for (const p of pings) {
      totalPromptTokens += p.prompt_tokens || 0;
      totalCompletionTokens += p.completion_tokens || 0;
      totalCostUsd += p.usd_cost || 0;
    }
    return {
      workspace_id: options.workspace_id || 'all',
      total_pings: pings.length,
      total_events: events.length,
      tokens: {
        prompt_tokens: totalPromptTokens,
        completion_tokens: totalCompletionTokens,
        total_tokens: totalPromptTokens + totalCompletionTokens
      },
      cost: {
        total_cost_usd: Math.round(totalCostUsd * 100000) / 100000
      }
    };
  }
}

/**
 * 3. PostgresDriver Implementation
 */
class PostgresDriver extends DatabaseDriver {
  constructor(options = {}) {
    super('postgres');
    this.connectionString = options.connectionString || config.postgres.connectionString;
    this.memoryFallback = new MemoryDriver(options);
  }

  async init() {
    await this.memoryFallback.init();
    try {
      if (postgresDb.pool) {
        await postgresDb.query('SELECT 1');
        this.isInitialized = true;
        console.log('[DatabaseDriver:Postgres] Connected to PostgreSQL pool.');
      } else {
        this.isInitialized = true;
        console.warn('[DatabaseDriver:Postgres] Pool uninitialized, using fallback driver.');
      }
    } catch (err) {
      this.isInitialized = true;
      console.warn('[DatabaseDriver:Postgres] Connection check failed, using fallback driver:', err.message);
    }
    return this;
  }

  async close() {
    this.isInitialized = false;
    await this.memoryFallback.close();
    return true;
  }

  async isHealthy() {
    try {
      if (postgresDb.pool) {
        await postgresDb.query('SELECT 1');
        return true;
      }
    } catch (err) {
      // In dev/test without active PG DB, driver falls back to in-memory fallback
    }
    return this.isInitialized;
  }

  async query(sql, params = []) {
    if (postgresDb.pool) {
      return postgresDb.query(sql, params);
    }
    return this.memoryFallback.query(sql, params);
  }

  async saveTelemetryEvent(eventData) {
    if (postgresDb.pool) {
      try {
        const sql = `
          INSERT INTO telemetry_events (event_id, workspace_id, agent_id, event_type, task_id, payload, created_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
          RETURNING *;
        `;
        const params = [
          eventData.event_id || `evt_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
          eventData.workspace_id || 'default',
          eventData.agent_id || eventData.agent_name || 'unnamed-agent',
          eventData.event_type || 'TOKEN_STREAM',
          eventData.task_id || null,
          JSON.stringify(eventData.payload || eventData.metrics || {}),
          eventData.created_at || new Date().toISOString()
        ];
        const res = await postgresDb.query(sql, params);
        if (res.rows && res.rows[0]) return res.rows[0];
      } catch (err) {
        console.warn('[PostgresDriver] saveTelemetryEvent error, falling back:', err.message);
      }
    }
    return this.memoryFallback.saveTelemetryEvent(eventData);
  }

  async getTelemetryEvents(options = {}) {
    if (postgresDb.pool) {
      try {
        const sql = `SELECT * FROM telemetry_events WHERE workspace_id = $1 ORDER BY created_at DESC LIMIT $2`;
        const res = await postgresDb.query(sql, [options.workspace_id || 'default', options.limit || 50]);
        if (res.rows) return res.rows;
      } catch (err) {
        console.warn('[PostgresDriver] getTelemetryEvents error, falling back:', err.message);
      }
    }
    return this.memoryFallback.getTelemetryEvents(options);
  }

  async savePing(pingData) {
    return this.memoryFallback.savePing(pingData);
  }

  async getPings(options = {}) {
    return this.memoryFallback.getPings(options);
  }

  async saveGuardrailViolation(violationData) {
    return this.memoryFallback.saveGuardrailViolation(violationData);
  }

  async getGuardrailViolations(options = {}) {
    return this.memoryFallback.getGuardrailViolations(options);
  }

  async recordAuditLog(logData) {
    return this.memoryFallback.recordAuditLog(logData);
  }

  async getAuditLogs(options = {}) {
    return this.memoryFallback.getAuditLogs(options);
  }

  async getAnalytics(options = {}) {
    return this.memoryFallback.getAnalytics(options);
  }
}

/**
 * 4. DatabaseFactory Implementation
 */
class DatabaseFactory {
  constructor() {
    this.drivers = new Map();
    this.registerDriver('memory', MemoryDriver);
    this.registerDriver('postgres', PostgresDriver);
    this.instances = new Map();
  }

  registerDriver(name, driverClass) {
    this.drivers.set(name.toLowerCase(), driverClass);
  }

  createDriver(driverType = 'memory', options = {}) {
    const type = (driverType || 'memory').toLowerCase();
    const DriverClass = this.drivers.get(type) || MemoryDriver;
    const instance = new DriverClass(options);
    this.instances.set(`${type}_${Date.now()}`, instance);
    return instance;
  }

  getDriver(driverType = 'memory', options = {}) {
    const type = (driverType || 'memory').toLowerCase();
    if (!this.instances.has(type)) {
      const instance = this.createDriver(type, options);
      this.instances.set(type, instance);
    }
    return this.instances.get(type);
  }

  getDefaultDriver() {
    const defaultEngine = process.env.STORAGE_ENGINE || config.storageEngine || 'memory';
    return this.getDriver(defaultEngine);
  }

  getRegisteredDrivers() {
    return Array.from(this.drivers.keys());
  }
}

const databaseFactory = new DatabaseFactory();

module.exports = {
  DatabaseDriver,
  MemoryDriver,
  PostgresDriver,
  DatabaseFactory: databaseFactory,
  DatabaseFactoryClass: DatabaseFactory
};
