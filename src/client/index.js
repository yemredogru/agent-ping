const EventEmitter = require('events');
const http = require('http');
const https = require('https');
const { URL } = require('url');
const AgentPingWebSocketClient = require('./websocket_client');

/**
 * AgentPing Unified Node.js / TypeScript SDK Client
 * Supports HTTP Telemetry Ingestion & Real-Time WebSocket Streaming.
 */
class AgentPingClient extends EventEmitter {
  /**
   * @param {object} options
   * @param {string} [options.baseUrl] - e.g. "http://localhost:3000"
   * @param {string} [options.serverUrl] - Alias for baseUrl
   * @param {string} [options.workspaceId] - Workspace ID, default "default"
   * @param {string} [options.apiKey] - Optional API Key
   * @param {string} [options.agentId] - Optional Default Agent ID
   */
  constructor(options = {}) {
    super();
    const rawUrl = options.baseUrl || options.serverUrl || 'http://localhost:3000';
    this.baseUrl = rawUrl.replace(/\/$/, '');
    this.workspaceId = options.workspaceId || 'default';
    this.apiKey = options.apiKey || null;
    this.agentId = options.agentId || null;
    this.wsClient = null;
  }

  /**
   * Helper function for HTTP requests without external dependencies
   * @private
   */
  _request(method, path, body = null, headers = {}) {
    return new Promise((resolve, reject) => {
      const fullUrl = `${this.baseUrl}${path}`;
      const parsedUrl = new URL(fullUrl);
      const isHttps = parsedUrl.protocol === 'https:';
      const transport = isHttps ? https : http;

      const reqHeaders = {
        'Content-Type': 'application/json',
        'X-Workspace-Id': this.workspaceId,
        ...headers
      };

      if (this.apiKey) {
        reqHeaders['Authorization'] = `Bearer ${this.apiKey}`;
      }

      let payload = null;
      if (body) {
        payload = JSON.stringify(body);
        reqHeaders['Content-Length'] = Buffer.byteLength(payload);
      }

      const reqOptions = {
        hostname: parsedUrl.hostname,
        port: parsedUrl.port || (isHttps ? 443 : 80),
        path: parsedUrl.pathname + parsedUrl.search,
        method: method.toUpperCase(),
        headers: reqHeaders
      };

      const req = transport.request(reqOptions, (res) => {
        let responseData = '';
        res.on('data', chunk => { responseData += chunk; });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(responseData);
            if (res.statusCode >= 200 && res.statusCode < 300) {
              resolve(parsed);
            } else {
              const err = new Error(parsed.message || `HTTP ${res.statusCode} Error`);
              err.statusCode = res.statusCode;
              err.response = parsed;
              reject(err);
            }
          } catch (e) {
            if (res.statusCode >= 200 && res.statusCode < 300) {
              resolve({ raw: responseData });
            } else {
              reject(new Error(`HTTP ${res.statusCode}: ${responseData}`));
            }
          }
        });
      });

      req.on('error', (err) => {
        reject(new Error(`Network error connecting to ${fullUrl}: ${err.message}`));
      });

