require('dotenv').config();

module.exports = {
  port: parseInt(process.env.PORT || '3000', 10),
  wsPort: parseInt(process.env.WS_PORT || process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  storageEngine: process.env.DB_DRIVER || process.env.STORAGE_ENGINE || 'postgres',
  sqlite: {
    dbPath: process.env.SQLITE_DB_PATH || ':memory:',
  },
  postgres: {
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/agent_ping',
    max: parseInt(process.env.PG_MAX_POOL || '20', 10),
    idleTimeoutMillis: parseInt(process.env.PG_IDLE_TIMEOUT_MS || '30000', 10),
    connectionTimeoutMillis: parseInt(process.env.PG_CONN_TIMEOUT_MS || '5000', 10),
  },
  directPostgres: {
    connectionString: process.env.DIRECT_DATABASE_URL ||
      (process.env.DATABASE_URL
        ? process.env.DATABASE_URL.replace(':6432', ':5432').replace('@pgbouncer:', '@postgres:')
        : 'postgresql://postgres:postgres@localhost:5432/agent_ping'),
  },
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
    pubSubChannelPrefix: process.env.REDIS_PUBSUB_PREFIX || 'agentping:telemetry:',
  },
  websocket: {
    path: '/ws/v1/telemetry',
    pingIntervalMs: parseInt(process.env.WS_PING_INTERVAL_MS || '30000', 10),
    clientTimeoutMs: parseInt(process.env.WS_CLIENT_TIMEOUT_MS || '65000', 10),
    maxPayloadBytes: 64 * 1024, // 64 KB
    maxSessionsPerWorkspace: parseInt(process.env.MAX_SESSIONS_PER_WORKSPACE || '10000', 10),
  },
  guardrails: {
    defaultLoopThreshold: 5,
    maxTokenBudgetDefault: 500000,
  }
};
