const express = require('express');
const cors = require('cors');
const apiRoutes = require('./routes/api');
const telemetryController = require('./controllers/telemetry_controller');
const telemetryService = require('./services/telemetry_service');

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging & Prometheus metrics counting middleware
app.use((req, res, next) => {
  telemetryService.incrementHttpRequestCount();
  if (process.env.NODE_ENV === 'development') {
    console.log(`[HTTP ${req.method}] ${req.url} - WS: ${req.headers['x-workspace-id'] || 'default'}`);
  }
  next();
});

// Health check endpoint at root level
const healthHandler = (req, res) => {
  const { StorageAdapter } = require('./db/storage_adapter');
  const memUsage = process.memoryUsage();
  res.status(200).json({
    status: 'healthy',
    version: '4.2.0',
    service: 'Agent-Ping Telemetry, Swarm Governance & Loop Deadlock Engine',
    storage_engine: StorageAdapter.getEngineType(),
    memory: {
      rss_mb: Math.round(memUsage.rss / 1024 / 1024 * 100) / 100,
      heap_used_mb: Math.round(memUsage.heapUsed / 1024 / 1024 * 100) / 100,
      heap_total_mb: Math.round(memUsage.heapTotal / 1024 / 1024 * 100) / 100
    },
    timestamp: new Date().toISOString()
  });
};

app.get('/health', healthHandler);
app.get('/v3.4/health', healthHandler);
app.get('/v3.5/health', healthHandler);
app.get('/v3.6/health', healthHandler);
app.get('/v3.7/health', healthHandler);
app.get('/v3.8/health', healthHandler);
app.get('/v3.9/health', healthHandler);
app.get('/v4.0/health', healthHandler);
app.get('/v4.1/health', healthHandler);
app.get('/api/v4.1/health', healthHandler);
app.get('/v4.2/health', healthHandler);
app.get('/api/v4.2/health', healthHandler);

// Prometheus metrics scraper endpoint at root level (http://localhost:3000/metrics)
app.get('/metrics', telemetryController.getPrometheusMetrics);

// API Routes
app.use('/api', apiRoutes);
app.use('/', apiRoutes);

// Fallback 404 handler
app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    code: 'ROUTE_NOT_FOUND',
    message: `Cannot ${req.method} ${req.originalUrl}`
  });
});

module.exports = app;
