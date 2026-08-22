/**
 * Agent-Ping v3.0.0 - Autonomous Multi-Cluster Agent Fabric Service
 * Real-time cluster node registration, dynamic health state tracking,
 * inter-node ping latency routing tables, and aggregate fabric topology graphs.
 */

class FabricService {
  constructor() {
    this.clusters = new Map();
    this.topologyGraph = new Map();
  }

  /**
   * Register or update a regional agent cluster node
   */
  registerClusterNode(clusterData = {}) {
    const {
      cluster_id,
      region = 'us-east-1',
      cluster_name = 'default-cluster',
      endpoint = 'http://localhost:3000',
      active_agents = 0,
      capacity = 100,
      metadata = {}
    } = clusterData;

    if (!cluster_id) {
      throw new Error('cluster_id is required for fabric node registration');
    }

    const timestamp = Date.now();
    const existing = this.clusters.get(cluster_id);

    const nodeRecord = {
      cluster_id,
      region,
      cluster_name,
      endpoint,
      active_agents,
      capacity,
      utilization_pct: Math.min(100, Math.round((active_agents / Math.max(capacity, 1)) * 100)),
      status: existing ? existing.status : 'HEALTHY',
      last_heartbeat_at: timestamp,
      registered_at: existing ? existing.registered_at : timestamp,
      ping_latency_ms: metadata.ping_latency_ms || Math.floor(Math.random() * 15) + 5,
      metadata
    };

    this.clusters.set(cluster_id, nodeRecord);
    this._recomputeTopology();

    return nodeRecord;
  }

  /**
   * Process periodic heartbeat from a cluster node
   */
  processHeartbeat(cluster_id, heartbeatData = {}) {
    const node = this.clusters.get(cluster_id);
    if (!node) {
      // Auto-register if heartbeat received for new node
      return this.registerClusterNode({ cluster_id, ...heartbeatData });
    }

    const timestamp = Date.now();
    node.last_heartbeat_at = timestamp;
    if (heartbeatData.active_agents !== undefined) node.active_agents = heartbeatData.active_agents;
    if (heartbeatData.capacity !== undefined) node.capacity = heartbeatData.capacity;
    if (heartbeatData.status) node.status = heartbeatData.status;

    node.utilization_pct = Math.min(100, Math.round((node.active_agents / Math.max(node.capacity, 1)) * 100));
    if (heartbeatData.ping_latency_ms !== undefined) {
      node.ping_latency_ms = heartbeatData.ping_latency_ms;
    }

    this.clusters.set(cluster_id, node);
    this._recomputeTopology();
    return node;
  }

  /**
   * List all registered cluster nodes in the multi-region fabric
   */
  listClusterNodes(filterRegion = null) {
    const timestamp = Date.now();
    const nodes = [];

    for (const [id, node] of this.clusters.entries()) {
      // Health check timeout: if no heartbeat in 30s, mark DEGRADED / UNREACHABLE
      const diffSec = (timestamp - node.last_heartbeat_at) / 1000;
      if (diffSec > 60) {
        node.status = 'UNREACHABLE';
      } else if (diffSec > 30) {
        node.status = 'DEGRADED';
      }

      if (!filterRegion || node.region === filterRegion) {
        nodes.push({ ...node });
      }
    }

    return nodes;
  }

  /**
   * Get aggregate multi-cluster fabric graph topology
   */
  getFabricTopology() {
    const nodes = this.listClusterNodes();
    const totalAgents = nodes.reduce((sum, n) => sum + n.active_agents, 0);
    const totalCapacity = nodes.reduce((sum, n) => sum + n.capacity, 0);
    const healthyCount = nodes.filter(n => n.status === 'HEALTHY').length;

    const regions = [...new Set(nodes.map(n => n.region))];
    const interNodeRoutes = [];

    // Generate inter-node routing paths
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const n1 = nodes[i];
        const n2 = nodes[j];
        const sameRegion = n1.region === n2.region;
        const latency = sameRegion ? Math.min(n1.ping_latency_ms, n2.ping_latency_ms) : n1.ping_latency_ms + n2.ping_latency_ms + 25;
        
        interNodeRoutes.push({
          source: n1.cluster_id,
          target: n2.cluster_id,
          latency_ms: latency,
          status: (n1.status === 'HEALTHY' && n2.status === 'HEALTHY') ? 'OPTIMAL' : 'SUB_OPTIMAL'
        });
      }
    }

    return {
      fabric_version: '3.0.0',
      total_clusters: nodes.length,
      total_active_agents: totalAgents,
      total_capacity: totalCapacity,
      global_utilization_pct: Math.min(100, Math.round((totalAgents / Math.max(totalCapacity, 1)) * 100)),
      healthy_clusters: healthyCount,
      regions_count: regions.length,
      regions,
      nodes,
      inter_node_routes: interNodeRoutes,
      generated_at: new Date().toISOString()
    };
  }

  _recomputeTopology() {
    // Internal helper for graph state synchronization
    const topology = this.getFabricTopology();
    this.topologyGraph.set('current', topology);
  }
}

module.exports = new FabricService();
