/**
 * Agent-Ping v3.9.0 Telemetry Streaming, Multi-Database Abstraction Layer & SDK Controller
 */

const { DatabaseFactory, StorageAdapter } = require('../db');
const sessionManager = require('../websocket/session_manager');

class V39Controller {
  /**
   * GET /api/v3.9/telemetry/stream/channels
   */
  async getStreamChannels(req, res) {
    try {
      const stats = sessionManager.getStats();
      return res.status(200).json({
        status: 'success',
        version: '3.9.0',
        websocket_endpoints: ['/ws', '/ws/telemetry', '/ws/v1/telemetry'],
        channels: ['HEARTBEAT', 'TOKEN_STREAM', 'GUARDRAIL_ALERT', 'LOG_STREAM'],
        stats
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  /**
   * GET /api/v3.9/db/drivers
   */
  async getRegisteredDrivers(req, res) {
    try {
      const drivers = DatabaseFactory.getRegisteredDrivers();
      return res.status(200).json({
        status: 'success',
        version: '3.9.0',
        active_engine: StorageAdapter.getEngineType(),
        registered_drivers: drivers
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  /**
   * GET /api/v3.9/db/driver/status
   */
  async getDriverStatus(req, res) {
    try {
      const defaultDriver = DatabaseFactory.getDefaultDriver();
      const healthy = await defaultDriver.isHealthy();
      return res.status(200).json({
        status: 'success',
        version: '3.9.0',
        engine: defaultDriver.getEngineType(),
        healthy,
        initialized: defaultDriver.isInitialized
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  /**
   * POST /api/v3.9/db/driver/switch
   */
  async switchDriver(req, res) {
    try {
      const { engine, options } = req.body;
      if (!engine) {
        return res.status(400).json({ status: 'error', message: 'engine parameter is required' });
      }
      await StorageAdapter.setEngine(engine, options || {});
      return res.status(200).json({
        status: 'success',
        message: `Switched active database engine to ${engine}`,
        active_engine: StorageAdapter.getEngineType()
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  /**
   * GET /api/v3.9/sdk/config
   */
  async getSdkConfig(req, res) {
    try {
      return res.status(200).json({
        status: 'success',
        version: '3.9.0',
        packages: {
          node_ts: '@agent-ping/sdk',
          python: 'agent-ping-sdk'
        },
        capabilities: [
          'realtime_websocket_telemetry',
          'multi_database_abstraction',
          'token_usd_pricing',
          'w3c_trace_context',
          'circuit_breakers'
        ]
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  /**
   * GET /api/v3.9/health
   */
  async getHealth(req, res) {
    const memUsage = process.memoryUsage();
    return res.status(200).json({
      status: 'healthy',
      version: '3.9.0',
      service: 'Agent-Ping Real-Time WebSocket Telemetry Engine & Multi-DB Fabric',
      storage_engine: StorageAdapter.getEngineType(),
      memory: {
        rss_mb: Math.round(memUsage.rss / 1024 / 1024 * 100) / 100,
        heap_used_mb: Math.round(memUsage.heapUsed / 1024 / 1024 * 100) / 100
      },
      timestamp: new Date().toISOString()
    });
  }
}

module.exports = new V39Controller();
