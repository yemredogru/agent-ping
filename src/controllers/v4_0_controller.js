/**
 * Agent-Ping v4.0.0 Gateway & Edge Proxy Controller
 */

const protocolRouter = require('../gateway/protocol_router');
const edgeProxy = require('../gateway/edge_proxy');

class V40Controller {
  /**
   * POST /api/v1/gateway/proxy, POST /api/v4.0/gateway/proxy
   */
  async handleProxy(req, res) {
    try {
      const workspaceId = req.headers['x-workspace-id'] || req.body.workspace_id || 'default';
      const sourceFormat = req.body.source_format || req.headers['x-source-format'] || 'openai';
      const payload = req.body.payload || req.body;

      const result = await edgeProxy.processProxyRequest(workspaceId, sourceFormat, payload, req.headers);
      return res.status(200).json(result);
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  /**
   * POST /api/v1/gateway/route, POST /api/v4.0/gateway/route
   */
  async handleRoute(req, res) {
    try {
      const { model } = req.body;
      if (!model) {
        return res.status(400).json({ status: 'error', message: 'model parameter is required' });
      }
      const route = protocolRouter.evalRoute(model);
      return res.status(200).json({
        status: 'success',
        version: '4.0.0',
        route
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  /**
   * GET /api/v1/gateway/routes, GET /api/v4.0/gateway/routes
   */
  async getRoutes(req, res) {
    try {
      const routes = protocolRouter.getRoutes();
      return res.status(200).json({
        status: 'success',
        version: '4.0.0',
        count: routes.length,
        routes
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  /**
   * POST /api/v1/gateway/routes, POST /api/v4.0/gateway/routes
   */
  async addRoute(req, res) {
    try {
      const { id, pattern, primaryProvider, fallbackProviders, latencyMs } = req.body;
      if (!id || !pattern || !primaryProvider) {
        return res.status(400).json({ status: 'error', message: 'id, pattern, and primaryProvider are required' });
      }
      const route = protocolRouter.addRoute({ id, pattern, primaryProvider, fallbackProviders, latencyMs });
      return res.status(201).json({
        status: 'success',
        version: '4.0.0',
        route
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  /**
   * GET /api/v1/gateway/stats, GET /api/v4.0/gateway/stats
   */
  async getStats(req, res) {
    try {
      const routerStats = protocolRouter.getStats();
      const proxyStats = edgeProxy.getStats();
      return res.status(200).json({
        status: 'success',
        version: '4.0.0',
        router: routerStats,
        proxy: proxyStats
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  /**
   * GET /api/v4.0/health, GET /api/v1/gateway/health
   */
  async getHealth(req, res) {
    try {
      return res.status(200).json({
        status: 'healthy',
        version: '4.0.0',
        components: {
          protocol_router: 'active',
          edge_proxy: 'active',
          websocket_streaming: 'active'
        },
        timestamp: new Date().toISOString()
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }
}

module.exports = new V40Controller();
