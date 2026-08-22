/**
 * Agent-Ping v3.6.0 Autonomous Edge Telemetry Mesh Federation Service
 * 
 * Manages edge cluster node registration, heartbeat attestation, inter-cluster
 * state synchronization, and global mesh topology monitoring.
 */

const { StorageAdapter } = require('../db/storage_adapter');

class EdgeMeshFederationService {
  constructor(storageAdapter = StorageAdapter) {
    this.storageAdapter = storageAdapter;
    this.nodes = new Map(); // nodeId -> node object
    this.clusterStates = new Map(); // clusterId -> state object
  }

  setStorageAdapter(adapter) {
    this.storageAdapter = adapter;
  }

  /**
   * Register or update an edge mesh node within a cluster.
   */
  async registerEdgeNode(payload = {}) {
    const nodeId = payload.nodeId || payload.node_id || `edge_node_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const clusterId = payload.clusterId || payload.cluster_id || 'default-cluster';
    const region = payload.region || 'us-east-1';
    const ipAddress = payload.ipAddress || payload.ip_address || '127.0.0.1';
    const capabilities = Array.isArray(payload.capabilities) ? payload.capabilities : ['telemetry', 'trace-aggregation', 'consensus-voting'];
    const status = payload.status || 'healthy';
    const workspaceId = payload.workspaceId || payload.workspace_id || 'default';

    const node = {
      nodeId,
      clusterId,
      region,
      ipAddress,
      capabilities,
      status,
      workspaceId,
      metadata: payload.metadata || {},
      registeredAt: new Date().toISOString(),
      lastHeartbeatAt: new Date().toISOString()
    };

    this.nodes.set(nodeId, node);

    if (this.storageAdapter && typeof this.storageAdapter.saveEdgeMeshNode === 'function') {
      try {
        await this.storageAdapter.saveEdgeMeshNode(node);
      } catch (e) {
        // Fallback to memory
      }
    }

    return node;
  }

  /**
   * Retrieve an edge node by ID.
   */
  async getEdgeNode(nodeId) {
    if (this.storageAdapter && typeof this.storageAdapter.getEdgeMeshNode === 'function') {
      try {
        const persisted = await this.storageAdapter.getEdgeMeshNode(nodeId);
        if (persisted) return persisted;
      } catch (e) {
        // Fallback
      }
    }
    return this.nodes.get(nodeId) || null;
  }

  /**
   * Sync telemetry & cluster state across federated edge clusters.
   */
  async syncMeshState(payload = {}) {
    const clusterId = payload.clusterId || payload.cluster_id || 'default-cluster';
    const workspaceId = payload.workspaceId || payload.workspace_id || 'default';
    const activeAgents = payload.activeAgents || payload.active_agents || 0;
    const totalPings = payload.totalPings || payload.total_pings || 0;
    const latencyMs = payload.latencyMs || payload.latency_ms || 10;
    const syncToken = payload.syncToken || payload.sync_token || `sync_${Date.now()}`;

    const state = {
      clusterId,
      workspaceId,
      activeAgents,
      totalPings,
      latencyMs,
      syncToken,
      syncedAt: new Date().toISOString()
    };

    this.clusterStates.set(clusterId, state);

    if (this.storageAdapter && typeof this.storageAdapter.saveEdgeMeshSync === 'function') {
      try {
        await this.storageAdapter.saveEdgeMeshSync(state);
      } catch (e) {
        // Fallback
      }
    }

    return state;
  }

  /**
   * Get edge mesh topology and cluster summary statistics.
   */
  async getTopology(workspaceId = null) {
    let nodeList = Array.from(this.nodes.values());
    let clusterList = Array.from(this.clusterStates.values());

    if (this.storageAdapter && typeof this.storageAdapter.getEdgeMeshTopology === 'function') {
      try {
        const dbTopo = await this.storageAdapter.getEdgeMeshTopology(workspaceId);
        if (dbTopo) return dbTopo;
      } catch (e) {
        // Fallback
      }
    }

    if (workspaceId) {
      nodeList = nodeList.filter(n => n.workspaceId === workspaceId);
      clusterList = clusterList.filter(c => c.workspaceId === workspaceId);
    }

    const healthyNodes = nodeList.filter(n => n.status === 'healthy').length;
    const regions = Array.from(new Set(nodeList.map(n => n.region)));
    const clusters = Array.from(new Set(nodeList.map(n => n.clusterId)));

    return {
      workspaceId: workspaceId || 'all',
      totalNodes: nodeList.length,
      healthyNodes,
      activeClusters: clusters.length,
      regions,
      nodes: nodeList,
      clusters: clusterList,
      federationVersion: 'v3.6.0-EdgeMesh',
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = new EdgeMeshFederationService();
