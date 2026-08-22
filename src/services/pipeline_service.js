const { StorageAdapter } = require('../db/storage_adapter');

class TelemetryPipelineService {
  constructor() {
    this.pipelineStages = new Map(); // workspace_id -> Array of stage objects
    this.pipelineStats = new Map(); // workspace_id -> stats object
  }

  _initWorkspaceStats(workspace_id) {
    if (!this.pipelineStats.has(workspace_id)) {
      this.pipelineStats.set(workspace_id, {
        total_events_ingested: 0,
        total_events_processed: 0,
        total_events_dropped: 0,
        total_latency_ms: 0,
        stage_metrics: {},
        last_event_at: null
      });
    }
    return this.pipelineStats.get(workspace_id);
  }

  _getDefaultStages() {
    return [
      {
        stage_id: 'stage_ingest',
        stage_name: 'Ingestion & Validation',
        stage_type: 'INGEST',
        priority: 1,
        enabled: true,
        handler: (evt) => {
          if (!evt.event_type) throw new Error('Missing event_type in payload');
          return evt;
        }
      },
      {
        stage_id: 'stage_filter',
        stage_name: 'Sanitization & Filtering',
        stage_type: 'FILTER',
        priority: 2,
        enabled: true,
        handler: (evt) => {
          if (evt.drop_event === true || (evt.payload && evt.payload.drop_event === true)) return null;
          return evt;
        }
      },
      {
        stage_id: 'stage_transform',
        stage_name: 'Payload Normalization & Enrichment',
        stage_type: 'TRANSFORM',
        priority: 3,
        enabled: true,
        handler: (evt) => {
          return {
            ...evt,
            normalized_at: new Date().toISOString(),
            tags: Array.isArray(evt.tags) ? evt.tags : []
          };
        }
      },
      {
        stage_id: 'stage_dispatch',
        stage_name: 'Event Bus Dispatcher',
        stage_type: 'DISPATCH',
        priority: 4,
        enabled: true,
        handler: (evt) => {
          return evt;
        }
      }
    ];
  }

  getStages(workspace_id = 'default') {
    if (!this.pipelineStages.has(workspace_id)) {
      this.pipelineStages.set(workspace_id, this._getDefaultStages());
    }
    return this.pipelineStages.get(workspace_id).sort((a, b) => a.priority - b.priority);
  }

  registerPipelineStage({
    workspace_id = 'default',
    stage_name,
    stage_type = 'TRANSFORM',
    priority = 10,
    config = {}
  }) {
    if (!stage_name) {
      throw new Error('stage_name is required');
    }

    const stages = this.getStages(workspace_id);
    const stage_id = `stage_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    const newStage = {
      stage_id,
      workspace_id,
      stage_name,
      stage_type,
      priority: Number(priority) || 10,
      config,
      enabled: true,
      handler: (evt) => evt
    };

    stages.push(newStage);
    this.pipelineStages.set(workspace_id, stages.sort((a, b) => a.priority - b.priority));

    if (StorageAdapter && typeof StorageAdapter.savePipelineStage === 'function') {
      StorageAdapter.savePipelineStage(newStage).catch(() => {});
    }

    return {
      status: 'SUCCESS',
      stage_id,
      workspace_id,
      stage_name,
      stage_type,
      priority: newStage.priority
    };
  }

  ingestPipelineEvent({
    workspace_id = 'default',
    event_type,
    payload = {},
    agent_id = 'unnamed-agent',
    tags = []
  }) {
    if (!event_type) {
      throw new Error('event_type is required');
    }

    const startTime = Date.now();
    const stats = this._initWorkspaceStats(workspace_id);
    stats.total_events_ingested++;

    const stages = this.getStages(workspace_id);
    let currentEvt = {
      event_id: `pipe_evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      workspace_id,
      event_type,
      agent_id,
      payload,
      tags: Array.isArray(tags) ? tags : [],
      ingested_at: new Date().toISOString()
    };

    const executedStages = [];
    let dropped = false;

