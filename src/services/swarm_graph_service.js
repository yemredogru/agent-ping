const { StorageAdapter } = require('../db/storage_adapter');

class SwarmGraphService {
  async getSwarmGraph(workspaceId = 'default', options = {}) {
    const pings = await StorageAdapter.getPings({ workspace_id: workspaceId, limit: options.limit || 500 });

    const nodesMap = new Map();
    const edgesMap = new Map();

    for (const p of pings) {
      const agentId = p.agent_name || p.agent_id || 'unknown-agent';
      
      // Update Node
      if (!nodesMap.has(agentId)) {
        nodesMap.set(agentId, {
          id: agentId,
          label: agentId,
          status: p.status || 'RUNNING',
          total_pings: 0,
          total_tokens: 0,
          usd_cost: 0,
          error_count: 0,
          last_active_at: p.created_at
        });
      }

      const node = nodesMap.get(agentId);
      node.total_pings += 1;
      node.total_tokens += (p.prompt_tokens || 0) + (p.completion_tokens || 0);
      node.usd_cost += Number(p.usd_cost || 0);
      if (p.status === 'ERROR' || p.status === 'FAILED') {
        node.error_count += 1;
      }
      if (new Date(p.created_at) > new Date(node.last_active_at)) {
        node.last_active_at = p.created_at;
        node.status = p.status;
      }

      // Update Edge if parent agent specified
      const parentAgent = p.parent_agent_id || p.parent_agent_name || p.caller_agent;
      if (parentAgent && parentAgent !== agentId) {
        const edgeKey = `${parentAgent}->${agentId}`;
        if (!edgesMap.has(edgeKey)) {
          edgesMap.set(edgeKey, {
            id: edgeKey,
            source: parentAgent,
            target: agentId,
            call_count: 0,
            total_tokens: 0
          });
        }
        const edge = edgesMap.get(edgeKey);
        edge.call_count += 1;
        edge.total_tokens += (p.prompt_tokens || 0) + (p.completion_tokens || 0);
      }
    }

    const nodes = Array.from(nodesMap.values()).map(n => ({
      ...n,
      usd_cost: Number(n.usd_cost.toFixed(6)),
      error_rate: n.total_pings > 0 ? Number((n.error_count / n.total_pings).toFixed(4)) : 0
    }));

    const edges = Array.from(edgesMap.values());

    const totalErrors = nodes.reduce((acc, n) => acc + n.error_count, 0);
    const totalPings = nodes.reduce((acc, n) => acc + n.total_pings, 0);
    const overallErrorRate = totalPings > 0 ? totalErrors / totalPings : 0;

    let swarmHealth = 'HEALTHY';
    if (overallErrorRate > 0.2) {
      swarmHealth = 'CRITICAL';
    } else if (overallErrorRate > 0.05) {
      swarmHealth = 'DEGRADED';
    }

    return {
      workspace_id: workspaceId,
      swarm_health: swarmHealth,
      stats: {
        total_nodes: nodes.length,
        total_edges: edges.length,
        total_pings: totalPings,
        overall_error_rate: Number(overallErrorRate.toFixed(4))
      },
      nodes,
      edges,
      generated_at: new Date().toISOString()
    };
  }

  async getSwarmStatus(workspaceId = 'default') {
    const graph = await this.getSwarmGraph(workspaceId, { limit: 100 });
    const activeNodes = graph.nodes.filter(n => {
      const diffSec = (Date.now() - new Date(n.last_active_at).getTime()) / 1000;
      return diffSec < 300; // active within last 5 mins
    });

    return {
      workspace_id: workspaceId,
      status: graph.swarm_health,
      active_agents_count: activeNodes.length,
      total_registered_agents: graph.nodes.length,
      total_delegation_channels: graph.edges.length,
      overall_error_rate: graph.stats.overall_error_rate,
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = new SwarmGraphService();
