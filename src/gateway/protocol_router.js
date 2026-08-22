/**
 * Agent-Ping v4.0.0 Autonomous Multi-Agent Gateway & Multi-LLM Protocol Router
 *
 * Provides schema translation between OpenAI, Anthropic, Ollama, and Agent-Ping formats,
 * along with dynamic provider routing, latency tracking, and failover management.
 */

class ProtocolRouter {
  constructor() {
    this.routes = new Map();
    this.providerStats = new Map();

    // Default built-in routes
    this.addRoute({
      id: 'route_default_openai',
      pattern: '^gpt-.*',
      primaryProvider: 'openai',
      fallbackProviders: ['anthropic', 'ollama'],
      latencyMs: 120
    });

    this.addRoute({
      id: 'route_default_claude',
      pattern: '^claude-.*',
      primaryProvider: 'anthropic',
      fallbackProviders: ['openai', 'ollama'],
      latencyMs: 150
    });

    this.addRoute({
      id: 'route_default_llama',
      pattern: '^(llama|ollama).*',
      primaryProvider: 'ollama',
      fallbackProviders: ['openai'],
      latencyMs: 80
    });
  }

  /**
   * Register or update a gateway route
   */
  addRoute(route) {
    if (!route.id || !route.pattern || !route.primaryProvider) {
      throw new Error('Route must specify id, pattern, and primaryProvider');
    }
    this.routes.set(route.id, {
      id: route.id,
      pattern: route.pattern,
      primaryProvider: route.primaryProvider,
      fallbackProviders: route.fallbackProviders || [],
      latencyMs: route.latencyMs || 100,
      status: 'active',
      createdAt: new Date().toISOString()
    });
    return this.routes.get(route.id);
  }

  /**
   * Get all registered routes
   */
  getRoutes() {
    return Array.from(this.routes.values());
  }

  /**
   * Remove a route by ID
   */
  removeRoute(id) {
    return this.routes.delete(id);
  }

  /**
   * Evaluate best provider route for a given model name
   */
  evalRoute(modelName) {
    for (const route of this.routes.values()) {
      const regex = new RegExp(route.pattern, 'i');
      if (regex.test(modelName)) {
        return {
          matched: true,
          routeId: route.id,
          model: modelName,
          targetProvider: route.primaryProvider,
          fallbacks: route.fallbackProviders,
          estimatedLatencyMs: route.latencyMs
        };
      }
    }

    // Default fallback route
    return {
      matched: false,
      routeId: 'route_fallback_generic',
      model: modelName,
      targetProvider: 'agent-ping-native',
      fallbacks: ['openai', 'anthropic'],
      estimatedLatencyMs: 100
    };
  }

  /**
   * Translate payload into unified Agent-Ping protocol schema
   */
  translatePayload(sourceFormat, payload) {
    let agentName = payload.agent_name || payload.user || 'agent_gateway_user';
    let model = payload.model || 'gpt-4o';
    let promptTokens = 0;
    let completionTokens = 0;
    let messages = payload.messages || [];

    if (sourceFormat === 'openai') {
      promptTokens = payload.prompt_tokens || (messages.reduce((acc, m) => acc + (m.content ? m.content.length : 0), 0) / 4) || 100;
      completionTokens = payload.completion_tokens || 50;
    } else if (sourceFormat === 'anthropic') {
      model = payload.model || 'claude-3-5-sonnet-20241022';
      promptTokens = payload.max_tokens ? Math.floor(payload.max_tokens * 0.7) : 120;
      completionTokens = payload.completion_tokens || 40;
    } else if (sourceFormat === 'ollama') {
      model = payload.model || 'llama3:latest';
      promptTokens = payload.prompt ? Math.floor(payload.prompt.length / 4) : 80;
      completionTokens = payload.completion_tokens || 30;
    } else {
      promptTokens = payload.prompt_tokens || 100;
      completionTokens = payload.completion_tokens || 50;
    }

    return {
      protocol_version: '4.0.0',
      source_format: sourceFormat,
      agent_name: agentName,
      model,
      metrics: {
        prompt_tokens: Math.round(promptTokens),
        completion_tokens: Math.round(completionTokens),
        total_tokens: Math.round(promptTokens + completionTokens)
      },
      messages,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Record telemetry statistics for provider execution
   */
  recordProviderStat(provider, latencyMs, success = true) {
    const stats = this.providerStats.get(provider) || { totalRequests: 0, totalErrors: 0, avgLatencyMs: 0 };
    stats.totalRequests += 1;
    if (!success) stats.totalErrors += 1;
    stats.avgLatencyMs = Math.round((stats.avgLatencyMs * (stats.totalRequests - 1) + latencyMs) / stats.totalRequests);
    this.providerStats.set(provider, stats);
  }

  /**
   * Get telemetry summary stats
   */
  getStats() {
    return {
      version: '4.0.0',
      total_routes: this.routes.size,
      providers: Object.fromEntries(this.providerStats)
    };
  }
}

module.exports = new ProtocolRouter();
