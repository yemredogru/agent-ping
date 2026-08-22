import { EventEmitter } from 'events';

export interface ClientOptions {
  baseUrl?: string;
  serverUrl?: string;
  workspaceId?: string;
  apiKey?: string;
  agentId?: string;
  websocketOptions?: WebSocketClientOptions;
}

export interface PingOptions {
  workspace_id?: string;
  agent_name?: string;
  agent_id?: string;
  task_id?: string;
  status?: string;
  model?: string;
  prompt_tokens?: number;
  completion_tokens?: number;
  output_snippet?: string;
  latency_ms?: number;
  [key: string]: any;
}

export interface TokenMetrics {
  model: string;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  prompt_cost_usd: number;
  completion_cost_usd: number;
  total_cost_usd: number;
  latency_ms: number;
}

export interface GuardrailStatus {
  action: 'PASS' | 'WARN' | 'KILL_SIGNAL' | 'PAUSE';
  reason?: string | null;
}

export interface TelemetryEvent {
  event_id: string;
  event_type: 'TOKEN_STREAM' | 'GUARDRAIL_ALERT' | 'LOG_STREAM' | 'SYSTEM_ACK' | 'PONG' | string;
  timestamp: string;
  workspace_id: string;
  agent_id: string;
  agent_name?: string;
  task_id?: string;
  status?: string;
  metrics?: TokenMetrics;
  guardrails?: GuardrailStatus;
  payload?: any;
  [key: string]: any;
}

export interface PingResponse {
  status: 'success' | 'error';
  message: string;
  data: TelemetryEvent;
}

export interface BroadcastOptions {
  workspace_id?: string;
  event_type?: string;
  message?: string;
  agent_id?: string;
  data?: Record<string, any>;
  payload?: Record<string, any>;
}

export interface BroadcastResponse {
  status: 'success' | 'error';
  message: string;
  data: TelemetryEvent;
}

export interface StreamStatsResponse {
  status: 'success' | 'error';
  data: {
    totalActiveSessions: number;
    totalWorkspaces: number;
    workspaceSessions: Record<string, number>;
  };
}

export interface HealthResponse {
  status: string;
  version: string;
  service: string;
  timestamp: string;
}

export interface WebSocketClientOptions {
  serverUrl?: string;
  workspaceId?: string;
  agentId?: string;
  eventTypes?: string[];
  autoReconnect?: boolean;
}

export interface TelemetryFilterOptions {
  agentId?: string;
  eventTypes?: string[];
}

export class AgentPingWebSocketClient extends EventEmitter {
  constructor(options?: WebSocketClientOptions);
  connect(): void;
  updateFilters(filters?: TelemetryFilterOptions): void;
  ping(): void;
  disconnect(): void;
  isConnected: boolean;
}

export class AgentPingClient extends EventEmitter {
  constructor(options?: ClientOptions);
  baseUrl: string;
  workspaceId: string;
  apiKey?: string | null;
  agentId?: string | null;
  wsClient?: AgentPingWebSocketClient | null;

  sendPing(pingData?: PingOptions): Promise<PingResponse>;
  broadcast(eventData?: BroadcastOptions): Promise<BroadcastResponse>;
  getStreamStats(): Promise<StreamStatsResponse>;
  getHealth(): Promise<HealthResponse>;
  getEvents(options?: Record<string, any>): Promise<any>;
  getPings(options?: Record<string, any>): Promise<any>;

  connectWebSocket(wsOptions?: WebSocketClientOptions): AgentPingWebSocketClient;
  updateWebSocketFilters(filters?: TelemetryFilterOptions): void;
  disconnectWebSocket(): void;

  startTelemetryReplay(replayData?: Record<string, any>): Promise<any>;
  getTelemetryReplays(query?: Record<string, any>): Promise<any>;
  registerSyntheticProbe(probeData?: Record<string, any>): Promise<any>;
  getSyntheticProbes(query?: Record<string, any>): Promise<any>;
  executeSyntheticProbe(probeData?: Record<string, any>): Promise<any>;
  registerAnomalyRemediationPolicy(policyData?: Record<string, any>): Promise<any>;
  getAnomalyRemediationPolicies(query?: Record<string, any>): Promise<any>;
  triggerAnomalyRemediation(triggerData?: Record<string, any>): Promise<any>;
  registerEdgeMeshNode(nodeData?: Record<string, any>): Promise<any>;
  getEdgeMeshNodes(query?: Record<string, any>): Promise<any>;
  recordEdgeMeshSync(syncData?: Record<string, any>): Promise<any>;
  getEdgeMeshStats(query?: Record<string, any>): Promise<any>;
  ingestCollectorSpan(spanData?: Record<string, any>): Promise<any>;
  getCollectorSpans(query?: Record<string, any>): Promise<any>;
  recordTraceAggregation(aggData?: Record<string, any>): Promise<any>;
  getDistributedTraceTree(traceId: string): Promise<any>;
  submitHealthConsensusVote(voteData?: Record<string, any>): Promise<any>;
  getHealthConsensusVotes(query?: Record<string, any>): Promise<any>;
  evaluateHealthConsensusQuorum(targetNodeId: string): Promise<any>;

}

export function createClient(options?: ClientOptions): AgentPingClient;
