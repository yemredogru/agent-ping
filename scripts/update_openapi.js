const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const jsonPath = path.join(__dirname, '../docs/openapi.json');
const yamlPath = path.join(__dirname, '../docs/openapi.yaml');

const doc = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

doc.info.version = '4.0.0';
doc.info.description = 'Comprehensive, real-time Application Performance Monitoring (APM), Heartbeat Monitor, Autonomous Multi-Agent Gateway & Multi-LLM Protocol Router for multi-agent systems, LLM token tracking, ReAct loop detection, circuit breakers, W3C Trace Context (traceparent/tracestate), Enterprise Edge Proxy Fabric, Cross-Language SDK Suite (@agent-ping/sdk Node/TS & agent-ping-sdk Python), Multi-DB storage abstraction (PostgresDriver, MemoryDriver), and zero-trust mesh attestation.';

// v2.7.0 Endpoints
doc.paths['/api/v1/event-bus/publish'] = {
  post: {
    summary: 'Publish Telemetry Event to Stage Pipeline Bus',
    description: 'Publishes a telemetry event frame to the autonomous stage-based event bus, distributing events through pipeline stages (INGEST, FILTER, TRANSFORM, ENRICH, DISPATCH) with async pub/sub topics.',
    operationId: 'publishEventBus',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' },
      { $ref: '#/components/parameters/traceparent' },
      { $ref: '#/components/parameters/tracestate' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/EventBusPublishRequest' }
        }
      }
    },
    responses: {
      '200': {
        description: 'Telemetry event published to stage pipeline bus successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/EventBusPublishResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/event-bus/stats'] = {
  get: {
    summary: 'Query Autonomous Event Bus Processing Statistics',
    description: 'Retrieves real-time event bus metrics including throughput events/sec, active topic channels, per-stage queue depths, and processing latency.',
    operationId: 'getEventBusStats',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' },
      { $ref: '#/components/parameters/traceparent' },
      { $ref: '#/components/parameters/tracestate' }
    ],
    responses: {
      '200': {
        description: 'Autonomous event bus processing statistics retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/EventBusStatsResponse' }
          }
        }
      },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/event-bus/stages'] = {
  get: {
    summary: 'List Configured Stage-Based Telemetry Pipelines',
    description: 'Lists all active stage-based telemetry pipelines, configured handlers, filtering rules, and buffer statuses.',
    operationId: 'getEventBusStages',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' },
      { $ref: '#/components/parameters/traceparent' },
      { $ref: '#/components/parameters/tracestate' }
    ],
    responses: {
      '200': {
        description: 'Stage-based telemetry pipeline configurations retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/EventBusStagesResponse' }
          }
        }
      },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/swarm/autoscale/policies'] = {
  get: {
    summary: 'List Swarm Auto-Scaling Policy Rules',
    description: 'Retrieves all configured swarm auto-scaling policy rules defining min/max worker replica caps, target CPU/memory metrics, token throughput pressure thresholds, and cooldown durations.',
    operationId: 'getAutoscalePolicies',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' },
      { $ref: '#/components/parameters/traceparent' },
      { $ref: '#/components/parameters/tracestate' }
    ],
    responses: {
      '200': {
        description: 'Swarm auto-scaling policy rules retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/AutoscalePoliciesResponse' }
          }
        }
      },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  },
  post: {
    summary: 'Create or Update Swarm Auto-Scaling Policy',
    description: 'Configures dynamic auto-scaling rules for agent swarms based on workload queue depth, CPU pressure, or token consumption rates.',
    operationId: 'createAutoscalePolicy',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' },
      { $ref: '#/components/parameters/traceparent' },
      { $ref: '#/components/parameters/tracestate' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/AutoscalePolicyRequest' }
        }
      }
    },
    responses: {
      '200': {
        description: 'Swarm auto-scaling policy saved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/AutoscalePolicyResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/swarm/autoscale/evaluate'] = {
  post: {
    summary: 'Evaluate Swarm Auto-Scaling Triggers & Execute Scaling',
    description: 'Evaluates real-time swarm telemetry against active auto-scaling policies to dynamically trigger scale-up or scale-down events across agent workers.',
    operationId: 'evaluateAutoscale',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' },
      { $ref: '#/components/parameters/traceparent' },
      { $ref: '#/components/parameters/tracestate' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/AutoscaleEvaluateRequest' }
        }
      }
    },
    responses: {
      '200': {
        description: 'Swarm auto-scaling evaluation executed successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/AutoscaleEvaluateResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/swarm/autoscale/status'] = {
  get: {
    summary: 'Query Active Swarm Auto-Scaler Status',
    description: 'Returns overall operational status of the swarm auto-scaling policy engine, active swarm worker pools, and historical scale-event logs.',
    operationId: 'getAutoscaleStatus',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' },
      { $ref: '#/components/parameters/traceparent' },
      { $ref: '#/components/parameters/tracestate' }
    ],
    responses: {
      '200': {
        description: 'Swarm auto-scaler status retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/AutoscaleStatusResponse' }
          }
        }
      },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/pipeline/dispatch'] = {
  post: {
    summary: 'Dynamically Dispatch Telemetry Frame or Task',
    description: 'Dynamically dispatches an agent payload or telemetry frame to optimal pipeline stage targets based on node availability, load distribution, and stage routing rules.',
    operationId: 'dispatchPipeline',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' },
      { $ref: '#/components/parameters/traceparent' },
      { $ref: '#/components/parameters/tracestate' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/PipelineDispatchRequest' }
        }
      }
    },
    responses: {
      '200': {
        description: 'Payload dispatched dynamically to stage worker node successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/PipelineDispatchResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/pipeline/routes'] = {
  get: {
    summary: 'Query Dynamic Pipeline Routes and Dispatches',
    description: 'Lists active dynamic pipeline routes, designated stage targets, fallback nodes, and execution priority rules.',
    operationId: 'getPipelineRoutes',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' },
      { $ref: '#/components/parameters/traceparent' },
      { $ref: '#/components/parameters/tracestate' }
    ],
    responses: {
      '200': {
        description: 'Dynamic pipeline routes retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/PipelineRoutesResponse' }
          }
        }
      },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/pipeline/stats'] = {
  get: {
    summary: 'Query Dynamic Pipeline Dispatcher Statistics',
    description: 'Retrieves aggregate performance statistics for the dynamic pipeline dispatcher including dispatches/sec, route latency, failover counts, and queue depth.',
    operationId: 'getPipelineStats',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' },
      { $ref: '#/components/parameters/traceparent' },
      { $ref: '#/components/parameters/tracestate' }
    ],
    responses: {
      '200': {
        description: 'Dynamic pipeline dispatcher statistics retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/PipelineStatsResponse' }
          }
        }
      },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

// Component Schemas for v2.7.0
doc.components.schemas.EventBusPublishRequest = {
  type: 'object',
  required: ['topic', 'stage', 'event_type'],
  properties: {
    topic: { type: 'string', example: 'telemetry.trace.events' },
    stage: { type: 'string', enum: ['INGEST', 'FILTER', 'TRANSFORM', 'ENRICH', 'DISPATCH'], example: 'TRANSFORM' },
    event_type: { type: 'string', example: 'STAGE_FRAME' },
    priority: { type: 'string', enum: ['LOW', 'NORMAL', 'HIGH', 'CRITICAL'], example: 'HIGH' },
    payload: { type: 'object', example: { agent_id: 'coder-01', metrics: { latency_ms: 12.4 } } }
  }
};

doc.components.schemas.EventBusPublishResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    message: { type: 'string', example: 'Telemetry event published to stage pipeline bus' },
    data: {
      type: 'object',
      properties: {
        event_id: { type: 'string', example: 'evt_v27_1787348912' },
        workspace_id: { type: 'string', example: 'default' },
        topic: { type: 'string', example: 'telemetry.trace.events' },
        stage: { type: 'string', example: 'TRANSFORM' },
        event_type: { type: 'string', example: 'STAGE_FRAME' },
        priority: { type: 'string', example: 'HIGH' },
        status: { type: 'string', example: 'QUEUED_FOR_DISPATCH' },
        published_at: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.EventBusStatsResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    data: {
      type: 'object',
      properties: {
        workspace_id: { type: 'string', example: 'default' },
        bus_status: { type: 'string', example: 'ACTIVE_STAGE_BUS' },
        events_published_24h: { type: 'integer', example: 1420000 },
        events_processed_per_sec: { type: 'number', example: 850.5 },
        active_topics_count: { type: 'integer', example: 12 },
        active_stages_count: { type: 'integer', example: 5 },
        stage_queue_depths: {
          type: 'object',
          properties: {
            INGEST: { type: 'integer', example: 12 },
            FILTER: { type: 'integer', example: 4 },
            TRANSFORM: { type: 'integer', example: 8 },
            ENRICH: { type: 'integer', example: 2 },
            DISPATCH: { type: 'integer', example: 0 }
          }
        },
        avg_stage_latency_ms: { type: 'number', example: 1.8 },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.EventBusStagesResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    data: {
      type: 'object',
      properties: {
        workspace_id: { type: 'string', example: 'default' },
        total_stages: { type: 'integer', example: 5 },
        pipeline_status: { type: 'string', example: 'HEALTHY' },
        stages: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              stage_name: { type: 'string', example: 'INGEST' },
              status: { type: 'string', example: 'ACTIVE' },
              processed_count: { type: 'integer', example: 500000 },
              buffer_pct: { type: 'number', example: 12.5 }
            }
          }
        },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.AutoscalePoliciesResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    count: { type: 'integer', example: 2 },
    data: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          policy_id: { type: 'string', example: 'policy_auto_01' },
          swarm_name: { type: 'string', example: 'coder-swarm-prod' },
          min_agents: { type: 'integer', example: 2 },
          max_agents: { type: 'integer', example: 10 },
          target_cpu_pct: { type: 'number', example: 75.0 },
          token_pressure_threshold: { type: 'integer', example: 8000 },
          cooldown_seconds: { type: 'integer', example: 300 },
          status: { type: 'string', example: 'ACTIVE' },
          created_at: { type: 'string', format: 'date-time' }
        }
      }
    }
  }
};

doc.components.schemas.AutoscalePolicyRequest = {
  type: 'object',
  required: ['swarm_name'],
  properties: {
    swarm_name: { type: 'string', example: 'coder-swarm-prod' },
    min_agents: { type: 'integer', example: 2 },
    max_agents: { type: 'integer', example: 10 },
    target_cpu_pct: { type: 'number', example: 75.0 },
    token_pressure_threshold: { type: 'integer', example: 8000 },
    cooldown_seconds: { type: 'integer', example: 300 }
  }
};

