const config = require('../config');

let pool = null;
let listenClient = null;

try {
  const { Pool } = require('pg');
  pool = new Pool(config.postgres);
  pool.on('error', (err) => {
    console.error('[PostgreSQL] Unexpected pool error:', err.message);
  });
} catch (e) {
  console.warn('[PostgreSQL] pg module not loaded. Database queries will be mocked/deferred.');
}

/**
 * Initializes PostgreSQL LISTEN for database-level telemetry events
 * @param {function} onNotificationCallback 
 */
let listenReconnectTimer = null;

async function setupPostgresListen(onNotificationCallback) {
  const listenConfig = config.directPostgres || config.postgres;

  async function connectListenClient() {
    try {
      const { Client } = require('pg');
      if (listenClient) {
        try { await listenClient.end(); } catch (e) {}
      }
      listenClient = new Client(listenConfig);

      listenClient.on('notification', (msg) => {
        if (msg.channel === 'agentping_telemetry_channel') {
          try {
            const payload = JSON.parse(msg.payload);
            onNotificationCallback(payload);
          } catch (e) {
            console.error('[PostgreSQL LISTEN] Failed to parse payload:', e.message);
          }
        }
      });

      listenClient.on('error', (err) => {
        console.warn('[PostgreSQL LISTEN] Client connection error:', err.message);
        scheduleReconnect();
      });

      listenClient.on('end', () => {
        console.warn('[PostgreSQL LISTEN] Connection ended, scheduling reconnect...');
        scheduleReconnect();
      });

      await listenClient.connect();
      await listenClient.query('LISTEN agentping_telemetry_channel');
      console.log('[PostgreSQL LISTEN] Subscribed to agentping_telemetry_channel via direct PostgreSQL connection');
    } catch (err) {
      console.warn('[PostgreSQL LISTEN] Database LISTEN subscription deferred:', err.message);
      scheduleReconnect();
    }
  }

  function scheduleReconnect() {
    if (listenReconnectTimer) return;
    listenReconnectTimer = setTimeout(() => {
      listenReconnectTimer = null;
      connectListenClient();
    }, 5000);
  }

  await connectListenClient();
}

/**
 * Executes a SQL query with parameters
 */
async function query(text, params) {
  if (!pool) {
    return { rows: [], rowCount: 0 };
  }
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    return res;
  } catch (error) {
    console.error('[PG Query Error]', { text, error: error.message });
    throw error;
  }
}

module.exports = {
  pool,
  query,
  setupPostgresListen
};