    for (const stage of stages) {
      if (!stage.enabled) continue;

      const stageStart = Date.now();
      try {
        if (typeof stage.handler === 'function') {
          currentEvt = stage.handler(currentEvt);
        }
        const stageLatency = Date.now() - stageStart;
        executedStages.push({
          stage_id: stage.stage_id,
          stage_name: stage.stage_name,
          stage_type: stage.stage_type,
          latency_ms: stageLatency
        });

        if (!stats.stage_metrics[stage.stage_id]) {
          stats.stage_metrics[stage.stage_id] = { stage_name: stage.stage_name, processed: 0, total_latency_ms: 0 };
        }
        stats.stage_metrics[stage.stage_id].processed++;
        stats.stage_metrics[stage.stage_id].total_latency_ms += stageLatency;

        if (!currentEvt) {
          dropped = true;
          break;
        }
      } catch (err) {
        dropped = true;
        break;
      }
    }

    const totalLatency = Date.now() - startTime;
    stats.total_latency_ms += totalLatency;
    stats.last_event_at = new Date().toISOString();

    if (dropped) {
      stats.total_events_dropped++;
      return {
        status: 'DROPPED',
        workspace_id,
        event_type,
        processed_stages: executedStages,
        latency_ms: totalLatency
      };
    }

    stats.total_events_processed++;

    return {
      status: 'PROCESSED',
      event_id: currentEvt.event_id,
      workspace_id,
      event_type,
      agent_id,
      processed_stages: executedStages,
      total_stages: executedStages.length,
      latency_ms: totalLatency,
      timestamp: currentEvt.ingested_at
    };
  }

  getPipelineStats(workspace_id = 'default') {
    const stats = this._initWorkspaceStats(workspace_id);
    const stages = this.getStages(workspace_id);

    const avg_latency_ms = stats.total_events_ingested > 0
      ? Number((stats.total_latency_ms / stats.total_events_ingested).toFixed(2))
      : 0;

    return {
      workspace_id,
      total_events_ingested: stats.total_events_ingested,
      total_events_processed: stats.total_events_processed,
      total_events_dropped: stats.total_events_dropped,
      avg_latency_ms,
      active_stages_count: stages.length,
      last_event_at: stats.last_event_at,
      stages: stages.map(s => ({
        stage_id: s.stage_id,
        stage_name: s.stage_name,
        stage_type: s.stage_type,
        priority: s.priority,
        enabled: s.enabled
      }))
    };
  }
}

class SwarmAutoScaler {
  constructor() {
    this.policies = new Map(); // workspace_id -> policy
    this.workerAllocations = new Map(); // workspace_id -> worker state
  }

  _getPolicy(workspace_id) {
    if (!this.policies.has(workspace_id)) {
      this.policies.set(workspace_id, {
        policy_id: `pol_${workspace_id}`,
        workspace_id,
        min_workers: 2,
        max_workers: 50,
        target_events_per_sec: 1000.0,
        scale_up_threshold: 0.85,
        scale_down_threshold: 0.25,
        cooldown_ms: 30000,
        last_scaled_at: null
      });
    }
    return this.policies.get(workspace_id);
  }

  _getWorkerState(workspace_id) {
    if (!this.workerAllocations.has(workspace_id)) {
      const pol = this._getPolicy(workspace_id);
      this.workerAllocations.set(workspace_id, {
        current_workers: pol.min_workers,
        active_agents: 1,
        queue_depth: 0,
        events_per_sec: 250,
        last_evaluation: null
      });
    }
    return this.workerAllocations.get(workspace_id);
  }

  updatePolicy({
    workspace_id = 'default',
    min_workers,
    max_workers,
    target_events_per_sec,
    scale_up_threshold,
    scale_down_threshold,
    cooldown_ms
  }) {
    const pol = this._getPolicy(workspace_id);
    if (min_workers !== undefined) pol.min_workers = Math.max(1, Number(min_workers));
    if (max_workers !== undefined) pol.max_workers = Math.max(pol.min_workers, Number(max_workers));
    if (target_events_per_sec !== undefined) pol.target_events_per_sec = Math.max(1.0, Number(target_events_per_sec));
    if (scale_up_threshold !== undefined) pol.scale_up_threshold = Number(scale_up_threshold);
    if (scale_down_threshold !== undefined) pol.scale_down_threshold = Number(scale_down_threshold);
    if (cooldown_ms !== undefined) pol.cooldown_ms = Number(cooldown_ms);

    if (StorageAdapter && typeof StorageAdapter.saveAutoscalePolicy === 'function') {
      StorageAdapter.saveAutoscalePolicy(pol).catch(() => {});
    }

    return { status: 'SUCCESS', policy: pol };
  }