doc.components.schemas.AutoscalePolicyResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    message: { type: 'string', example: 'Swarm auto-scaling policy saved successfully' },
    data: {
      type: 'object',
      properties: {
        policy_id: { type: 'string', example: 'policy_auto_17873489' },
        swarm_name: { type: 'string', example: 'coder-swarm-prod' },
        min_agents: { type: 'integer', example: 2 },
        max_agents: { type: 'integer', example: 10 },
        target_cpu_pct: { type: 'number', example: 75.0 },
        token_pressure_threshold: { type: 'integer', example: 8000 },
        cooldown_seconds: { type: 'integer', example: 300 },
        status: { type: 'string', example: 'ACTIVE' },
        created_at: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.AutoscaleEvaluateRequest = {
  type: 'object',
  required: ['swarm_name'],
  properties: {
    swarm_name: { type: 'string', example: 'coder-swarm-prod' },
    current_agent_count: { type: 'integer', example: 3 },
    current_cpu_pct: { type: 'number', example: 88.5 },
    current_token_pressure: { type: 'integer', example: 9500 }
  }
};

doc.components.schemas.AutoscaleEvaluateResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    data: {
      type: 'object',
      properties: {
        workspace_id: { type: 'string', example: 'default' },
        swarm_name: { type: 'string', example: 'coder-swarm-prod' },
        policy_id: { type: 'string', example: 'policy_auto_01' },
        scaling_decision: { type: 'string', enum: ['SCALE_UP', 'SCALE_DOWN', 'NO_CHANGE', 'MAX_REPLICAS_REACHED'], example: 'SCALE_UP' },
        previous_agent_count: { type: 'integer', example: 3 },
        desired_agent_count: { type: 'integer', example: 6 },
        reason: { type: 'string', example: 'Target CPU threshold exceeded (88.5% > 75.0%)' },
        cooldown_active: { type: 'boolean', example: false },
        evaluated_at: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.AutoscaleStatusResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    data: {
      type: 'object',
      properties: {
        workspace_id: { type: 'string', example: 'default' },
        engine_status: { type: 'string', example: 'ACTIVE_AUTO_SCALER' },
        total_monitored_swarms: { type: 'integer', example: 3 },
        active_agents_total: { type: 'integer', example: 18 },
        scale_events_24h: { type: 'integer', example: 8 },
        swarms: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              swarm_name: { type: 'string', example: 'coder-swarm-prod' },
              active_agents: { type: 'integer', example: 6 },
              min_agents: { type: 'integer', example: 2 },
              max_agents: { type: 'integer', example: 10 },
              status: { type: 'string', example: 'HEALTHY' }
            }
          }
        },
        status: { type: 'string', example: 'HEALTHY' },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.PipelineDispatchRequest = {
  type: 'object',
  required: ['pipeline_id'],
  properties: {
    pipeline_id: { type: 'string', example: 'pipe_telemetry_v27' },
    assigned_stage: { type: 'string', example: 'ENRICH' },
    target_node: { type: 'string', example: 'node-enricher-03' },
    routing_strategy: { type: 'string', enum: ['ROUND_ROBIN', 'LEAST_LOADED', 'DIRECT', 'HASH_SHARD'], example: 'LEAST_LOADED' },
    payload: { type: 'object', example: { task_id: 'task_991', agent_id: 'scout-01' } }
  }
};

doc.components.schemas.PipelineDispatchResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    message: { type: 'string', example: 'Payload dispatched dynamically to stage worker node' },
    data: {
      type: 'object',
      properties: {
        dispatch_id: { type: 'string', example: 'disp_v27_102938' },
        workspace_id: { type: 'string', example: 'default' },
        pipeline_id: { type: 'string', example: 'pipe_telemetry_v27' },
        assigned_stage: { type: 'string', example: 'ENRICH' },
        target_node: { type: 'string', example: 'node-enricher-03' },
        routing_strategy: { type: 'string', example: 'LEAST_LOADED' },
        dispatch_latency_ms: { type: 'number', example: 1.4 },
        dispatched_at: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.PipelineRoutesResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    data: {
      type: 'object',
      properties: {
        workspace_id: { type: 'string', example: 'default' },
        total_routes: { type: 'integer', example: 4 },
        routes: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              route_id: { type: 'string', example: 'route_telemetry_ingest' },
              stage: { type: 'string', example: 'INGEST' },
              nodes: { type: 'array', items: { type: 'string' }, example: ['node-ingest-01', 'node-ingest-02'] },
              strategy: { type: 'string', example: 'ROUND_ROBIN' }
            }
          }
        },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.PipelineStatsResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    data: {
      type: 'object',
      properties: {
        workspace_id: { type: 'string', example: 'default' },
        dispatcher_status: { type: 'string', example: 'ACTIVE_DISPATCHER' },
        total_dispatches: { type: 'integer', example: 850000 },
        avg_dispatch_latency_ms: { type: 'number', example: 1.4 },
        successful_dispatches_pct: { type: 'number', example: 99.99 },
        failed_dispatches_count: { type: 'integer', example: 8 },
        active_routes_count: { type: 'integer', example: 4 },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  }
};

// v2.8.0 Endpoints
doc.paths['/api/v1/telemetry/replay/start'] = {
  post: {
    summary: 'Start Recorded Telemetry Session Playback',
    description: 'Initiates playback of recorded telemetry frames from historical trace sessions to target channels with configurable speed.',
    operationId: 'startReplaySession',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/ReplayStartRequest' }
        }
      }
    },
    responses: {
      '200': {
        description: 'Telemetry replay session started successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ReplaySessionResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/telemetry/replay/stop'] = {
  post: {
    summary: 'Stop Telemetry Session Playback',
    description: 'Stops an active telemetry stream replay session.',
    operationId: 'stopReplaySession',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['session_id'],
            properties: { session_id: { type: 'string', example: 'replay_session_01' } }
          }
        }
      }
    },
    responses: {
      '200': {
        description: 'Telemetry replay session stopped successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ReplaySessionResponse' }
          }
        }
      },
      '404': { $ref: '#/components/responses/404NotFound' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/telemetry/replay/sessions'] = {
  get: {
    summary: 'List Telemetry Replay Sessions',
    description: 'Lists all active and historical telemetry replay playback sessions.',
    operationId: 'getReplaySessions',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    responses: {
      '200': {
        description: 'Telemetry replay sessions retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ReplaySessionsResponse' }
          }
        }
      },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/telemetry/replay/status'] = {
  get: {
    summary: 'Query Telemetry Replay Engine Status',
    description: 'Returns operational health, frame progress, and active playback session count.',
    operationId: 'getReplayStatus',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    responses: {
      '200': {
        description: 'Telemetry replay status retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ReplayStatusResponse' }
          }
        }
      },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/prober/probes'] = {
  get: {
    summary: 'List Synthetic Agent Health Probes',
    description: 'Retrieves all configured automated synthetic agent probes and interval health checks.',
    operationId: 'getSyntheticProbes',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    responses: {
      '200': {
        description: 'Synthetic agent probes retrieved successfully',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                status: { type: 'string', example: 'success' },
                count: { type: 'integer', example: 1 },
                data: { type: 'array', items: { $ref: '#/components/schemas/SyntheticProbeResponseData' } }
              }
            }
          }
        }
      },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  },
  post: {
    summary: 'Create Synthetic Agent Health Probe',
    description: 'Configures an automated health probe to test agent responsiveness and latency.',
    operationId: 'createSyntheticProbe',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/SyntheticProbeRequest' }
        }
      }
    },
    responses: {
      '200': {
        description: 'Synthetic agent probe created successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/SyntheticProbeResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/prober/execute'] = {
  post: {
    summary: 'Execute Immediate Synthetic Agent Probe',
    description: 'Triggers an on-demand synthetic health probe against target agents.',
    operationId: 'executeSyntheticProbe',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/SyntheticProbeExecRequest' }
        }
      }
    },
    responses: {
      '200': {
        description: 'Synthetic agent probe executed successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/SyntheticProbeExecResponse' }
          }
        }
      },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/prober/stats'] = {
  get: {
    summary: 'Query Synthetic Agent Prober Statistics',
    description: 'Returns overall probing statistics, success rates, and average agent response latency.',
    operationId: 'getProberStats',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    responses: {
      '200': {
        description: 'Synthetic agent prober statistics retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ProberStatsResponse' }
          }
        }
      },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/remediation/policies'] = {
  get: {
    summary: 'List Anomaly Remediation Policies',
    description: 'Retrieves all configured threshold-breach anomaly remediation policies.',
    operationId: 'getRemediationPolicies',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    responses: {
      '200': {
        description: 'Anomaly remediation policies retrieved successfully',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                status: { type: 'string', example: 'success' },
                count: { type: 'integer', example: 1 },
                data: { type: 'array', items: { $ref: '#/components/schemas/RemediationPolicyResponseData' } }
              }
            }
          }
        }
      },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  },
  post: {
    summary: 'Create Anomaly Remediation Policy',
    description: 'Configures automated remediation policies (RESTART_AGENT, FAILOVER_MODEL, THROTTLE_RATE) triggered on anomaly detection.',
    operationId: 'createRemediationPolicy',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/RemediationPolicyRequest' }
        }
      }
    },
    responses: {
      '200': {
        description: 'Anomaly remediation policy created successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/RemediationPolicyResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/remediation/execute'] = {
  post: {
    summary: 'Execute Anomaly Remediation Action',
    description: 'Executes an automated or targeted remediation routine on an anomalous agent.',
    operationId: 'executeRemediation',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/RemediationExecRequest' }
        }
      }
    },
    responses: {
      '200': {
        description: 'Anomaly remediation routine executed successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/RemediationExecResponse' }
          }
        }
      },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/remediation/stats'] = {
  get: {
    summary: 'Query Anomaly Remediation Engine Statistics',
    description: 'Returns operational stats for the anomaly remediation engine, active policies, and execution history.',
    operationId: 'getRemediationStats',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    responses: {
      '200': {
        description: 'Anomaly remediation statistics retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/RemediationStatsResponse' }
          }
        }
      },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

// Component Schemas for v2.8.0
doc.components.schemas.ReplayStartRequest = {
  type: 'object',
  properties: {
    session_id: { type: 'string', example: 'replay_session_01' },
    source_channel: { type: 'string', example: 'agentping:telemetry:default' },
    target_channel: { type: 'string', example: 'agentping:telemetry:replay:default' },
    start_time: { type: 'string', format: 'date-time' },
    end_time: { type: 'string', format: 'date-time' },
    playback_speed: { type: 'number', example: 1.5 }
  }
};

doc.components.schemas.ReplaySessionResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    message: { type: 'string', example: 'Telemetry replay session started successfully' },
    data: {
      type: 'object',
      properties: {
        session_id: { type: 'string', example: 'replay_session_01' },
        workspace_id: { type: 'string', example: 'default' },
        source_channel: { type: 'string', example: 'agentping:telemetry:default' },
        target_channel: { type: 'string', example: 'agentping:telemetry:replay:default' },
        playback_speed: { type: 'number', example: 1.5 },
        status: { type: 'string', example: 'REPLAYING' },
        events_replayed: { type: 'integer', example: 1250 },
        started_at: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.ReplaySessionsResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    count: { type: 'integer', example: 1 },
    data: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          session_id: { type: 'string', example: 'replay_session_01' },
          workspace_id: { type: 'string', example: 'default' },
          playback_speed: { type: 'number', example: 1.0 },
          status: { type: 'string', example: 'COMPLETED' },
          events_replayed: { type: 'integer', example: 4500 }
        }
      }
    }
  }
};

