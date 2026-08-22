const EventEmitter = require('events');
const WebSocket = require('ws');

class AgentPingWebSocketClient extends EventEmitter {
  /**
   * @param {object} options 
   * @param {string} options.serverUrl - e.g. "ws://localhost:3000"
   * @param {string} options.workspaceId - Workspace ID e.g. "ws_prod_01"
   * @param {string} [options.agentId] - Optional filter for specific agent
   * @param {string[]} [options.eventTypes] - List of event types to subscribe
   * @param {boolean} [options.autoReconnect=true]
   */
  constructor(options = {}) {
    super();
    this.serverUrl = options.serverUrl || 'ws://localhost:3000';
    this.workspaceId = options.workspaceId || 'default';
    this.agentId = options.agentId || null;
    this.eventTypes = options.eventTypes || ['HEARTBEAT', 'TOKEN_STREAM', 'GUARDRAIL_ALERT', 'LOG_STREAM'];
    this.autoReconnect = options.autoReconnect !== false;
    
    this.ws = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 10;
    this.reconnectDelayMs = 1000;
    this.pingTimer = null;
    this.isConnected = false;
  }

  connect() {
    let wsUrl = `${this.serverUrl}/ws/v1/telemetry?workspace_id=${encodeURIComponent(this.workspaceId)}`;
    if (this.agentId) wsUrl += `&agent_id=${encodeURIComponent(this.agentId)}`;
    if (this.eventTypes && this.eventTypes.length) wsUrl += `&event_types=${encodeURIComponent(this.eventTypes.join(','))}`;

    this.ws = new WebSocket(wsUrl);

    this.ws.on('open', () => {
      this.isConnected = true;
      this.reconnectAttempts = 0;
      this.emit('connected', { workspaceId: this.workspaceId });
      this._startHeartbeat();
    });

    this.ws.on('message', (data) => {
      try {
        const frame = JSON.parse(data.toString());
        this.emit('raw_frame', frame);

        if (frame.event_type === 'SYSTEM_ACK') {
          this.emit('ack', frame);
        } else if (frame.event_type === 'TOKEN_STREAM') {
          this.emit('token_stream', frame);
          this.emit('telemetry', frame);
        } else if (frame.event_type === 'GUARDRAIL_ALERT') {
          this.emit('guardrail_alert', frame);
          this.emit('telemetry', frame);
        } else if (frame.event_type === 'LOG_STREAM') {
          this.emit('log_stream', frame);
          this.emit('telemetry', frame);
        } else if (frame.event_type === 'PONG') {
          this.emit('pong', frame);
        }
      } catch (err) {
        this.emit('error', new Error(`Failed to parse frame: ${err.message}`));
      }
    });

    this.ws.on('close', (code, reason) => {
      this.isConnected = false;
      this._stopHeartbeat();
      this.emit('disconnected', { code, reason: reason.toString() });

      if (this.autoReconnect && this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        const backoff = Math.min(30000, this.reconnectDelayMs * Math.pow(2, this.reconnectAttempts - 1));
        console.log(`[AgentPing WS Client] Reconnecting in ${backoff}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);
        setTimeout(() => this.connect(), backoff);
      }
    });

    this.ws.on('error', (err) => {
      this.emit('error', err);
    });
  }

  updateFilters(filters = {}) {
    if (!this.isConnected || !this.ws) return;
    this.ws.send(JSON.stringify({
      action: 'UPDATE_FILTERS',
      agent_id: filters.agentId !== undefined ? filters.agentId : this.agentId,
      event_types: filters.eventTypes || this.eventTypes
    }));
  }

  ping() {
    if (this.isConnected && this.ws) {
      this.ws.send(JSON.stringify({ action: 'PING', timestamp: new Date().toISOString() }));
    }
  }

  _startHeartbeat() {
    this._stopHeartbeat();
    this.pingTimer = setInterval(() => this.ping(), 25000);
  }

  _stopHeartbeat() {
    if (this.pingTimer) clearInterval(this.pingTimer);
  }

  disconnect() {
    this.autoReconnect = false;
    this._stopHeartbeat();
    if (this.ws) this.ws.close();
  }
}

module.exports = AgentPingWebSocketClient;