  evaluateSwarmAutoscale({
    workspace_id = 'default',
    current_workers,
    active_agents,
    queue_depth = 0,
    events_per_sec = 0,
    avg_latency_ms = 0
  }) {
    const pol = this._getPolicy(workspace_id);
    const state = this._getWorkerState(workspace_id);

    const activeWorkers = current_workers !== undefined ? Number(current_workers) : state.current_workers;
    const activeAgentCount = active_agents !== undefined ? Number(active_agents) : state.active_agents;

    const utilization = pol.target_events_per_sec > 0
      ? events_per_sec / (pol.target_events_per_sec * activeWorkers)
      : 0;

    let targetWorkers = activeWorkers;
    let action = 'MAINTAIN';
    let scalingReason = 'Workload within optimal capacity boundaries';

    const now = Date.now();
    const isCooldown = pol.last_scaled_at && (now - new Date(pol.last_scaled_at).getTime() < pol.cooldown_ms);

    if (!isCooldown) {
      if (utilization >= pol.scale_up_threshold || queue_depth > 100) {
        targetWorkers = Math.min(
          pol.max_workers,
          Math.max(activeWorkers + 1, Math.ceil(activeWorkers * (1 + (utilization - pol.scale_up_threshold) + 0.2)))
        );
        if (targetWorkers > activeWorkers) {
          action = 'SCALE_UP';
          scalingReason = `High utilization (${(utilization * 100).toFixed(1)}%) or queue depth (${queue_depth}) exceeded threshold`;
          pol.last_scaled_at = new Date().toISOString();
        }
      } else if (utilization <= pol.scale_down_threshold && activeWorkers > pol.min_workers && queue_depth < 10) {
        targetWorkers = Math.max(
          pol.min_workers,
          Math.floor(activeWorkers * 0.75)
        );
        if (targetWorkers < activeWorkers) {
          action = 'SCALE_DOWN';
          scalingReason = `Low utilization (${(utilization * 100).toFixed(1)}%) detected under idle load`;
          pol.last_scaled_at = new Date().toISOString();
        }
      }
    } else {
      action = 'COOLDOWN';
      scalingReason = `Autoscale cooldown active (${Math.round((pol.cooldown_ms - (now - new Date(pol.last_scaled_at).getTime())) / 1000)}s remaining)`;
    }

    state.current_workers = targetWorkers;
    state.active_agents = activeAgentCount;
    state.queue_depth = queue_depth;
    state.events_per_sec = events_per_sec;
    state.last_evaluation = new Date().toISOString();

    return {
      workspace_id,
      current_workers: activeWorkers,
      recommended_workers: targetWorkers,
      worker_delta: targetWorkers - activeWorkers,
      action,
      metrics: {
        utilization_ratio: Number(utilization.toFixed(4)),
        events_per_sec,
        queue_depth,
        avg_latency_ms,
        active_agents: activeAgentCount
      },
      policy: {
        min_workers: pol.min_workers,
        max_workers: pol.max_workers,
        target_events_per_sec: pol.target_events_per_sec
      },
      scaling_reason: scalingReason,
      evaluated_at: state.last_evaluation
    };
  }

  getAutoscaleStatus(workspace_id = 'default') {
    const pol = this._getPolicy(workspace_id);
    const state = this._getWorkerState(workspace_id);

    return {
      workspace_id,
      current_workers: state.current_workers,
      active_agents: state.active_agents,
      queue_depth: state.queue_depth,
      events_per_sec: state.events_per_sec,
      last_evaluation: state.last_evaluation,
      policy: pol
    };
  }
}

const pipelineService = new TelemetryPipelineService();
const swarmAutoScaler = new SwarmAutoScaler();

module.exports = {
  TelemetryPipelineService,
  SwarmAutoScaler,
  pipelineService,
  swarmAutoScaler
};
