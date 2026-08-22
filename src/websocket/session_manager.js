class TelemetrySessionManager {
  constructor() {
    // Map<wsSessionId, SessionObject>
    this.sessions = new Map();
    // Map<workspaceId, Set<wsSessionId>>
    this.workspaceSubscriptions = new Map();
  }

  /**
   * Registers a new client WebSocket session
   */
  registerSession(ws, options = {}) {
    const sessionId = options.sessionId || `sess_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const workspaceId = options.workspaceId || 'default';
    const traceparent = options.traceparent || null;
    const traceId = options.traceId || (traceparent ? traceparent.split('-')[1] : null);
    
    const session = {
      id: sessionId,
      ws,
      workspaceId,
      agentId: options.agentId || null,
      traceparent: traceparent,
      traceId: traceId,
      eventTypes: new Set(options.eventTypes || ['HEARTBEAT', 'TOKEN_STREAM', 'GUARDRAIL_ALERT', 'LOG_STREAM', 'MODEL_FALLBACK', 'OTLP_TRACE_SPAN']),
      minSeverity: options.minSeverity || 'INFO',
      connectedAt: new Date().toISOString(),
      lastPingAt: Date.now(),
      messagesSent: 0,
      bytesSent: 0
    };

    this.sessions.set(sessionId, session);

    if (!this.workspaceSubscriptions.has(workspaceId)) {
      this.workspaceSubscriptions.set(workspaceId, new Set());
    }
    this.workspaceSubscriptions.get(workspaceId).add(sessionId);

    return session;
  }

  /**
   * Removes a session
   */
  unregisterSession(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    const { workspaceId } = session;
    if (this.workspaceSubscriptions.has(workspaceId)) {
      const set = this.workspaceSubscriptions.get(workspaceId);
      set.delete(sessionId);
      if (set.size === 0) {
        this.workspaceSubscriptions.delete(workspaceId);
      }
    }

    this.sessions.delete(sessionId);
  }

  /**
   * Updates last ping timestamp for heartbeat timeout checks
   */
  touchSession(sessionId) {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.lastPingAt = Date.now();
    }
  }

  /**
   * Finds sessions matching workspace and optional filters
   */
  getMatchingSessions(workspaceId, eventData = {}) {
    const sessionIds = this.workspaceSubscriptions.get(workspaceId);
    if (!sessionIds || sessionIds.size === 0) return [];

    const matches = [];
    const eventType = eventData.event_type || 'HEARTBEAT';
    const targetAgentId = eventData.agent_id;
    const targetTraceId = eventData.trace_id || (eventData.traceparent ? eventData.traceparent.split('-')[1] : null);

    for (const sessionId of sessionIds) {
      const session = this.sessions.get(sessionId);
      if (!session) continue;

      // Filter check: Event Type
      if (session.eventTypes.size > 0 && !session.eventTypes.has(eventType)) {
        continue;
      }

      // Filter check: Target Agent ID
      if (session.agentId && targetAgentId && session.agentId !== targetAgentId) {
        continue;
      }

      // Filter check: Target Trace ID if specified on session
      if (session.traceId && targetTraceId && session.traceId !== targetTraceId) {
        continue;
      }

      matches.push(session);
    }

    return matches;
  }

  /**
   * Returns aggregated connection statistics across workspaces
   */
  getStats() {
    const workspaceStats = {};
    for (const [wsId, set] of this.workspaceSubscriptions.entries()) {
      workspaceStats[wsId] = set.size;
    }

    return {
      totalActiveSessions: this.sessions.size,
      activeWorkspacesCount: this.workspaceSubscriptions.size,
      workspaceSessions: workspaceStats
    };
  }
}

module.exports = new TelemetrySessionManager();
