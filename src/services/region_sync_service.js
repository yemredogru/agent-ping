/**
 * Multi-Region Edge Ingestion & Region Node Registry Service
 * Agent-Ping v2.1.0
 */

const regionNodes = new Map();

// Default seed nodes for multi-region mesh topology
const DEFAULT_SEED_NODES = [
  { id: 'node-us-east-1a', region: 'us-east-1', hostname: 'us-east-edge-1.agent-ping.io', status: 'HEALTHY', active_sessions: 1250 },
  { id: 'node-us-west-2a', region: 'us-west-2', hostname: 'us-west-edge-1.agent-ping.io', status: 'HEALTHY', active_sessions: 980 },
  { id: 'node-eu-west-1a', region: 'eu-west-1', hostname: 'eu-west-edge-1.agent-ping.io', status: 'HEALTHY', active_sessions: 1420 },
  { id: 'node-ap-northeast-1a', region: 'ap-northeast-1', hostname: 'ap-northeast-edge-1.agent-ping.io', status: 'HEALTHY', active_sessions: 640 }
];

// Seed default nodes on module load
DEFAULT_SEED_NODES.forEach(node => {
  regionNodes.set(node.id, {
    ...node,
    last_heartbeat_at: new Date().toISOString(),
    created_at: new Date().toISOString()
  });
});

/**
 * Registers or updates a region node in the global mesh
 * @param {object} nodeData { id, region, hostname, status, active_sessions }
 */
function registerRegionNode(nodeData) {
  const nodeId = nodeData.id || `node-${nodeData.region || 'us-east-1'}-${Math.random().toString(36).substr(2, 4)}`;
  const nodeRecord = {
    id: nodeId,
    region: nodeData.region || 'us-east-1',
    hostname: nodeData.hostname || `edge-${nodeId}.agent-ping.io`,
    status: nodeData.status || 'HEALTHY',
    active_sessions: parseInt(nodeData.active_sessions || 0, 10),
    last_heartbeat_at: new Date().toISOString(),
    created_at: regionNodes.has(nodeId) ? regionNodes.get(nodeId).created_at : new Date().toISOString()
  };

  regionNodes.set(nodeId, nodeRecord);
  return nodeRecord;
}

/**
 * Updates node heartbeat and session count
 * @param {string} nodeId 
 * @param {string} status 
 * @param {number} activeSessions 
 */
function heartbeatRegionNode(nodeId, status = 'HEALTHY', activeSessions = null) {
  if (!regionNodes.has(nodeId)) {
    return registerRegionNode({ id: nodeId, status, active_sessions: activeSessions || 0 });
  }

  const existing = regionNodes.get(nodeId);
  existing.status = status;
  if (activeSessions !== null) {
    existing.active_sessions = parseInt(activeSessions, 10);
  }
  existing.last_heartbeat_at = new Date().toISOString();
  regionNodes.set(nodeId, existing);
  return existing;
}

/**
 * Retrieves registered region nodes with optional region filtering
 * @param {string} regionFilter 
 */
function getRegionNodes(regionFilter = null) {
  const nodes = Array.from(regionNodes.values());
  if (regionFilter) {
    return nodes.filter(n => n.region.toLowerCase() === regionFilter.toLowerCase());
  }
  return nodes;
}

/**
 * Generates region-aware tracestate string for W3C tracecontext headers
 * @param {string} region 
 * @param {string} nodeId 
 */
function generateRegionalTracestate(region = 'us-east-1', nodeId = 'edge-01') {
  return `agentping_region=${region},agentping_node=${nodeId},sync_ts=${Date.now()}`;
}

module.exports = {
  registerRegionNode,
  heartbeatRegionNode,
  getRegionNodes,
  generateRegionalTracestate,
  DEFAULT_SEED_NODES
};
