const http = require('http');
const app = require('./app');
const config = require('./config');
const { initWebSocketServer } = require('./websocket/server');
const pubSubAdapter = require('./pubsub/redis_adapter');
const { setupPostgresListen } = require('./db/postgres');

const { StorageAdapter } = require('./db/storage_adapter');

const server = http.createServer(app);

// Initialize WebSocket gateway
initWebSocketServer(server);

// Start listening
server.listen(config.port, async () => {
  console.log(`=======================================================`);
  console.log(`🚀 Agent-Ping Telemetry, Autonomous Swarm Governance & Deadlock Engine v4.1.0`);
  console.log(`📡 HTTP Server running on http://localhost:${config.port}/api`);
  console.log(`⚡ WebSocket Stream available at ws://localhost:${config.wsPort || config.port}${config.websocket.path}`);
  console.log(`=======================================================`);

  // Initialize Storage Adapter
  await StorageAdapter.init();

  // Connect Redis Pub/Sub
  await pubSubAdapter.connect();

  // Connect PostgreSQL LISTEN for database triggers
  await setupPostgresListen((eventData) => {
    if (eventData.workspace_id) {
      pubSubAdapter.publish(eventData.workspace_id, eventData);
    }
  });
});

process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    process.exit(0);
  });
});

module.exports = server;