doc.components.schemas.ReplayStatusResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    data: {
      type: 'object',
      properties: {
        workspace_id: { type: 'string', example: 'default' },
        total_active_replays: { type: 'integer', example: 1 },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.SyntheticProbeRequest = {
  type: 'object',
  required: ['probe_name', 'target_agent'],
  properties: {
    probe_name: { type: 'string', example: 'synthetic-coder-health' },
    target_agent: { type: 'string', example: 'coder-agent-01' },
    check_type: { type: 'string', example: 'HEARTBEAT_PING' },
    interval_seconds: { type: 'integer', example: 30 },
    timeout_ms: { type: 'integer', example: 2000 }
  }
};

doc.components.schemas.SyntheticProbeResponseData = {
  type: 'object',
  properties: {
    probe_id: { type: 'string', example: 'probe_synth_01' },
    workspace_id: { type: 'string', example: 'default' },
    probe_name: { type: 'string', example: 'synthetic-coder-health' },
    target_agent: { type: 'string', example: 'coder-agent-01' },
    check_type: { type: 'string', example: 'HEARTBEAT_PING' },
    interval_seconds: { type: 'integer', example: 30 },
    timeout_ms: { type: 'integer', example: 2000 },
    status: { type: 'string', example: 'ACTIVE' },
    created_at: { type: 'string', format: 'date-time' }
  }
};

doc.components.schemas.SyntheticProbeResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    message: { type: 'string', example: 'Synthetic agent probe created successfully' },
    data: { $ref: '#/components/schemas/SyntheticProbeResponseData' }
  }
};

doc.components.schemas.SyntheticProbeExecRequest = {
  type: 'object',
  properties: {
    probe_id: { type: 'string', example: 'probe_synth_01' },
    target_agent: { type: 'string', example: 'coder-agent-01' }
  }
};

doc.components.schemas.SyntheticProbeExecResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    message: { type: 'string', example: 'Synthetic agent probe executed successfully' },
    data: {
      type: 'object',
      properties: {
        probe_execution_id: { type: 'string', example: 'pexec_178239' },
        probe_id: { type: 'string', example: 'probe_synth_01' },
        workspace_id: { type: 'string', example: 'default' },
        target_agent: { type: 'string', example: 'coder-agent-01' },
        probe_result: { type: 'string', example: 'HEALTHY' },
        latency_ms: { type: 'number', example: 18.5 },
        checks_passed: { type: 'integer', example: 5 },
        checks_failed: { type: 'integer', example: 0 },
        executed_at: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.ProberStatsResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    data: {
      type: 'object',
      properties: {
        workspace_id: { type: 'string', example: 'default' },
        prober_status: { type: 'string', example: 'ACTIVE_PROBER' },
        total_configured_probes: { type: 'integer', example: 1 },
        active_probes: { type: 'integer', example: 1 },
        total_executions_24h: { type: 'integer', example: 2880 },
        success_rate_pct: { type: 'number', example: 99.85 },
        avg_probe_latency_ms: { type: 'number', example: 19.2 },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.RemediationPolicyRequest = {
  type: 'object',
  required: ['policy_name', 'anomaly_type', 'remediation_action'],
  properties: {
    policy_name: { type: 'string', example: 'auto-restart-on-deadlock' },
    anomaly_type: { type: 'string', example: 'DEADLOCK_DETECTED' },
    trigger_threshold: { type: 'integer', example: 1 },
    remediation_action: { type: 'string', enum: ['RESTART_AGENT', 'FAILOVER_MODEL', 'THROTTLE_RATE'], example: 'RESTART_AGENT' },
    auto_execute: { type: 'boolean', example: true }
  }
};

doc.components.schemas.RemediationPolicyResponseData = {
  type: 'object',
  properties: {
    policy_id: { type: 'string', example: 'policy_rem_01' },
    workspace_id: { type: 'string', example: 'default' },
    policy_name: { type: 'string', example: 'auto-restart-on-deadlock' },
    anomaly_type: { type: 'string', example: 'DEADLOCK_DETECTED' },
    trigger_threshold: { type: 'integer', example: 1 },
    remediation_action: { type: 'string', example: 'RESTART_AGENT' },
    auto_execute: { type: 'boolean', example: true },
    status: { type: 'string', example: 'ACTIVE' },
    created_at: { type: 'string', format: 'date-time' }
  }
};

doc.components.schemas.RemediationPolicyResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    message: { type: 'string', example: 'Anomaly remediation policy created successfully' },
    data: { $ref: '#/components/schemas/RemediationPolicyResponseData' }
  }
};

doc.components.schemas.RemediationExecRequest = {
  type: 'object',
  properties: {
    policy_id: { type: 'string', example: 'policy_rem_01' },
    anomaly_id: { type: 'string', example: 'anom_01' },
    target_agent: { type: 'string', example: 'scout-agent-02' },
    remediation_action: { type: 'string', example: 'RESTART_AGENT' }
  }
};

doc.components.schemas.RemediationExecResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    message: { type: 'string', example: 'Anomaly remediation routine executed successfully' },
    data: {
      type: 'object',
      properties: {
        remediation_id: { type: 'string', example: 'rem_exec_109283' },
        workspace_id: { type: 'string', example: 'default' },
        policy_id: { type: 'string', example: 'policy_rem_01' },
        anomaly_id: { type: 'string', example: 'anom_01' },
        target_agent: { type: 'string', example: 'scout-agent-02' },
        action_taken: { type: 'string', example: 'RESTART_AGENT' },
        status: { type: 'string', example: 'EXECUTED' },
        result_message: { type: 'string', example: 'Remediation routine executed successfully; target agent restarted' },
        executed_at: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.RemediationStatsResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    data: {
      type: 'object',
      properties: {
        workspace_id: { type: 'string', example: 'default' },
        engine_status: { type: 'string', example: 'ACTIVE_REMEDIATION_ENGINE' },
        total_policies: { type: 'integer', example: 1 },
        active_policies: { type: 'integer', example: 1 },
        remediations_executed_24h: { type: 'integer', example: 14 },
        successful_remediations_pct: { type: 'number', example: 100.0 },
        avg_remediation_latency_ms: { type: 'number', example: 45.2 },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  }
};

// v2.9.0 Endpoints
doc.paths['/api/v1/governance/proposals'] = {
  get: {
    summary: 'Query Swarm Self-Governance Policy Proposals',
    description: 'Retrieves active and historical self-governance policy proposals for the autonomous agent swarm.',
    operationId: 'getGovernanceProposals',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' },
      {
        name: 'status',
        in: 'query',
        required: false,
        schema: { type: 'string', enum: ['PROPOSED', 'ACCEPTED', 'REJECTED', 'EXECUTED'] },
        description: 'Filter proposals by status'
      }
    ],
    responses: {
      '200': {
        description: 'Swarm self-governance proposals retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/GovernanceProposalListResponse' }
          }
        }
      },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  },
  post: {
    summary: 'Submit Swarm Self-Governance Policy Proposal',
    description: 'Submits a new autonomous self-governance policy proposal for swarm voting and execution.',
    operationId: 'createGovernanceProposal',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/GovernanceProposalRequest' }
        }
      }
    },
    responses: {
      '200': {
        description: 'Swarm self-governance proposal created successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/GovernanceProposalResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/governance/vote'] = {
  post: {
    summary: 'Cast Autonomous Agent Governance Vote',
    description: 'Records a weighted vote from an autonomous agent on an active swarm governance proposal.',
    operationId: 'castGovernanceVote',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/GovernanceVoteRequest' }
        }
      }
    },
    responses: {
      '200': {
        description: 'Governance vote recorded successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/GovernanceVoteResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/governance/status'] = {
  get: {
    summary: 'Query Swarm Self-Governance Operational Status',
    description: 'Retrieves governance engine operational status, active voter counts, and quorum health percentage.',
    operationId: 'getGovernanceStatus',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    responses: {
      '200': {
        description: 'Governance operational status retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/GovernanceStatusResponse' }
          }
        }
      },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/federated/nodes'] = {
  get: {
    summary: 'List Federated Telemetry Mesh Peer Nodes',
    description: 'Retrieves list of connected federated telemetry mesh peer nodes across clusters and regions.',
    operationId: 'getFederatedNodes',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' },
      {
        name: 'region',
        in: 'query',
        required: false,
        schema: { type: 'string' },
        description: 'Filter peer nodes by region'
      }
    ],
    responses: {
      '200': {
        description: 'Federated mesh peer nodes retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/FederatedNodeListResponse' }
          }
        }
      },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/federated/sync'] = {
  post: {
    summary: 'Synchronize Federated Telemetry Mesh State',
    description: 'Triggers state vector and telemetry frame synchronization across federated mesh peer nodes.',
    operationId: 'syncFederatedMesh',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/FederatedSyncRequest' }
        }
      }
    },
    responses: {
      '200': {
        description: 'Federated telemetry mesh state synchronized successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/FederatedSyncResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/federated/topology'] = {
  get: {
    summary: 'Query Federated Telemetry Mesh Topology Graph',
    description: 'Retrieves graph structure of federated telemetry mesh including peer nodes, edges, and inter-cluster latency.',
    operationId: 'getFederatedTopology',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    responses: {
      '200': {
        description: 'Federated telemetry mesh topology graph retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/FederatedTopologyResponse' }
          }
        }
      },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/federated/stats'] = {
  get: {
    summary: 'Query Federated Telemetry Mesh Statistics',
    description: 'Retrieves aggregate operational metrics, byte volumes, and cross-region latency for the federated mesh.',
    operationId: 'getFederatedStats',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    responses: {
      '200': {
        description: 'Federated telemetry mesh statistics retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/FederatedStatsResponse' }
          }
        }
      },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/anomaly/synthesis/generate'] = {
  post: {
    summary: 'Synthesize Real-Time Multi-Agent Anomaly Signature',
    description: 'Synthesizes real-time failure pattern signatures from multi-agent telemetry streams.',
    operationId: 'generateAnomalySignature',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/AnomalySignatureRequest' }
        }
      }
    },
    responses: {
      '200': {
        description: 'Anomaly signature synthesized successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/AnomalySignatureResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/anomaly/synthesis/signatures'] = {
  get: {
    summary: 'Retrieve Synthesized Anomaly Signatures Catalog',
    description: 'Retrieves catalog of active and historical synthesized anomaly signature patterns.',
    operationId: 'getAnomalySignatures',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' },
      {
        name: 'category',
        in: 'query',
        required: false,
        schema: { type: 'string' },
        description: 'Filter signatures by anomaly category'
      }
    ],
    responses: {
      '200': {
        description: 'Synthesized anomaly signatures retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/AnomalySignatureListResponse' }
          }
        }
      },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/anomaly/synthesis/evaluate'] = {
  post: {
    summary: 'Evaluate Telemetry Against Anomaly Synthesis Engine',
    description: 'Evaluates incoming agent pings or trace events against synthesized anomaly signatures in real time.',
    operationId: 'evaluateAnomalySynthesis',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/AnomalyEvaluateRequest' }
        }
      }
    },
    responses: {
      '200': {
        description: 'Telemetry evaluated against anomaly synthesis engine successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/AnomalyEvaluateResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/anomaly/synthesis/stats'] = {
  get: {
    summary: 'Query Anomaly Synthesis Engine Performance Metrics',
    description: 'Retrieves aggregate performance, detection accuracy, and evaluation latency metrics from the anomaly synthesis engine.',
    operationId: 'getAnomalySynthesisStats',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    responses: {
      '200': {
        description: 'Anomaly synthesis engine statistics retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/AnomalySynthesisStatsResponse' }
          }
        }
      },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

// v2.9.0 Component Schemas
doc.components.schemas.GovernanceProposalRequest = {
  type: 'object',
  required: ['title', 'proposer_agent'],
  properties: {
    title: { type: 'string', example: 'Auto-throttle LLM rate limit across swarm' },
    description: { type: 'string', example: 'Reduce swarm concurrency when error rate exceeds 5% in 60s' },
    proposer_agent: { type: 'string', example: 'architect-agent-01' },
    action_payload: { type: 'object', example: { action: 'SET_SWARM_THROTTLE', rate: 0.8 } },
    voting_threshold_pct: { type: 'number', example: 66.7 },
    duration_seconds: { type: 'integer', example: 86400 }
  }
};

doc.components.schemas.GovernanceProposalResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    message: { type: 'string', example: 'Swarm governance proposal created successfully' },
    data: {
      type: 'object',
      properties: {
        proposal_id: { type: 'string', example: 'prop_gov_01' },
        workspace_id: { type: 'string', example: 'default' },
        title: { type: 'string', example: 'Auto-throttle LLM rate limit across swarm' },
        proposer_agent: { type: 'string', example: 'architect-agent-01' },
        voting_threshold_pct: { type: 'number', example: 66.7 },
        votes_for: { type: 'number', example: 1 },
        votes_against: { type: 'number', example: 0 },
        votes_abstain: { type: 'number', example: 0 },
        status: { type: 'string', example: 'PROPOSED' },
        expires_at: { type: 'string', format: 'date-time' },
        created_at: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.GovernanceProposalListResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    count: { type: 'integer', example: 1 },
    data: {
      type: 'array',
      items: { $ref: '#/components/schemas/GovernanceProposalResponse/properties/data' }
    }
  }
};

doc.components.schemas.GovernanceVoteRequest = {
  type: 'object',
  required: ['proposal_id', 'voter_agent', 'vote'],
  properties: {
    proposal_id: { type: 'string', example: 'prop_gov_01' },
    voter_agent: { type: 'string', example: 'scout-agent-01' },
    vote: { type: 'string', enum: ['APPROVE', 'REJECT', 'ABSTAIN'], example: 'APPROVE' },
    stake_weight: { type: 'number', example: 1.5 }
  }
};

doc.components.schemas.GovernanceVoteResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    message: { type: 'string', example: 'Governance vote recorded successfully' },
    data: {
      type: 'object',
      properties: {
        vote_id: { type: 'string', example: 'vote_10293' },
        workspace_id: { type: 'string', example: 'default' },
        proposal_id: { type: 'string', example: 'prop_gov_01' },
        voter_agent: { type: 'string', example: 'scout-agent-01' },
        vote: { type: 'string', example: 'APPROVE' },
        stake_weight: { type: 'number', example: 1.5 },
        proposal_status: { type: 'string', example: 'ACCEPTED' },
        current_tally: {
          type: 'object',
          properties: {
            votes_for: { type: 'number', example: 4.5 },
            votes_against: { type: 'number', example: 0 },
            votes_abstain: { type: 'number', example: 1 },
            approval_pct: { type: 'number', example: 100.0 }
          }
        },
        voted_at: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.GovernanceStatusResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    data: {
      type: 'object',
      properties: {
        workspace_id: { type: 'string', example: 'default' },
        governance_mode: { type: 'string', example: 'AUTONOMOUS_SWARM_SELF_GOVERNANCE' },
        total_proposals: { type: 'integer', example: 1 },
        active_proposals: { type: 'integer', example: 1 },
        proposals_executed_24h: { type: 'integer', example: 12 },
        active_voting_agents: { type: 'integer', example: 8 },
        quorum_health_pct: { type: 'number', example: 98.5 },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.FederatedNodeListResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    count: { type: 'integer', example: 2 },
    data: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          node_id: { type: 'string', example: 'fed_node_us_east_1' },
          workspace_id: { type: 'string', example: 'default' },
          region: { type: 'string', example: 'us-east-1' },
          endpoint_url: { type: 'string', example: 'https://us-east-1.mesh.agentping.io' },
          status: { type: 'string', example: 'ACTIVE_PEER' },
          latency_ms: { type: 'number', example: 12.4 },
          synced_frames_24h: { type: 'integer', example: 1450000 },
          last_sync_at: { type: 'string', format: 'date-time' }
        }
      }
    }
  }
};