      if (payload) {
        req.write(payload);
      }
      req.end();
    });
  }

  /**
   * Sends a synchronous/asynchronous telemetry ping via HTTP POST
   * @param {object} pingData
   */
  async sendPing(pingData = {}) {
    const payload = {
      workspace_id: pingData.workspace_id || this.workspaceId,
      agent_name: pingData.agent_name || pingData.agent_id || this.agentId || 'unnamed-agent',
      task_id: pingData.task_id || `task_${Date.now()}`,
      status: pingData.status || 'RUNNING',
      model: pingData.model || 'gpt-4o',
      prompt_tokens: pingData.prompt_tokens || 0,
      completion_tokens: pingData.completion_tokens || 0,
      output_snippet: pingData.output_snippet || null,
      latency_ms: pingData.latency_ms || 0,
      ...pingData
    };

    return this._request('POST', '/api/v1/log/ping', payload);
  }

  /**
   * Broadcasts a custom event via HTTP POST
   * @param {object} eventData
   */
  async broadcast(eventData = {}) {
    const payload = {
      workspace_id: eventData.workspace_id || this.workspaceId,
      event_type: eventData.event_type || 'LOG_STREAM',
      message: eventData.message || 'Custom Telemetry Signal',
      agent_id: eventData.agent_id || this.agentId || 'system',
      data: eventData.data || eventData.payload || {}
    };

    return this._request('POST', '/api/v1/telemetry/broadcast', payload);
  }

  /**
   * Fetches telemetry stream statistics
   */
  async getStreamStats() {
    return this._request('GET', '/api/v1/telemetry/stream/stats');
  }

  /**
   * Health check endpoint
   */
  async getHealth() {
    return this._request('GET', '/api/health');
  }

  /**
   * Fetches stored telemetry events
   */
  async getEvents(options = {}) {
    const params = new URLSearchParams(options).toString();
    const queryStr = params ? `?${params}` : '';
    return this._request('GET', `/api/v1/telemetry/events${queryStr}`);
  }

  /**
   * Fetches stored telemetry pings
   */
  async getPings(options = {}) {
    const params = new URLSearchParams(options).toString();
    const queryStr = params ? `?${params}` : '';
    return this._request('GET', `/api/v1/telemetry/pings${queryStr}`);
  }

  /**
   * Connects to the real-time WebSocket telemetry stream
   * @param {object} [wsOptions]
   */
  connectWebSocket(wsOptions = {}) {
    if (this.wsClient) {
      this.wsClient.disconnect();
    }

    const wsServerUrl = (wsOptions.serverUrl || this.baseUrl).replace(/^http/, 'ws');
    this.wsClient = new AgentPingWebSocketClient({
      serverUrl: wsServerUrl,
      workspaceId: wsOptions.workspaceId || this.workspaceId,
      agentId: wsOptions.agentId || this.agentId,
      eventTypes: wsOptions.eventTypes,
      autoReconnect: wsOptions.autoReconnect
    });

    // Forward events to AgentPingClient listeners
    this.wsClient.on('connected', data => this.emit('ws:connected', data));
    this.wsClient.on('disconnected', data => this.emit('ws:disconnected', data));
    this.wsClient.on('ack', frame => this.emit('ack', frame));
    this.wsClient.on('telemetry', frame => this.emit('telemetry', frame));
    this.wsClient.on('token_stream', frame => this.emit('token_stream', frame));
    this.wsClient.on('guardrail_alert', frame => this.emit('guardrail_alert', frame));
    this.wsClient.on('log_stream', frame => this.emit('log_stream', frame));
    this.wsClient.on('error', err => this.emit('error', err));

    this.wsClient.connect();
    return this.wsClient;
  }

  /**
   * Updates filters on active WebSocket stream connection
   */
  updateWebSocketFilters(filters = {}) {
    if (this.wsClient) {
      this.wsClient.updateFilters(filters);
    }
  }

  /**
   * Disconnects the WebSocket stream connection
   */
  disconnectWebSocket() {
    if (this.wsClient) {
      this.wsClient.disconnect();
      this.wsClient = null;
    }
  }

  /**
   * Registers or updates a consensus cluster node (v2.5.0)
   */
  async registerConsensusNode(nodeData = {}) {
    return this._request('POST', '/api/v1/consensus/nodes', nodeData);
  }

  /**
   * Fetches consensus cluster node status (v2.5.0)
   */
  async getConsensusNodes(query = {}) {
    const params = new URLSearchParams(query).toString();
    const path = `/api/v1/consensus/nodes${params ? '?' + params : ''}`;
    return this._request('GET', path);
  }

  /**
   * Renews or updates a Raft leader lease (v2.5.0)
   */
  async renewRaftLease(leaseData = {}) {
    return this._request('POST', '/api/v1/consensus/raft/leases', leaseData);
  }

  /**
   * Verifies a zero-knowledge trace proof (v2.5.0)
   */
  async verifyZkTraceProof(traceId, proofData = {}) {
    return this._request('POST', '/api/v1/consensus/zk/verify', { trace_id: traceId, ...proofData });
  }

  /**
   * Saves a cross-agent semantic memory node (v2.6.0)
   */
  async saveSemanticMemoryNode(nodeData = {}) {
    return this._request('POST', '/api/v1/semantic/nodes', nodeData);
  }

  /**
   * Fetches semantic memory nodes (v2.6.0)
   */
  async getSemanticMemoryNodes(query = {}) {
    const params = new URLSearchParams(query).toString();
    const path = `/api/v1/semantic/nodes${params ? '?' + params : ''}`;
    return this._request('GET', path);
  }

  /**
   * Performs semantic memory vector search (v2.6.0)
   */
  async searchSemanticMemoryNodes(searchData = {}) {
    return this._request('POST', '/api/v1/semantic/search', searchData);
  }

  /**
   * Saves a vector indexing storage pool (v2.6.0)
   */
  async saveSemanticVectorPool(poolData = {}) {
    return this._request('POST', '/api/v1/semantic/pools', poolData);
  }

  /**
   * Fetches vector indexing storage pools (v2.6.0)
   */
  async getSemanticVectorPools(query = {}) {
    const params = new URLSearchParams(query).toString();
    const path = `/api/v1/semantic/pools${params ? '?' + params : ''}`;
    return this._request('GET', path);
  }

  /**
   * Saves a cross-agent semantic mesh route (v2.6.0)
   */
  async saveSemanticMeshRoute(routeData = {}) {
    return this._request('POST', '/api/v1/semantic/routes', routeData);
  }

  /**
   * Fetches cross-agent semantic mesh routes (v2.6.0)
   */
  async getSemanticMeshRoutes(query = {}) {
    const params = new URLSearchParams(query).toString();
    const path = `/api/v1/semantic/routes${params ? '?' + params : ''}`;
    return this._request('GET', path);
  }

  /**
   * Registers an autonomous stage-based telemetry event pipeline (v2.7.0)
   */
  async registerTelemetryPipeline(pipelineData = {}) {
    return this._request('POST', '/api/v1/pipelines', pipelineData);
  }

  /**
   * Fetches telemetry event pipelines (v2.7.0)
   */
  async getTelemetryPipelines(query = {}) {
    const params = new URLSearchParams(query).toString();
    const path = `/api/v1/pipelines${params ? '?' + params : ''}`;
    return this._request('GET', path);
  }

  /**
   * Registers a swarm auto-scaling policy (v2.7.0)
   */
  async registerSwarmAutoscalePolicy(policyData = {}) {
    return this._request('POST', '/api/v1/autoscale/policies', policyData);
  }

  /**
   * Fetches swarm auto-scaling policies (v2.7.0)
   */
  async getSwarmAutoscalePolicies(query = {}) {
    const params = new URLSearchParams(query).toString();
    const path = `/api/v1/autoscale/policies${params ? '?' + params : ''}`;
    return this._request('GET', path);
  }

  /**
   * Dispatches a telemetry pipeline stage (v2.7.0)
   */
  async dispatchTelemetryPipelineStage(dispatchData = {}) {
    return this._request('POST', '/api/v1/pipelines/dispatch', dispatchData);
  }

  /**
   * Starts a recorded telemetry stream playback session (v2.8.0)
   */
  async startTelemetryReplay(replayData = {}) {
    return this._request('POST', '/api/v1/telemetry/replays', replayData);
  }

  /**
   * Fetches telemetry stream replay sessions (v2.8.0)
   */
  async getTelemetryReplays(query = {}) {
    const params = new URLSearchParams(query).toString();
    const path = `/api/v1/telemetry/replays${params ? '?' + params : ''}`;
    return this._request('GET', path);
  }

  /**
   * Registers a synthetic agent health probe (v2.8.0)
   */
  async registerSyntheticProbe(probeData = {}) {
    return this._request('POST', '/api/v1/synthetic/probes', probeData);
  }

  /**
   * Fetches synthetic agent health probes (v2.8.0)
   */
  async getSyntheticProbes(query = {}) {
    const params = new URLSearchParams(query).toString();
    const path = `/api/v1/synthetic/probes${params ? '?' + params : ''}`;
    return this._request('GET', path);
  }

  /**
   * Executes a synthetic agent health probe (v2.8.0)
   */
  async executeSyntheticProbe(probeData = {}) {
    return this._request('POST', '/api/v1/synthetic/probes/execute', probeData);
  }

  /**
   * Registers an anomaly threshold-breach remediation policy (v2.8.0)
   */
  async registerAnomalyRemediationPolicy(policyData = {}) {
    return this._request('POST', '/api/v1/anomalies/remediation-policies', policyData);
  }

  /**
   * Fetches anomaly remediation policies (v2.8.0)
   */
  async getAnomalyRemediationPolicies(query = {}) {
    const params = new URLSearchParams(query).toString();
    const path = `/api/v1/anomalies/remediation-policies${params ? '?' + params : ''}`;
    return this._request('GET', path);
  }

  /**
   * Triggers an anomaly remediation action (v2.8.0)
   */
  async triggerAnomalyRemediation(triggerData = {}) {
    return this._request('POST', '/api/v1/anomalies/remediation-policies/trigger', triggerData);
  }

  /**
   * Multi-Agent Consensus Mesh Sync (v3.1.0)
   */
  async syncConsensusMesh(syncData = {}) {
    return this._request('POST', '/api/v1/consensus/mesh/sync', syncData);
  }

  /**
   * Fetches Consensus Mesh Syncs (v3.1.0)
   */
  async getConsensusMeshSyncs(query = {}) {
    const params = new URLSearchParams(query).toString();
    const path = `/api/v1/consensus/mesh/sync${params ? '?' + params : ''}`;
    return this._request('GET', path);
  }

  /**
   * Saves a Dynamic Provider Routing Matrix Rule (v3.1.0)
   */
  async saveRoutingMatrixRule(ruleData = {}) {
    return this._request('POST', '/api/v1/routing/matrix', ruleData);
  }

  /**
   * Fetches Dynamic Provider Routing Matrix Rules (v3.1.0)
   */
  async getRoutingMatrixRules(query = {}) {
    const params = new URLSearchParams(query).toString();
    const path = `/api/v1/routing/matrix${params ? '?' + params : ''}`;
    return this._request('GET', path);
  }

  /**
   * Evaluates Dynamic Provider Routing Matrix (v3.1.0)
   */
  async evaluateRoutingMatrix(criteria = {}) {
    return this._request('POST', '/api/v1/routing/evaluate', criteria);
  }

  /**
   * Executes Sub-Second Agent Hot-Swapping (v3.1.0)
   */
  async executeAgentHotSwap(swapParams = {}) {
    return this._request('POST', '/api/v1/hotswap/execute', swapParams);
  }

  /**
   * Fetches Agent Hot-Swap Records (v3.1.0)
   */
  async getAgentHotSwapRecords(query = {}) {
    const params = new URLSearchParams(query).toString();
    const path = `/api/v1/hotswap/swaps${params ? '?' + params : ''}`;
    return this._request('GET', path);
  }
  /**
   * Multi-Cluster Edge Mesh Federation Node Registration (v3.6.0)
   */
  async registerEdgeMeshNode(nodeData = {}) {
    return this._request('POST', '/api/v1/edge-mesh/nodes', nodeData);
  }

  async getEdgeMeshNodes(query = {}) {
    const params = new URLSearchParams(query).toString();
    return this._request('GET', `/api/v1/edge-mesh/nodes${params ? '?' + params : ''}`);
  }

  async recordEdgeMeshSync(syncData = {}) {
    return this._request('POST', '/api/v1/edge-mesh/sync', syncData);
  }

  async getEdgeMeshStats(query = {}) {
    const params = new URLSearchParams(query).toString();
    return this._request('GET', `/api/v1/edge-mesh/stats${params ? '?' + params : ''}`);
  }

  /**
   * Distributed Trace Collector Span Ingestion & Tree (v3.6.0)
   */
  async ingestCollectorSpan(spanData = {}) {
    return this._request('POST', '/api/v1/trace-collector/spans', spanData);
  }

  async getCollectorSpans(query = {}) {
    const params = new URLSearchParams(query).toString();
    return this._request('GET', `/api/v1/trace-collector/spans${params ? '?' + params : ''}`);
  }

  async recordTraceAggregation(aggData = {}) {
    return this._request('POST', '/api/v1/trace-collector/aggregate', aggData);
  }

  async getDistributedTraceTree(traceId) {
    return this._request('GET', `/api/v1/trace-collector/tree/${traceId}`);
  }

  /**
   * Multi-Agent Health Consensus Quorum (v3.6.0)
   */
  async submitHealthConsensusVote(voteData = {}) {
    return this._request('POST', '/api/v1/health-consensus/votes', voteData);
  }

  async getHealthConsensusVotes(query = {}) {
    const params = new URLSearchParams(query).toString();
    return this._request('GET', `/api/v1/health-consensus/votes${params ? '?' + params : ''}`);
  }

  async evaluateHealthConsensusQuorum(targetNodeId) {
    return this._request('POST', '/api/v1/health-consensus/evaluate', { target_node_id: targetNodeId });
  }

  /**
   * Swarm Intelligence & Mesh Optimizer Operations (v3.7.0)
   */
  async synthesizePipeline(pipelineData = {}) {
    return this._request('POST', '/api/v1/pipeline/synthesize', pipelineData);
  }

  async getPipeline(pipelineId) {
    return this._request('GET', `/api/v1/pipeline/${pipelineId}`);
  }

  async getPipelineStats() {
    return this._request('GET', '/api/v1/pipeline/stats');
  }

  async optimizeMesh(meshData = {}) {
    return this._request('POST', '/api/v1/mesh/optimize', meshData);
  }

  async getOptimizationLog() {
    return this._request('GET', '/api/v1/mesh/optimization-log');
  }

  async attestCapability(attestationData = {}) {
    return this._request('POST', '/api/v1/swarm/capabilities/attest', attestationData);
  }

  async getCapabilityMatrix() {
    return this._request('GET', '/api/v1/swarm/capabilities/matrix');
  }

}

/**
 * Client factory function
 */
function createClient(options = {}) {
  return new AgentPingClient(options);
}

module.exports = {
  AgentPingClient,
  AgentPingWebSocketClient,
  createClient
};
