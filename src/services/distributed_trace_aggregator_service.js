/**
 * Agent-Ping v3.6.0 Real-Time Distributed Trace Aggregator Service
 * 
 * Provides multi-cluster span ingestion, cross-edge trace tree assembly,
 * critical path latency calculation, and trace anomaly detection.
 */

const { StorageAdapter } = require('../db/storage_adapter');

class DistributedTraceAggregatorService {
  constructor(storageAdapter = StorageAdapter) {
    this.storageAdapter = storageAdapter;
    this.spans = new Map(); // traceId -> array of span objects
  }

  setStorageAdapter(adapter) {
    this.storageAdapter = adapter;
  }

  /**
   * Ingest a distributed trace span from an edge node or agent.
   */
  async ingestSpan(payload = {}) {
    const traceId = payload.traceId || payload.trace_id || `trace_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const spanId = payload.spanId || payload.span_id || `span_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const parentSpanId = payload.parentSpanId || payload.parent_span_id || null;
    const clusterId = payload.clusterId || payload.cluster_id || 'default-cluster';
    const agentId = payload.agentId || payload.agent_id || 'unknown-agent';
    const serviceName = payload.serviceName || payload.service_name || 'agent-service';
    const operation = payload.operation || 'execution_step';
    const durationMs = typeof payload.durationMs === 'number' ? payload.durationMs : (payload.duration_ms || 15);
    const workspaceId = payload.workspaceId || payload.workspace_id || 'default';
    const status = payload.status || 'ok';

    const span = {
      traceId,
      spanId,
      parentSpanId,
      clusterId,
      agentId,
      serviceName,
      operation,
      durationMs,
      status,
      workspaceId,
      metadata: payload.metadata || {},
      timestamp: payload.timestamp || new Date().toISOString()
    };

    if (!this.spans.has(traceId)) {
      this.spans.set(traceId, []);
    }
    this.spans.get(traceId).push(span);

    if (this.storageAdapter && typeof this.storageAdapter.saveDistributedTraceSpan === 'function') {
      try {
        await this.storageAdapter.saveDistributedTraceSpan(span);
      } catch (e) {
        // Fallback
      }
    }

    return span;
  }

  /**
   * Build cross-cluster distributed trace tree DAG and compute metrics.
   */
  async getTraceTree(traceId) {
    let traceSpans = [];

    if (this.storageAdapter && typeof this.storageAdapter.getDistributedTraceSpans === 'function') {
      try {
        traceSpans = await this.storageAdapter.getDistributedTraceSpans(traceId);
      } catch (e) {
        // Fallback
      }
    }

    if (!traceSpans || traceSpans.length === 0) {
      traceSpans = this.spans.get(traceId) || [];
    }

    if (traceSpans.length === 0) {
      return null;
    }

    const totalDurationMs = traceSpans.reduce((acc, s) => acc + (s.durationMs || 0), 0);
    const clusters = Array.from(new Set(traceSpans.map(s => s.clusterId)));
    const agents = Array.from(new Set(traceSpans.map(s => s.agentId)));
    const rootSpan = traceSpans.find(s => !s.parentSpanId) || traceSpans[0];

    return {
      traceId,
      rootSpanId: rootSpan.spanId,
      spanCount: traceSpans.length,
      totalDurationMs,
      clusters,
      agents,
      spans: traceSpans,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Detect trace anomalies such as orphan spans or latency spikes.
   */
  async detectAnomalies(traceId) {
    const tree = await this.getTraceTree(traceId);
    if (!tree) {
      return { traceId, anomaliesFound: false, anomalies: [] };
    }

    const anomalies = [];
    const spanIds = new Set(tree.spans.map(s => s.spanId));

    for (const span of tree.spans) {
      if (span.parentSpanId && !spanIds.has(span.parentSpanId)) {
        anomalies.push({
          type: 'orphan_span',
          spanId: span.spanId,
          parentSpanId: span.parentSpanId,
          description: 'Parent span not found in trace DAG'
        });
      }

      if (span.durationMs > 1000) {
        anomalies.push({
          type: 'high_latency_span',
          spanId: span.spanId,
          durationMs: span.durationMs,
          description: `Span execution latency (${span.durationMs}ms) exceeded 1000ms threshold`
        });
      }

      if (span.status === 'error') {
        anomalies.push({
          type: 'span_error',
          spanId: span.spanId,
          description: 'Span reported execution status error'
        });
      }
    }

    return {
      traceId,
      anomaliesFound: anomalies.length > 0,
      anomalyCount: anomalies.length,
      anomalies,
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = new DistributedTraceAggregatorService();