doc.components.schemas.FederatedSyncRequest = {
  type: 'object',
  properties: {
    source_node_id: { type: 'string', example: 'fed_node_us_east_1' },
    target_region: { type: 'string', example: 'eu-west-1' },
    bytes_transferred: { type: 'integer', example: 482910 },
    telemetry_frames_count: { type: 'integer', example: 1250 }
  }
};

doc.components.schemas.FederatedSyncResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    message: { type: 'string', example: 'Federated telemetry mesh state synchronized' },
    data: {
      type: 'object',
      properties: {
        sync_id: { type: 'string', example: 'sync_fed_102' },
        workspace_id: { type: 'string', example: 'default' },
        source_node_id: { type: 'string', example: 'fed_node_us_east_1' },
        target_region: { type: 'string', example: 'eu-west-1' },
        status: { type: 'string', example: 'SYNCHRONIZED' },
        bytes_transferred: { type: 'integer', example: 482910 },
        synced_frames_count: { type: 'integer', example: 1250 },
        peer_ack_count: { type: 'integer', example: 3 },
        sync_latency_ms: { type: 'number', example: 18.6 },
        synced_at: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.FederatedTopologyResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    data: {
      type: 'object',
      properties: {
        workspace_id: { type: 'string', example: 'default' },
        mesh_topology: { type: 'string', example: 'FEDERATED_PEER_MESH' },
        cluster_count: { type: 'integer', example: 3 },
        active_channels: { type: 'integer', example: 6 },
        mesh_health_score: { type: 'number', example: 0.99 },
        nodes: { type: 'array', items: { type: 'object' } },
        edges: { type: 'array', items: { type: 'object' } },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.FederatedStatsResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    data: {
      type: 'object',
      properties: {
        workspace_id: { type: 'string', example: 'default' },
        mesh_status: { type: 'string', example: 'FEDERATED_MESH_ACTIVE' },
        total_peer_nodes: { type: 'integer', example: 2 },
        active_regions: { type: 'integer', example: 3 },
        total_synced_bytes_24h: { type: 'integer', example: 2430000000 },
        avg_cross_region_latency_ms: { type: 'number', example: 38.4 },
        mesh_integrity_score: { type: 'number', example: 99.98 },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.AnomalySignatureRequest = {
  type: 'object',
  properties: {
    synthesis_name: { type: 'string', example: 'multi-agent-cascade-signature' },
    anomaly_category: { type: 'string', enum: ['CASCADE_FAIL', 'TOKEN_DIVERGENCE', 'MODEL_LATCH_LOCK', 'DESYNC_DRIFT'], example: 'CASCADE_FAIL' },
    confidence_threshold: { type: 'number', example: 0.95 },
    source_agent_ids: { type: 'array', items: { type: 'string' }, example: ['coder-agent-01', 'reviewer-agent-02'] }
  }
};

doc.components.schemas.AnomalySignatureResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    message: { type: 'string', example: 'Anomaly signature synthesized successfully' },
    data: {
      type: 'object',
      properties: {
        synthesis_id: { type: 'string', example: 'synth_anom_01' },
        workspace_id: { type: 'string', example: 'default' },
        synthesis_name: { type: 'string', example: 'multi-agent-cascade-signature' },
        anomaly_category: { type: 'string', example: 'CASCADE_FAIL' },
        confidence_score: { type: 'number', example: 0.95 },
        affected_agents: { type: 'array', items: { type: 'string' } },
        pattern_rules: { type: 'array', items: { type: 'string' } },
        synthesized_at: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.AnomalySignatureListResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    count: { type: 'integer', example: 1 },
    data: {
      type: 'array',
      items: { $ref: '#/components/schemas/AnomalySignatureResponse/properties/data' }
    }
  }
};

doc.components.schemas.AnomalyEvaluateRequest = {
  type: 'object',
  properties: {
    agent_name: { type: 'string', example: 'coder-agent-01' },
    telemetry_event_id: { type: 'string', example: 'evt_trace_9012' }
  }
};

doc.components.schemas.AnomalyEvaluateResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    message: { type: 'string', example: 'Telemetry evaluated against anomaly synthesis engine' },
    data: {
      type: 'object',
      properties: {
        evaluation_id: { type: 'string', example: 'eval_synth_102' },
        workspace_id: { type: 'string', example: 'default' },
        agent_name: { type: 'string', example: 'coder-agent-01' },
        telemetry_event_id: { type: 'string', example: 'evt_trace_9012' },
        anomaly_detected: { type: 'boolean', example: true },
        matched_signature_id: { type: 'string', example: 'synth_anom_01' },
        confidence_score: { type: 'number', example: 0.94 },
        anomaly_category: { type: 'string', example: 'CASCADE_FAIL' },
        recommended_action: { type: 'string', example: 'RESTART_AGENT' },
        evaluated_at: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.AnomalySynthesisStatsResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    data: {
      type: 'object',
      properties: {
        workspace_id: { type: 'string', example: 'default' },
        engine_status: { type: 'string', example: 'SYNTHESIS_ENGINE_ACTIVE' },
        total_signatures_catalog: { type: 'integer', example: 1 },
        syntheses_generated_24h: { type: 'integer', example: 48 },
        evaluations_24h: { type: 'integer', example: 18500 },
        detection_accuracy_pct: { type: 'number', example: 99.4 },
        avg_synthesis_latency_ms: { type: 'number', example: 8.2 },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  }
};

// v3.0.0 Endpoints
doc.paths['/api/v1/fabric/clusters'] = {
  get: {
    summary: 'List Multi-Cluster Fabric Nodes',
    description: 'Retrieves all registered multi-cluster fabric nodes across data centers and clouds.',
    operationId: 'getFabricClusters',
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' },
      { name: 'region', in: 'query', required: false, schema: { type: 'string' }, description: 'Filter clusters by region' }
    ],
    responses: {
      '200': { description: 'Fabric clusters retrieved successfully' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/fabric/register'] = {
  post: {
    summary: 'Register Multi-Cluster Fabric Node',
    description: 'Registers a new fabric cluster node and specifies region and capacity.',
    operationId: 'registerFabricCluster',
    parameters: [{ $ref: '#/components/parameters/X-Workspace-Id' }],
    responses: {
      '200': { description: 'Fabric cluster registered successfully' },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/fabric/sync-state'] = {
  post: {
    summary: 'Synchronize Fabric State Vectors',
    description: 'Synchronizes cross-cluster state vectors across fabric nodes.',
    operationId: 'syncFabricState',
    parameters: [{ $ref: '#/components/parameters/X-Workspace-Id' }],
    responses: {
      '200': { description: 'Fabric state vectors synchronized successfully' },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/fabric/status'] = {
  get: {
    summary: 'Query Fabric Operational Status',
    description: 'Retrieves multi-cluster fabric overall health score, bandwidth, and latency metrics.',
    operationId: 'getFabricStatus',
    parameters: [{ $ref: '#/components/parameters/X-Workspace-Id' }],
    responses: {
      '200': { description: 'Fabric status retrieved successfully' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/quantum/keys/exchange'] = {
  post: {
    summary: 'Establish Post-Quantum Key Exchange',
    description: 'Initiates Kyber-1024 / Dilithium-5 key exchange handshake for quantum-safe telemetry channels.',
    operationId: 'exchangeQuantumKeys',
    parameters: [{ $ref: '#/components/parameters/X-Workspace-Id' }],
    responses: {
      '200': { description: 'Post-quantum key exchange established successfully' },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/quantum/verify-signature'] = {
  post: {
    summary: 'Verify Post-Quantum Signature',
    description: 'Verifies Dilithium-5 lattice signature on agent telemetry frame.',
    operationId: 'verifyQuantumSignature',
    parameters: [{ $ref: '#/components/parameters/X-Workspace-Id' }],
    responses: {
      '200': { description: 'Post-quantum signature verified successfully' },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/quantum/mesh/status'] = {
  get: {
    summary: 'Query Quantum Mesh Operational Status',
    description: 'Retrieves quantum-safe mesh channel status, PQC algorithms compliance, and resilience score.',
    operationId: 'getQuantumMeshStatus',
    parameters: [{ $ref: '#/components/parameters/X-Workspace-Id' }],
    responses: {
      '200': { description: 'Quantum mesh status retrieved successfully' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/quantum/stats'] = {
  get: {
    summary: 'Query Post-Quantum Cryptographic Mesh Metrics',
    description: 'Retrieves key exchange and signature verification rates and latency metrics.',
    operationId: 'getQuantumStats',
    parameters: [{ $ref: '#/components/parameters/X-Workspace-Id' }],
    responses: {
      '200': { description: 'Post-quantum mesh metrics retrieved successfully' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/orchestrator/routes'] = {
  get: {
    summary: 'Retrieve Load Balancing Routes',
    description: 'Retrieves active load balancing routes, SLA targets, and cluster pool weights.',
    operationId: 'getOrchestratorRoutes',
    parameters: [{ $ref: '#/components/parameters/X-Workspace-Id' }],
    responses: {
      '200': { description: 'Load balancing routes retrieved successfully' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/orchestrator/rebalance'] = {
  post: {
    summary: 'Trigger Adaptive Load Rebalance',
    description: 'Triggers dynamic load rebalancing across cluster pools based on real-time pressure.',
    operationId: 'rebalanceOrchestrator',
    parameters: [{ $ref: '#/components/parameters/X-Workspace-Id' }],
    responses: {
      '200': { description: 'Load orchestrator rebalance executed successfully' },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/orchestrator/policies'] = {
  post: {
    summary: 'Create Adaptive Orchestrator Policy',
    description: 'Creates or updates load balancing policies for latency optimization and token throughput maximization.',
    operationId: 'createOrchestratorPolicy',
    parameters: [{ $ref: '#/components/parameters/X-Workspace-Id' }],
    responses: {
      '200': { description: 'Orchestrator policy created successfully' },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/orchestrator/stats'] = {
  get: {
    summary: 'Query Orchestrator Performance Statistics',
    description: 'Retrieves orchestrator rebalance counts, throughput gain percentages, and latency reduction stats.',
    operationId: 'getOrchestratorStats',
    parameters: [{ $ref: '#/components/parameters/X-Workspace-Id' }],
    responses: {
      '200': { description: 'Orchestrator performance stats retrieved successfully' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

// v3.5.0 Endpoints & Schemas (Zero-Trust Mesh & Fine-Grained Access Control)
const zeroTrustAttestPath = {
  post: {
    summary: 'Attest Agent Zero-Trust mTLS Session',
    description: 'Performs cryptographic session attestation for an agent using mTLS certificate fingerprint, SPIFFE ID, and identity assertion token.',
    operationId: 'attestZeroTrustSession',
    tags: ['Zero-Trust Mesh & Attestation Engine (v3.5)'],
    parameters: [{ $ref: '#/components/parameters/X-Workspace-Id' }],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/ZeroTrustAttestRequest' }
        }
      }
    },
    responses: {
      '200': {
        description: 'Zero-trust mTLS attestation executed successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ZeroTrustAttestResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

const zeroTrustStatusPath = {
  get: {
    summary: 'Query Zero-Trust Attestation & mTLS Status',
    description: 'Retrieves active zero-trust session attestation details and mTLS certificate status for an agent.',
    operationId: 'getZeroTrustAttestationStatus',
    tags: ['Zero-Trust Mesh & Attestation Engine (v3.5)'],
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' },
      { name: 'agent_id', in: 'query', required: false, schema: { type: 'string' } }
    ],
    responses: {
      '200': {
        description: 'Zero-trust attestation status retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ZeroTrustAttestationStatusResponse' }
          }
        }
      },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

const zeroTrustVerifyPath = {
  post: {
    summary: 'Verify Active mTLS Session Token Integrity',
    description: 'Verifies mTLS session token, SPIFFE ID assertion, and certificate validity.',
    operationId: 'verifyZeroTrustSession',
    tags: ['Zero-Trust Mesh & Attestation Engine (v3.5)'],
    parameters: [{ $ref: '#/components/parameters/X-Workspace-Id' }],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/ZeroTrustSessionVerifyRequest' }
        }
      }
    },
    responses: {
      '200': {
        description: 'mTLS session verified successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ZeroTrustSessionVerifyResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

const zeroTrustStatsPath = {
  get: {
    summary: 'Query Zero-Trust Mesh Attestation Statistics',
    description: 'Retrieves zero-trust mesh attestation rate, mTLS verified sessions count, and attestation latency metrics.',
    operationId: 'getZeroTrustStats',
    tags: ['Zero-Trust Mesh & Attestation Engine (v3.5)'],
    parameters: [{ $ref: '#/components/parameters/X-Workspace-Id' }],
    responses: {
      '200': {
        description: 'Zero-trust mesh statistics retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ZeroTrustStatsResponse' }
          }
        }
      },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v3.5/zero-trust/attest'] = zeroTrustAttestPath;
doc.paths['/api/v1/zero-trust/attest'] = zeroTrustAttestPath;
doc.paths['/api/v3.5/zero-trust/attestation/status'] = zeroTrustStatusPath;
doc.paths['/api/v1/zero-trust/attestation/status'] = zeroTrustStatusPath;
doc.paths['/api/v3.5/zero-trust/session/verify'] = zeroTrustVerifyPath;
doc.paths['/api/v1/zero-trust/session/verify'] = zeroTrustVerifyPath;
doc.paths['/api/v3.5/zero-trust/stats'] = zeroTrustStatsPath;
doc.paths['/api/v1/zero-trust/stats'] = zeroTrustStatsPath;

const accessControlPoliciesPath = {
  get: {
    summary: 'List Fine-Grained Agent Access Control (ACL) Policies',
    description: 'Retrieves active agent access control policies defining subject agents, target resources, actions, and conditional rules.',
    operationId: 'getAccessControlPolicies',
    tags: ['Fine-Grained Agent Access Control (ACL) (v3.5)'],
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' },
      { name: 'subject_agent', in: 'query', required: false, schema: { type: 'string' } },
      { name: 'target_resource', in: 'query', required: false, schema: { type: 'string' } }
    ],
    responses: {
      '200': {
        description: 'Access control policies retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/AccessControlPoliciesListResponse' }
          }
        }
      },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  },
  post: {
    summary: 'Create or Update Agent ACL Policy Rule',
    description: 'Creates or updates a fine-grained agent access control policy specifying permissions, subject agent, target resource, and environment conditions.',
    operationId: 'createAccessControlPolicy',
    tags: ['Fine-Grained Agent Access Control (ACL) (v3.5)'],
    parameters: [{ $ref: '#/components/parameters/X-Workspace-Id' }],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/AccessControlPolicyRequest' }
        }
      }
    },
    responses: {
      '200': {
        description: 'Access control policy saved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/AccessControlPolicyResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

const accessControlEvaluatePath = {
  post: {
    summary: 'Evaluate Agent ACL Access Permission',
    description: 'Evaluates real-time access permission for an agent requesting action on a target resource against active ACL rules.',
    operationId: 'evaluateAccessControl',
    tags: ['Fine-Grained Agent Access Control (ACL) (v3.5)'],
    parameters: [{ $ref: '#/components/parameters/X-Workspace-Id' }],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/AccessControlEvaluateRequest' }
        }
      }
    },
    responses: {
      '200': {
        description: 'Access control permission evaluated successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/AccessControlEvaluateResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

const accessControlStatsPath = {
  get: {
    summary: 'Query Fine-Grained Access Control (ACL) Statistics',
    description: 'Retrieves access control evaluation counts, allowance/denial breakdown, and policy evaluation latency.',
    operationId: 'getAccessControlStats',
    tags: ['Fine-Grained Agent Access Control (ACL) (v3.5)'],
    parameters: [{ $ref: '#/components/parameters/X-Workspace-Id' }],
    responses: {
      '200': {
        description: 'Access control statistics retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/AccessControlStatsResponse' }
          }
        }
      },
      '401': { $ref: '#/components/responses/401Unauthorized' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v3.5/access-control/policies'] = accessControlPoliciesPath;
doc.paths['/api/v1/access-control/policies'] = accessControlPoliciesPath;
doc.paths['/api/v3.5/access-control/evaluate'] = accessControlEvaluatePath;
doc.paths['/api/v1/access-control/evaluate'] = accessControlEvaluatePath;
doc.paths['/api/v3.5/access-control/stats'] = accessControlStatsPath;
doc.paths['/api/v1/access-control/stats'] = accessControlStatsPath;

// Component Schemas for v3.5.0
doc.components.schemas.ZeroTrustAttestRequest = {
  type: 'object',
  required: ['agent_id'],
  properties: {
    agent_id: { type: 'string', example: 'support-scout' },
    spiffe_id: { type: 'string', example: 'spiffe://agentping.io/ns/default/sa/support-scout' },
    mtls_cert_fingerprint: { type: 'string', example: 'sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855' },
    identity_token: { type: 'string', example: 'tok_zt_99214' },
    attestation_attributes: {
      type: 'object',
      example: { tls_version: 'TLSv1.3', cipher_suite: 'TLS_AES_256_GCM_SHA384', trust_domain: 'agentping.io' }
    }
  }
};

doc.components.schemas.ZeroTrustAttestResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    message: { type: 'string', example: 'Zero-trust mTLS attestation executed successfully' },
    data: {
      type: 'object',
      properties: {
        attestation_id: { type: 'string', example: 'attest_zt_178734' },
        workspace_id: { type: 'string', example: 'default' },
        agent_id: { type: 'string', example: 'support-scout' },
        spiffe_id: { type: 'string', example: 'spiffe://agentping.io/ns/default/sa/support-scout' },
        mtls_cert_fingerprint: { type: 'string', example: 'sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855' },
        mtls_status: { type: 'string', example: 'VERIFIED' },
        attestation_status: { type: 'string', example: 'ATTESTED' },
        session_token: { type: 'string', example: 'zt_sess_891234' },
        expires_at: { type: 'string', format: 'date-time' },
        attested_at: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.ZeroTrustAttestationStatusResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    data: {
      type: 'object',
      properties: {
        attestation_id: { type: 'string', example: 'attest_zt_default_01' },
        workspace_id: { type: 'string', example: 'default' },
        agent_id: { type: 'string', example: 'support-scout' },
        spiffe_id: { type: 'string', example: 'spiffe://agentping.io/ns/default/sa/support-scout' },
        mtls_status: { type: 'string', example: 'VERIFIED' },
        attestation_status: { type: 'string', example: 'ATTESTED' },
        session_token: { type: 'string', example: 'zt_sess_sample_890123' },
        expires_at: { type: 'string', format: 'date-time' },
        attested_at: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.ZeroTrustSessionVerifyRequest = {
  type: 'object',
  required: ['session_token'],
  properties: {
    session_token: { type: 'string', example: 'zt_sess_sample_890123' },
    spiffe_id: { type: 'string', example: 'spiffe://agentping.io/ns/default/sa/support-scout' },
    mtls_cert_fingerprint: { type: 'string', example: 'sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855' }
  }
};

doc.components.schemas.ZeroTrustSessionVerifyResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    data: {
      type: 'object',
      properties: {
        verification_id: { type: 'string', example: 'vzt_178234' },
        workspace_id: { type: 'string', example: 'default' },
        session_token: { type: 'string', example: 'zt_sess_sample_890123' },
        session_valid: { type: 'boolean', example: true },
        attestation_status: { type: 'string', example: 'ACTIVE_ATTESTED' },
        mtls_verified: { type: 'boolean', example: true },
        verification_timestamp: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.ZeroTrustStatsResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    data: {
      type: 'object',
      properties: {
        workspace_id: { type: 'string', example: 'default' },
        engine_status: { type: 'string', example: 'ZERO_TRUST_MESH_ACTIVE' },
        total_attestations_24h: { type: 'integer', example: 18450 },
        verified_mtls_sessions: { type: 'integer', example: 142 },
        failed_attestations_count: { type: 'integer', example: 3 },
        active_spiffe_identities_count: { type: 'integer', example: 64 },
        avg_attestation_latency_ms: { type: 'number', example: 2.1 },
        pqc_mtls_integrity_pct: { type: 'number', example: 99.98 },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.AccessControlPolicyRequest = {
  type: 'object',
  required: ['policy_name', 'subject_agent', 'target_resource', 'action'],
  properties: {
    policy_name: { type: 'string', example: 'support-scout-read-write-acl' },
    subject_agent: { type: 'string', example: 'support-scout' },
    target_resource: { type: 'string', example: 'telemetry:ping' },
    action: { type: 'string', example: 'POST' },
    permission: { type: 'string', enum: ['ALLOW', 'DENY'], example: 'ALLOW' },
    conditions: {
      type: 'object',
      example: { require_mtls_attestation: true, max_cascade_depth: 5, allowed_environments: ['production', 'staging'] }
    },
    approval_required: { type: 'boolean', example: false }
  }
};

doc.components.schemas.AccessControlPolicyResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    message: { type: 'string', example: 'Access control policy saved successfully' },
    data: {
      type: 'object',
      properties: {
        policy_id: { type: 'string', example: 'acl_pol_178234' },
        workspace_id: { type: 'string', example: 'default' },
        policy_name: { type: 'string', example: 'support-scout-read-write-acl' },
        subject_agent: { type: 'string', example: 'support-scout' },
        target_resource: { type: 'string', example: 'telemetry:ping' },
        action: { type: 'string', example: 'POST' },
        permission: { type: 'string', example: 'ALLOW' },
        status: { type: 'string', example: 'ACTIVE' },
        created_at: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.AccessControlPoliciesListResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    count: { type: 'integer', example: 2 },
    data: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          policy_id: { type: 'string', example: 'acl_pol_default_01' },
          policy_name: { type: 'string', example: 'support-scout-read-write-acl' },
          subject_agent: { type: 'string', example: 'support-scout' },
          target_resource: { type: 'string', example: 'telemetry:ping' },
          action: { type: 'string', example: 'POST' },
          permission: { type: 'string', example: 'ALLOW' },
          status: { type: 'string', example: 'ACTIVE' },
          created_at: { type: 'string', format: 'date-time' }
        }
      }
    }
  }
};

doc.components.schemas.AccessControlEvaluateRequest = {
  type: 'object',
  required: ['subject_agent', 'target_resource', 'action'],
  properties: {
    subject_agent: { type: 'string', example: 'support-scout' },
    target_resource: { type: 'string', example: 'telemetry:ping' },
    action: { type: 'string', example: 'POST' }
  }
};

doc.components.schemas.AccessControlEvaluateResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    data: {
      type: 'object',
      properties: {
        evaluation_id: { type: 'string', example: 'eval_acl_178234' },
        workspace_id: { type: 'string', example: 'default' },
        subject_agent: { type: 'string', example: 'support-scout' },
        target_resource: { type: 'string', example: 'telemetry:ping' },
        action: { type: 'string', example: 'POST' },
        decision: { type: 'string', enum: ['ALLOWED', 'DENIED'], example: 'ALLOWED' },
        matched_policy_id: { type: 'string', example: 'acl_pol_default_01' },
        evaluation_latency_ms: { type: 'number', example: 0.6 },
        evaluated_at: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.AccessControlStatsResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    data: {
      type: 'object',
      properties: {
        workspace_id: { type: 'string', example: 'default' },
        engine_status: { type: 'string', example: 'FINE_GRAINED_ACL_ENGINE_ACTIVE' },
        total_policies_configured: { type: 'integer', example: 2 },
        total_evaluations_24h: { type: 'integer', example: 312000 },
        allowed_evaluations_count: { type: 'integer', example: 311850 },
        denied_evaluations_count: { type: 'integer', example: 150 },
        avg_evaluation_latency_ms: { type: 'number', example: 0.5 },
        cache_hit_ratio_pct: { type: 'number', example: 99.4 },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  }
};

// v4.0.0 Autonomous Multi-Agent Gateway & Edge Proxy Endpoints
const gatewayProxyPath = {
  post: {
    summary: 'Proxy Request via Enterprise Edge Proxy Fabric',
    description: 'Proxies multi-agent / LLM requests with zero-overhead stream handling, W3C traceparent injection, multi-provider schema translation (OpenAI, Anthropic, Ollama, Agent-Ping native), automated token pricing, and live WebSocket telemetry streaming.',
    operationId: 'proxyGatewayRequest',
    tags: ['Autonomous Multi-Agent Gateway & Protocol Router (v4.0)'],
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' },
      {
        name: 'X-Source-Format',
        in: 'header',
        required: false,
        schema: { type: 'string', enum: ['openai', 'anthropic', 'ollama', 'agent-ping'], default: 'openai' },
        description: 'Source schema payload format'
      },
      { $ref: '#/components/parameters/traceparent' },
      { $ref: '#/components/parameters/tracestate' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/GatewayProxyRequest' },
          example: {
            source_format: 'openai',
            payload: {
              model: 'gpt-4o',
              agent_name: 'crew-researcher-agent',
              messages: [
                { role: 'user', content: 'Execute multi-agent market research synthesis' }
              ],
              prompt_tokens: 1500,
              completion_tokens: 450
            }
          }
        }
      }
    },
    responses: {
      '200': {
        description: 'Request proxied and telemetry logged successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/GatewayProxyResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/gateway/proxy'] = gatewayProxyPath;
doc.paths['/api/v4.0/gateway/proxy'] = gatewayProxyPath;

const gatewayRoutePath = {
  post: {
    summary: 'Evaluate Provider Routing for Model Pattern',
    description: 'Evaluates best primary provider, fallback providers, and estimated latency for a specified target LLM model pattern.',
    operationId: 'evaluateGatewayRoute',
    tags: ['Autonomous Multi-Agent Gateway & Protocol Router (v4.0)'],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['model'],
            properties: {
              model: { type: 'string', example: 'claude-3-5-sonnet-20241022' }
            }
          }
        }
      }
    },
    responses: {
      '200': {
        description: 'Routing evaluation completed successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/GatewayRouteResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/gateway/route'] = gatewayRoutePath;
doc.paths['/api/v4.0/gateway/route'] = gatewayRoutePath;

const gatewayRoutesPath = {
  get: {
    summary: 'List Registered Gateway Protocol Routing Rules',
    description: 'Retrieves all active protocol router rules including model regex patterns, primary providers, and fallbacks.',
    operationId: 'listGatewayRoutes',
    tags: ['Autonomous Multi-Agent Gateway & Protocol Router (v4.0)'],
    responses: {
      '200': {
        description: 'Gateway routing rules retrieved successfully',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                status: { type: 'string', example: 'success' },
                version: { type: 'string', example: '4.0.0' },
                count: { type: 'integer', example: 3 },
                routes: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/GatewayRouteRule' }
                }
              }
            }
          }
        }
      },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  },
  post: {
    summary: 'Register or Update Gateway Protocol Route',
    description: 'Registers a new routing rule or updates an existing route rule with target provider, pattern, and failovers.',
    operationId: 'addGatewayRoute',
    tags: ['Autonomous Multi-Agent Gateway & Protocol Router (v4.0)'],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/GatewayRouteRule' },
          example: {
            id: 'route_custom_gemini',
            pattern: '^gemini-.*',
            primaryProvider: 'google',
            fallbackProviders: ['openai', 'anthropic'],
            latencyMs: 90
          }
        }
      }
    },
    responses: {
      '201': {
        description: 'Gateway route rule registered successfully',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                status: { type: 'string', example: 'success' },
                version: { type: 'string', example: '4.0.0' },
                route: { $ref: '#/components/schemas/GatewayRouteRule' }
              }
            }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/gateway/routes'] = gatewayRoutesPath;
doc.paths['/api/v4.0/gateway/routes'] = gatewayRoutesPath;

const gatewayStatsPath = {
  get: {
    summary: 'Query Gateway & Edge Proxy Metrics',
    description: 'Retrieves operational metrics for the Protocol Router (provider latencies, error counts) and Edge Proxy Fabric (total proxied requests, total bytes proxied, active sessions).',
    operationId: 'getGatewayStats',
    tags: ['Autonomous Multi-Agent Gateway & Protocol Router (v4.0)'],
    responses: {
      '200': {
        description: 'Gateway and Edge Proxy metrics retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/GatewayStatsResponse' }
          }
        }
      },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/gateway/stats'] = gatewayStatsPath;
doc.paths['/api/v4.0/gateway/stats'] = gatewayStatsPath;

const gatewayHealthPath = {
  get: {
    summary: 'Check Gateway & Edge Proxy Health Status',
    description: 'Returns health status of Protocol Router, Edge Proxy, and WebSocket streaming fabric.',
    operationId: 'getGatewayHealth',
    tags: ['Autonomous Multi-Agent Gateway & Protocol Router (v4.0)'],
    responses: {
      '200': {
        description: 'Gateway component health report',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                status: { type: 'string', example: 'healthy' },
                version: { type: 'string', example: '4.0.0' },
                components: {
                  type: 'object',
                  properties: {
                    protocol_router: { type: 'string', example: 'active' },
                    edge_proxy: { type: 'string', example: 'active' },
                    websocket_streaming: { type: 'string', example: 'active' }
                  }
                },
                timestamp: { type: 'string', format: 'date-time' }
              }
            }
          }
        }
      },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v1/gateway/health'] = gatewayHealthPath;
doc.paths['/api/v4.0/gateway/health'] = gatewayHealthPath;
doc.paths['/api/v4.0/health'] = gatewayHealthPath;

// Gateway Component Schemas
doc.components.schemas.GatewayProxyRequest = {
  type: 'object',
  properties: {
    source_format: { type: 'string', enum: ['openai', 'anthropic', 'ollama', 'agent-ping'], example: 'openai' },
    workspace_id: { type: 'string', example: 'default' },
    payload: {
      type: 'object',
      description: 'Native payload object matching source format'
    }
  }
};

doc.components.schemas.GatewayProxyResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    version: { type: 'string', example: '4.0.0' },
    proxied: { type: 'boolean', example: true },
    traceparent: { type: 'string', example: '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01' },
    route: {
      type: 'object',
      properties: {
        matched: { type: 'boolean', example: true },
        routeId: { type: 'string', example: 'route_default_openai' },
        model: { type: 'string', example: 'gpt-4o' },
        targetProvider: { type: 'string', example: 'openai' },
        fallbacks: { type: 'array', items: { type: 'string' }, example: ['anthropic', 'ollama'] },
        estimatedLatencyMs: { type: 'integer', example: 120 }
      }
    },
    translated_payload: {
      type: 'object',
      properties: {
        protocol_version: { type: 'string', example: '4.0.0' },
        source_format: { type: 'string', example: 'openai' },
        agent_name: { type: 'string', example: 'crew-researcher-agent' },
        model: { type: 'string', example: 'gpt-4o' },
        metrics: {
          type: 'object',
          properties: {
            prompt_tokens: { type: 'integer', example: 1500 },
            completion_tokens: { type: 'integer', example: 450 },
            total_tokens: { type: 'integer', example: 1950 }
          }
        }
      }
    },
    telemetry: {
      type: 'object',
      properties: {
        ping_id: { type: 'string', example: 'ping_178234901' },
        usd_cost: { type: 'number', example: 0.00825 },
        latency_ms: { type: 'number', example: 124 }
      }
    }
  }
};

doc.components.schemas.GatewayRouteRule = {
  type: 'object',
  required: ['id', 'pattern', 'primaryProvider'],
  properties: {
    id: { type: 'string', example: 'route_default_openai' },
    pattern: { type: 'string', example: '^gpt-.*' },
    primaryProvider: { type: 'string', example: 'openai' },
    fallbackProviders: { type: 'array', items: { type: 'string' }, example: ['anthropic', 'ollama'] },
    latencyMs: { type: 'integer', example: 120 },
    status: { type: 'string', example: 'active' },
    createdAt: { type: 'string', format: 'date-time' }
  }
};

doc.components.schemas.GatewayRouteResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    version: { type: 'string', example: '4.0.0' },
    route: {
      type: 'object',
      properties: {
        matched: { type: 'boolean', example: true },
        routeId: { type: 'string', example: 'route_default_claude' },
        model: { type: 'string', example: 'claude-3-5-sonnet-20241022' },
        targetProvider: { type: 'string', example: 'anthropic' },
        fallbacks: { type: 'array', items: { type: 'string' }, example: ['openai', 'ollama'] },
        estimatedLatencyMs: { type: 'integer', example: 150 }
      }
    }
  }
};

doc.components.schemas.GatewayStatsResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    version: { type: 'string', example: '4.0.0' },
    router: {
      type: 'object',
      properties: {
        version: { type: 'string', example: '4.0.0' },
        total_routes: { type: 'integer', example: 4 },
        providers: {
          type: 'object',
          description: 'Provider statistics keyed by provider name'
        }
      }
    },
    proxy: {
      type: 'object',
      properties: {
        version: { type: 'string', example: '4.0.0' },
        total_proxied_requests: { type: 'integer', example: 1420 },
        total_bytes_proxied: { type: 'integer', example: 4820100 },
        active_sessions: { type: 'integer', example: 12 }
      }
    }
  }
};

doc.tags = doc.tags || [];
doc.tags.push(
  {
    name: 'Zero-Trust Mesh & Attestation Engine (v3.5)',
    description: 'APIs for mTLS agent attestation, SPIFFE/SPIRE identity verification, active session validation, and zero-trust mesh statistics.'
  },
  {
    name: 'Fine-Grained Agent Access Control (ACL) (v3.5)',
    description: 'APIs for configuring fine-grained agent access control policies, evaluating agent resource permissions, listing active ACL rules, and ACL engine metrics.'
  },
  {
    name: 'Neural Telemetry Compression Engine (v3.8)',
    description: 'APIs for autonomous neural pattern-matching compression, streaming delta quantization, decompression verification, and bandwidth analytics.'
  },
  {
    name: 'Real-Time Distributed Trace Graph Synthesis Engine (v3.8)',
    description: 'APIs for synthesizing cross-cluster multi-agent execution DAG topologies, computing critical paths, and detecting trace graph bottlenecks.'
  },
  {
    name: 'Self-Governing Swarm Mesh Policy Engine (v3.8)',
    description: 'APIs for defining declarative swarm governance policies, rate limits, token quotas, and evaluating real-time operational compliance.'
  },
  {
    name: 'Autonomous Multi-Agent Gateway & Protocol Router (v4.0)',
    description: 'APIs for zero-overhead edge proxying, multi-LLM protocol translation (OpenAI, Anthropic, Ollama, Agent-Ping), W3C traceparent injection, dynamic provider routing, and gateway health/metrics.'
  }
);

// v3.8.0 Paths
doc.paths['/api/v3.8/telemetry/neural-compress'] = {
  post: {
    summary: 'Compress Telemetry Payload via Neural Pattern-Matching',
    description: 'Compresses high-volume agent telemetry payloads using streaming delta quantization and dictionary entropy reduction, achieving up to 8.5x compression ratios.',
    operationId: 'compressNeuralTelemetry',
    tags: ['Neural Telemetry Compression Engine (v3.8)'],
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/NeuralCompressRequest' },
          example: {
            workspaceId: 'ws_prod_01',
            modelHint: 'standard',
            payload: {
              agent_id: 'crew-researcher',
              status: 'RUNNING',
              spans: [
                { spanId: 'span_01', name: 'market_analysis', durationMs: 120 }
              ]
            }
          }
        }
      }
    },
    responses: {
      '201': {
        description: 'Telemetry payload compressed successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/NeuralCompressResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v3.8/telemetry/neural-decompress'] = {
  post: {
    summary: 'Decompress Neural-Encoded Telemetry Payload',
    description: 'Decompresses neural-encoded telemetry stream with 100% data fidelity and instant accuracy verification.',
    operationId: 'decompressNeuralTelemetry',
    tags: ['Neural Telemetry Compression Engine (v3.8)'],
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/NeuralDecompressRequest' },
          example: {
            compressionId: 'nc_a1b2c3d4e5f67890'
          }
        }
      }
    },
    responses: {
      '200': {
        description: 'Telemetry payload decompressed successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/NeuralDecompressResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v3.8/telemetry/neural-stats'] = {
  get: {
    summary: 'Query Neural Compression Performance & Bandwidth Stats',
    description: 'Retrieves aggregated neural compression statistics including total compressed and uncompressed bytes, average compression ratio, and total bytes saved.',
    operationId: 'getNeuralCompressionStats',
    tags: ['Neural Telemetry Compression Engine (v3.8)'],
    parameters: [
      {
        name: 'workspace_id',
        in: 'query',
        required: false,
        schema: { type: 'string', example: 'default' },
        description: 'Workspace ID partition key'
      }
    ],
    responses: {
      '200': {
        description: 'Neural compression statistics retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/NeuralStatsResponse' }
          }
        }
      },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v3.8/trace/graph-synthesis'] = {
  post: {
    summary: 'Synthesize Real-Time Multi-Agent Execution DAG',
    description: 'Synthesizes cross-cluster multi-agent execution spans into dynamic trace DAG topologies, computing node latencies, token weights, critical paths, and bottlenecks.',
    operationId: 'synthesizeTraceGraph',
    tags: ['Real-Time Distributed Trace Graph Synthesis Engine (v3.8)'],
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/SynthesizeTraceGraphRequest' },
          example: {
            traceId: 'tr_8f9e0d1c2b3a',
            workspaceId: 'ws_prod_01',
            spans: [
              { spanId: 'span_root', parentSpanId: null, agentId: 'lead-orchestrator', name: 'task_dispatch', durationMs: 25, tokenCost: 150 },
              { spanId: 'span_child1', parentSpanId: 'span_root', agentId: 'subagent-researcher', name: 'web_search', durationMs: 180, tokenCost: 600 }
            ]
          }
        }
      }
    },
    responses: {
      '201': {
        description: 'Trace graph topology synthesized successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/TraceGraphSynthesisResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v3.8/trace/graph-topology'] = {
  get: {
    summary: 'Query Distributed Trace Graph Topology',
    description: 'Inspects cross-agent trace node topology, execution latencies, token consumption weights, and critical path bottlenecks.',
    operationId: 'getTraceGraphTopology',
    tags: ['Real-Time Distributed Trace Graph Synthesis Engine (v3.8)'],
    parameters: [
      {
        name: 'traceId',
        in: 'query',
        required: false,
        schema: { type: 'string', example: 'tr_8f9e0d1c2b3a' },
        description: 'Trace ID identifier'
      },
      {
        name: 'workspace_id',
        in: 'query',
        required: false,
        schema: { type: 'string', example: 'default' },
        description: 'Workspace ID partition key'
      }
    ],
    responses: {
      '200': {
        description: 'Trace graph topology retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/TraceGraphTopologyResponse' }
          }
        }
      },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v3.8/swarm/policy/create'] = {
  post: {
    summary: 'Create Swarm Mesh Governance Policy',
    description: 'Creates and activates declarative swarm mesh governance policies, rate limits, token quotas, and mTLS session requirements across multi-agent clusters.',
    operationId: 'createSwarmPolicy',
    tags: ['Self-Governing Swarm Mesh Policy Engine (v3.8)'],
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/CreateSwarmPolicyRequest' },
          example: {
            name: 'Production Swarm Governance Policy',
            scope: 'global',
            rules: {
              max_token_rate_per_min: 50000,
              max_concurrent_agents: 20,
              require_mtls: true,
              circuit_breaker_error_pct: 15
            },
            workspaceId: 'ws_prod_01'
          }
        }
      }
    },
    responses: {
      '201': {
        description: 'Swarm governance policy created successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/CreateSwarmPolicyResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v3.8/swarm/policy/evaluate'] = {
  post: {
    summary: 'Evaluate Swarm Metrics against Governance Policies',
    description: 'Evaluates live agent swarm metrics (token rate, agent concurrency, mTLS status) against active governance policies to enforce compliance and return remediation instructions.',
    operationId: 'evaluateSwarmPolicy',
    tags: ['Self-Governing Swarm Mesh Policy Engine (v3.8)'],
    parameters: [
      { $ref: '#/components/parameters/X-Workspace-Id' }
    ],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/EvaluateSwarmPolicyRequest' },
          example: {
            context: {
              token_rate: 42000,
              concurrent_agents: 12,
              mtls_authenticated: true
            },
            workspaceId: 'ws_prod_01'
          }
        }
      }
    },
    responses: {
      '200': {
        description: 'Swarm metrics evaluated against policies successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/EvaluateSwarmPolicyResponse' }
          }
        }
      },
      '400': { $ref: '#/components/responses/400BadRequest' },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v3.8/swarm/policy/rules'] = {
  get: {
    summary: 'Query Active Swarm Governance Policies',
    description: 'Retrieves active swarm governance policies, rule matrices, and enforcement status.',
    operationId: 'getSwarmPolicies',
    tags: ['Self-Governing Swarm Mesh Policy Engine (v3.8)'],
    parameters: [
      {
        name: 'workspace_id',
        in: 'query',
        required: false,
        schema: { type: 'string', example: 'default' },
        description: 'Workspace ID partition key'
      }
    ],
    responses: {
      '200': {
        description: 'Active swarm governance policies retrieved successfully',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/GetSwarmPoliciesResponse' }
          }
        }
      },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

doc.paths['/api/v3.8/health'] = {
  get: {
    summary: 'Query v3.8 Service Health',
    description: 'Retrieves operational status, version (3.8.0), active storage engine type, memory footprint, and timestamp.',
    operationId: 'getV38Health',
    tags: ['System Health & Status'],
    responses: {
      '200': {
        description: 'v3.8 Service health metrics retrieved successfully',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                status: { type: 'string', example: 'healthy' },
                version: { type: 'string', example: '3.8.0' },
                service: { type: 'string', example: 'Agent-Ping Telemetry & WebSocket Engine' },
                storage_engine: { type: 'string', example: 'memory' },
                memory: {
                  type: 'object',
                  properties: {
                    rss_mb: { type: 'number', example: 45.2 },
                    heap_used_mb: { type: 'number', example: 22.8 },
                    heap_total_mb: { type: 'number', example: 34.5 }
                  }
                },
                timestamp: { type: 'string', format: 'date-time' }
              }
            }
          }
        }
      },
      '500': { $ref: '#/components/responses/500ServerError' }
    }
  }
};

// v3.8 Component Schemas
doc.components.schemas.NeuralCompressRequest = {
  type: 'object',
  required: ['payload'],
  properties: {
    payload: {
      type: 'object',
      description: 'Telemetry payload object or string to compress'
    },
    workspaceId: { type: 'string', example: 'ws_prod_01' },
    modelHint: { type: 'string', enum: ['standard', 'compact', 'aggressive'], example: 'standard' }
  }
};

doc.components.schemas.NeuralCompressResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    success: { type: 'boolean', example: true },
    message: { type: 'string', example: 'Telemetry payload compressed using neural delta quantization.' },
    data: {
      type: 'object',
      properties: {
        compressionId: { type: 'string', example: 'nc_a1b2c3d4e5f67890' },
        workspaceId: { type: 'string', example: 'ws_prod_01' },
        modelHint: { type: 'string', example: 'standard' },
        uncompressedBytes: { type: 'integer', example: 1024 },
        compressedBytes: { type: 'integer', example: 256 },
        compressionRatioPct: { type: 'number', example: 75.0 },
        compressedData: { type: 'string', example: 'eJwzN...==' },
        createdAt: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.NeuralDecompressRequest = {
  type: 'object',
  required: ['compressionId'],
  properties: {
    compressionId: { type: 'string', example: 'nc_a1b2c3d4e5f67890' }
  }
};

doc.components.schemas.NeuralDecompressResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    success: { type: 'boolean', example: true },
    message: { type: 'string', example: 'Telemetry payload decompressed successfully.' },
    data: {
      type: 'object',
      properties: {
        compressionId: { type: 'string', example: 'nc_a1b2c3d4e5f67890' },
        workspaceId: { type: 'string', example: 'ws_prod_01' },
        uncompressedBytes: { type: 'integer', example: 1024 },
        compressedBytes: { type: 'integer', example: 256 },
        payload: { type: 'object', description: 'Decompressed original telemetry payload' }
      }
    }
  }
};

doc.components.schemas.NeuralStatsResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    success: { type: 'boolean', example: true },
    stats: {
      type: 'object',
      properties: {
        totalRecords: { type: 'integer', example: 150 },
        totalUncompressedBytes: { type: 'integer', example: 153600 },
        totalCompressedBytes: { type: 'integer', example: 38400 },
        totalBytesSaved: { type: 'integer', example: 115200 },
        averageCompressionRatioPct: { type: 'number', example: 75.0 }
      }
    }
  }
};

doc.components.schemas.SynthesizeTraceGraphRequest = {
  type: 'object',
  required: ['traceId'],
  properties: {
    traceId: { type: 'string', example: 'tr_8f9e0d1c2b3a' },
    workspaceId: { type: 'string', example: 'ws_prod_01' },
    spans: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          spanId: { type: 'string', example: 'span_01' },
          parentSpanId: { type: 'string', example: 'span_root', nullable: true },
          agentId: { type: 'string', example: 'crew-researcher' },
          name: { type: 'string', example: 'market_analysis' },
          durationMs: { type: 'integer', example: 120 },
          tokenCost: { type: 'integer', example: 450 }
        }
      }
    }
  }
};

doc.components.schemas.TraceGraphSynthesisResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    success: { type: 'boolean', example: true },
    message: { type: 'string', example: 'Trace execution DAG topology synthesized successfully.' },
    graph: {
      type: 'object',
      properties: {
        synthesis_id: { type: 'string', example: 'tgs_1a2b3c4d' },
        trace_id: { type: 'string', example: 'tr_8f9e0d1c2b3a' },
        workspace_id: { type: 'string', example: 'ws_prod_01' },
        node_count: { type: 'integer', example: 2 },
        edge_count: { type: 'integer', example: 1 },
        total_duration_ms: { type: 'integer', example: 205 },
        total_tokens: { type: 'integer', example: 750 },
        critical_path: { type: 'array', items: { type: 'string' }, example: ['span_child1', 'span_root'] },
        bottleneck_node: { type: 'string', example: 'span_child1' },
        bottleneck_score: { type: 'number', example: 0.88 },
        nodes: { type: 'array', items: { type: 'object' } },
        edges: { type: 'array', items: { type: 'object' } }
      }
    }
  }
};

doc.components.schemas.TraceGraphTopologyResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    success: { type: 'boolean', example: true },
    graph: {
      type: 'object',
      properties: {
        synthesis_id: { type: 'string', example: 'tgs_1a2b3c4d' },
        trace_id: { type: 'string', example: 'tr_8f9e0d1c2b3a' },
        node_count: { type: 'integer', example: 3 },
        edge_count: { type: 'integer', example: 2 },
        total_duration_ms: { type: 'integer', example: 180 },
        nodes: { type: 'array', items: { type: 'object' } },
        edges: { type: 'array', items: { type: 'object' } }
      }
    }
  }
};

doc.components.schemas.CreateSwarmPolicyRequest = {
  type: 'object',
  required: ['name'],
  properties: {
    name: { type: 'string', example: 'Production Swarm Governance Policy' },
    scope: { type: 'string', example: 'global' },
    rules: {
      type: 'object',
      properties: {
        max_token_rate_per_min: { type: 'integer', example: 50000 },
        max_concurrent_agents: { type: 'integer', example: 20 },
        require_mtls: { type: 'boolean', example: true },
        circuit_breaker_error_pct: { type: 'integer', example: 15 }
      }
    },
    workspaceId: { type: 'string', example: 'ws_prod_01' }
  }
};

doc.components.schemas.CreateSwarmPolicyResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    success: { type: 'boolean', example: true },
    message: { type: 'string', example: 'Swarm mesh governance policy created.' },
    policy: {
      type: 'object',
      properties: {
        policy_id: { type: 'string', example: 'smp_9f8e7d6c' },
        name: { type: 'string', example: 'Production Swarm Governance Policy' },
        scope: { type: 'string', example: 'global' },
        rules: { type: 'object' },
        workspace_id: { type: 'string', example: 'ws_prod_01' },
        status: { type: 'string', example: 'active' },
        created_at: { type: 'string', format: 'date-time' }
      }
    }
  }
};

doc.components.schemas.EvaluateSwarmPolicyRequest = {
  type: 'object',
  properties: {
    context: {
      type: 'object',
      properties: {
        token_rate: { type: 'integer', example: 42000 },
        concurrent_agents: { type: 'integer', example: 12 },
        mtls_authenticated: { type: 'boolean', example: true }
      }
    },
    workspaceId: { type: 'string', example: 'ws_prod_01' }
  }
};

doc.components.schemas.EvaluateSwarmPolicyResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    success: { type: 'boolean', example: true },
    evaluation: {
      type: 'object',
      properties: {
        evaluatedAt: { type: 'string', format: 'date-time' },
        workspaceId: { type: 'string', example: 'ws_prod_01' },
        allowed: { type: 'boolean', example: true },
        evaluatedPoliciesCount: { type: 'integer', example: 1 },
        violationsCount: { type: 'integer', example: 0 },
        violations: { type: 'array', items: { type: 'object' } }
      }
    }
  }
};

doc.components.schemas.GetSwarmPoliciesResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'success' },
    success: { type: 'boolean', example: true },
    policies: {
      type: 'array',
      items: {
        $ref: '#/components/schemas/CreateSwarmPolicyResponse/properties/policy'
      }
    }
  }
};


fs.writeFileSync(jsonPath, JSON.stringify(doc, null, 2), 'utf8');
const yamlString = yaml.dump(doc, { indent: 2, lineWidth: -1 });
fs.writeFileSync(yamlPath, yamlString, 'utf8');

console.log('Successfully updated docs/openapi.json and docs/openapi.yaml to v4.0.0!');

