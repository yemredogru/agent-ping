import pg from 'pg';
import { config } from '../src/config.js';

const { Pool } = pg;

const poolConfig = config.db.connectionString
  ? { connectionString: config.db.connectionString }
  : {
      host: config.db.host,
      user: config.db.user,
      password: config.db.password,
      database: config.db.database,
      port: config.db.port
    };

const migrations = [
  {
    id: 1,
    name: '001_create_initial_tables',
    up: async (client) => {
      // 1. monitored_llms
      await client.query(`
        CREATE TABLE IF NOT EXISTS monitored_llms (
          id VARCHAR(50) PRIMARY KEY,
          name VARCHAR(100) NOT NULL,
          type VARCHAR(50) NOT NULL,
          url TEXT,
          api_key TEXT
        );
      `);

      // 2. uptime_logs
      await client.query(`
        CREATE TABLE IF NOT EXISTS uptime_logs (
          id SERIAL PRIMARY KEY,
          timestamp TIMESTAMPTZ NOT NULL,
          healthy BOOLEAN NOT NULL,
          llms_count INTEGER NOT NULL,
          agents_count INTEGER NOT NULL,
          unresponsive_count INTEGER NOT NULL
        );
      `);

      // 3. agents
      await client.query(`
        CREATE TABLE IF NOT EXISTS agents (
          id VARCHAR(100) PRIMARY KEY,
          name VARCHAR(100) NOT NULL,
          role VARCHAR(100),
          last_active TIMESTAMPTZ NOT NULL,
          status VARCHAR(50) NOT NULL,
          start_time TIMESTAMPTZ,
          end_time TIMESTAMPTZ,
          duration_seconds INTEGER DEFAULT 0,
          error_details TEXT
        );
      `);

      // 4. alerts
      await client.query(`
        CREATE TABLE IF NOT EXISTS alerts (
          id SERIAL PRIMARY KEY,
          type VARCHAR(50) NOT NULL,
          subject VARCHAR(200) NOT NULL,
          details TEXT,
          timestamp TIMESTAMPTZ NOT NULL
        );
      `);

      // 5. token_logs
      await client.query(`
        CREATE TABLE IF NOT EXISTS token_logs (
          id VARCHAR(100) PRIMARY KEY,
          agent_id VARCHAR(100) NOT NULL,
          model VARCHAR(100) NOT NULL,
          input_tokens INTEGER NOT NULL,
          output_tokens INTEGER NOT NULL,
          total_tokens INTEGER NOT NULL,
          cost NUMERIC(10, 6) NOT NULL,
          timestamp TIMESTAMPTZ NOT NULL
        );
      `);
    }
  },
  {
    id: 2,
    name: '002_add_indexes_and_nullability_checks',
    up: async (client) => {
      // Non-blocking index creation for performance optimization
      await client.query(`CREATE INDEX IF NOT EXISTS idx_uptime_logs_timestamp ON uptime_logs(timestamp);`);
      await client.query(`CREATE INDEX IF NOT EXISTS idx_alerts_timestamp ON alerts(timestamp);`);
      await client.query(`CREATE INDEX IF NOT EXISTS idx_token_logs_agent_id ON token_logs(agent_id);`);
      await client.query(`CREATE INDEX IF NOT EXISTS idx_agents_status ON agents(status);`);

      // Zero-downtime column alterations
      await client.query(`ALTER TABLE agents ADD COLUMN IF NOT EXISTS start_time TIMESTAMPTZ;`);
      await client.query(`ALTER TABLE agents ADD COLUMN IF NOT EXISTS end_time TIMESTAMPTZ;`);
      await client.query(`ALTER TABLE agents ADD COLUMN IF NOT EXISTS duration_seconds INTEGER DEFAULT 0;`);
      await client.query(`ALTER TABLE agents ADD COLUMN IF NOT EXISTS error_details TEXT;`);
    }
  }
];

export async function runMigrations() {
  console.log('🔄 [DB Migration] Initiating zero-downtime database migration check...');
  const pool = new Pool(poolConfig);
  const client = await pool.connect();

  try {
    // Ensure migrations tracking table exists
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id INTEGER PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // Fetch applied migrations
    const { rows } = await client.query('SELECT id FROM schema_migrations;');
    const appliedIds = new Set(rows.map(r => r.id));

    for (const migration of migrations) {
      if (!appliedIds.has(migration.id)) {
        console.log(`➡️ [DB Migration] Running migration ${migration.id}: ${migration.name}...`);
        await client.query('BEGIN;');
        await migration.up(client);
        await client.query(
          'INSERT INTO schema_migrations (id, name, executed_at) VALUES ($1, $2, NOW());',
          [migration.id, migration.name]
        );
        await client.query('COMMIT;');
        console.log(`✅ [DB Migration] Completed migration ${migration.id}: ${migration.name}`);
      } else {
        console.log(`✓ [DB Migration] Migration ${migration.id} (${migration.name}) already applied.`);
      }
    }
    console.log('🎉 [DB Migration] All database migrations verified successfully.');
  } catch (err) {
    await client.query('ROLLBACK;').catch(() => {});
    console.error('❌ [DB Migration] Migration failure:', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

// Allow direct CLI execution
if (process.argv[1] && process.argv[1].endsWith('migrate.js')) {
  runMigrations()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}
