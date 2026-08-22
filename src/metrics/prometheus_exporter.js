const sessionManager = require('../websocket/session_manager');

// In-memory metrics registries for Prometheus aggregation
const requestCounters = new Map(); // key -> count
const tokenCounters = new Map();   // key -> count
const costCounters = new Map();    // key -> usd_total
const latencyBuckets = [10, 50, 100, 250, 500, 1000, 2500, 5000, 10000];
const latencyCounts = new Map();   // bucketLe -> count

let latencySum = 0;
let latencyTotalCount = 0;

/**
 * Record metrics for a processed telemetry ping or OTLP span
 */
function recordMetrics(data) {
  const workspaceId = data.workspace_id || 'default';
  const agentId = data.agent_id || data.agent_name || 'unnamed';
  const status = data.status || 'RUNNING';
  const model = data.model || 'gpt-4o';
  const promptTokens = parseInt(data.prompt_tokens || 0, 10);
  const completionTokens = parseInt(data.completion_tokens || 0, 10);
  const costUsd = parseFloat(data.total_cost_usd || data.usd_cost || 0);
  const latencyMs = parseFloat(data.latency_ms || 0);

  // 1. Request total counter
  const reqKey = `workspace_id="${workspaceId}",agent_id="${agentId}",status="${status}",model="${model}"`;
  requestCounters.set(reqKey, (requestCounters.get(reqKey) || 0) + 1);

  // 2. Token counters
  if (promptTokens > 0) {
    const promptKey = `workspace_id="${workspaceId}",agent_id="${agentId}",model="${model}",token_type="prompt"`;
    tokenCounters.set(promptKey, (tokenCounters.get(promptKey) || 0) + promptTokens);
  }
  if (completionTokens > 0) {
    const compKey = `workspace_id="${workspaceId}",agent_id="${agentId}",model="${model}",token_type="completion"`;
    tokenCounters.set(compKey, (tokenCounters.get(compKey) || 0) + completionTokens);
  }

  // 3. Cost USD counter
  if (costUsd > 0) {
    const costKey = `workspace_id="${workspaceId}",agent_id="${agentId}",model="${model}"`;
    costCounters.set(costKey, (costCounters.get(costKey) || 0) + costUsd);
  }

  // 4. Latency buckets
  if (latencyMs > 0) {
    latencySum += latencyMs;
    latencyTotalCount += 1;
  }
  for (const le of latencyBuckets) {
    if (latencyMs <= le) {
      latencyCounts.set(le, (latencyCounts.get(le) || 0) + 1);
    }
  }
  latencyCounts.set('+Inf', (latencyCounts.get('+Inf') || 0) + 1);
}

/**
 * Generate Prometheus exposition format text
 */
function generatePrometheusMetrics() {
  const lines = [];
  const now = Date.now();

  lines.push('# HELP agent_ping_build_info Build and version metadata.');
  lines.push('# TYPE agent_ping_build_info gauge');
  lines.push('agent_ping_build_info{version="1.7.0",service="Agent-Ping"} 1');
  lines.push('');

  // Process Memory Gauges
  const mem = process.memoryUsage();
  lines.push('# HELP agent_ping_process_memory_bytes Process memory usage in bytes.');
  lines.push('# TYPE agent_ping_process_memory_bytes gauge');
  lines.push(`agent_ping_process_memory_bytes{type="rss"} ${mem.rss}`);
  lines.push(`agent_ping_process_memory_bytes{type="heap_used"} ${mem.heapUsed}`);
  lines.push(`agent_ping_process_memory_bytes{type="heap_total"} ${mem.heapTotal}`);
  lines.push('');

  // WebSocket Active Sessions Gauge
  lines.push('# HELP agent_ping_active_websocket_connections Active WebSocket connections per workspace.');
  lines.push('# TYPE agent_ping_active_websocket_connections gauge');
  const wsStats = sessionManager.getStats();
  if (wsStats && wsStats.workspaceSessions) {
    for (const [wsId, count] of Object.entries(wsStats.workspaceSessions)) {
      lines.push(`agent_ping_active_websocket_connections{workspace_id="${wsId}"} ${count}`);
    }
  }
  if (lines[lines.length - 1].startsWith('# TYPE')) {
    lines.push('agent_ping_active_websocket_connections{workspace_id="default"} 0');
  }
  lines.push('');

  // Request Counters
  lines.push('# HELP agent_ping_requests_total Total number of telemetry heartbeats and OTLP spans processed.');
  lines.push('# TYPE agent_ping_requests_total counter');
  if (requestCounters.size === 0) {
    lines.push('agent_ping_requests_total{workspace_id="default",agent_id="system",status="RUNNING",model="gpt-4o"} 0');
  } else {
    for (const [labels, val] of requestCounters.entries()) {
      lines.push(`agent_ping_requests_total{${labels}} ${val}`);
    }
  }
  lines.push('');

  // Token Counters
  lines.push('# HELP agent_ping_tokens_total Total tokens processed by workspace, agent, model, and token type.');
  lines.push('# TYPE agent_ping_tokens_total counter');
  if (tokenCounters.size === 0) {
    lines.push('agent_ping_tokens_total{workspace_id="default",agent_id="system",model="gpt-4o",token_type="prompt"} 0');
  } else {
    for (const [labels, val] of tokenCounters.entries()) {
      lines.push(`agent_ping_tokens_total{${labels}} ${val}`);
    }
  }
  lines.push('');

  // Cost Counters
  lines.push('# HELP agent_ping_usd_cost_total Total calculated token cost in USD.');
  lines.push('# TYPE agent_ping_usd_cost_total counter');
  if (costCounters.size === 0) {
    lines.push('agent_ping_usd_cost_total{workspace_id="default",agent_id="system",model="gpt-4o"} 0');
  } else {
    for (const [labels, val] of costCounters.entries()) {
      lines.push(`agent_ping_usd_cost_total{${labels}} ${val.toFixed(6)}`);
    }
  }
  lines.push('');

  // Latency Histogram
  lines.push('# HELP agent_ping_latency_ms Execution and LLM response latency in milliseconds.');
  lines.push('# TYPE agent_ping_latency_ms histogram');
  for (const le of latencyBuckets) {
    lines.push(`agent_ping_latency_ms_bucket{le="${le}"} ${latencyCounts.get(le) || 0}`);
  }
  lines.push(`agent_ping_latency_ms_bucket{le="+Inf"} ${latencyCounts.get('+Inf') || 0}`);
  lines.push(`agent_ping_latency_ms_sum ${latencySum.toFixed(2)}`);
  lines.push(`agent_ping_latency_ms_count ${latencyTotalCount}`);
  lines.push('');

  return lines.join('\n');
}

/**
 * Express handler for /metrics endpoint
 */
function handlePrometheusMetrics(req, res) {
  res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
  res.send(generatePrometheusMetrics());
}

module.exports = {
  recordMetrics,
  generatePrometheusMetrics,
  handlePrometheusMetrics
};
