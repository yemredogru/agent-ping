import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
import { config } from './config.js';
import { Heartbeat, DeadlockDetector, MultiAgentMonitor } from './monitor.js';
import { Publisher } from './publisher.js';

const { Pool } = pg;

const app = express();
app.use(express.json());

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Serve static frontend files
app.use(express.static(path.resolve(__dirname, '../public')));

// PostgreSQL connection configuration
const poolConfig = config.db.connectionString
  ? { connectionString: config.db.connectionString }
  : {
      host: config.db.host,
      user: config.db.user,
      password: config.db.password,
      database: config.db.database,
      port: config.db.port
    };

const pool = new Pool(poolConfig);

// Database schema initialization
async function initDb() {
  const client = await pool.connect();
  try {
    // 1. monitored_llms
    await client.query(`
      CREATE TABLE IF NOT EXISTS monitored_llms (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        type VARCHAR(50) NOT NULL,
        url TEXT,
        api_key TEXT
      )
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
      )
    `);

    // 3. agents
    await client.query(`
      CREATE TABLE IF NOT EXISTS agents (
        id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        role VARCHAR(100),
        last_active TIMESTAMPTZ NOT NULL,
        status VARCHAR(50) NOT NULL
      )
    `);

    // 4. token_logs
    await client.query(`
      CREATE TABLE IF NOT EXISTS token_logs (
        id VARCHAR(100) PRIMARY KEY,
        agent_id VARCHAR(100) NOT NULL,
        model VARCHAR(100) NOT NULL,
        input_tokens INTEGER NOT NULL,
        output_tokens INTEGER NOT NULL,
        total_tokens INTEGER NOT NULL,
        cost NUMERIC(12, 6) NOT NULL,
        timestamp TIMESTAMPTZ NOT NULL
      )
    `);

    // 5. alerts
    await client.query(`
      CREATE TABLE IF NOT EXISTS alerts (
        id SERIAL PRIMARY KEY,
        type VARCHAR(100) NOT NULL,
        subject VARCHAR(100) NOT NULL,
        details TEXT NOT NULL,
        timestamp TIMESTAMPTZ NOT NULL
      )
    `);

    // Seed default Gemini model target if table is empty
    const res = await client.query('SELECT COUNT(*) FROM monitored_llms');
    if (parseInt(res.rows[0].count) === 0) {
      await client.query(`
        INSERT INTO monitored_llms (id, name, type, url, api_key)
        VALUES ($1, $2, $3, $4, $5)
      `, [
        'default-gemini', 
        'System Default Gemini 1.5 Flash', 
        'gemini', 
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent', 
        config.telegram.botToken
      ]);
    }

    console.log('[PostgreSQL] Database schemas initialized.');
  } catch (err) {
    console.error('[PostgreSQL] Database initialization error:', err);
    throw err;
  } finally {
    client.release();
  }
}

// Pricing constants per 1M tokens in USD
const PRICING_RATES = {
  // OpenAI Models
  'gpt-4o-mini': { input: 0.15, output: 0.60 },
  'gpt-4o': { input: 5.00, output: 15.00 },
  'gpt-4-turbo': { input: 10.00, output: 30.00 },
  'gpt-4': { input: 30.00, output: 60.00 },
  'gpt-3-5-turbo': { input: 0.50, output: 1.50 },

  // Gemini Models (normalized to dash instead of dot)
  'gemini-1-5-flash': { input: 0.075, output: 0.30 },
  'gemini-1-5-pro': { input: 1.25, output: 5.00 },
  'gemini-1-0-pro': { input: 0.50, output: 1.50 },

  // Anthropic Claude Models
  'claude-3-5-sonnet': { input: 3.00, output: 15.00 },
  'claude-3-opus': { input: 15.00, output: 75.00 },
  'claude-3-haiku': { input: 0.25, output: 1.25 },
  'claude-3-sonnet': { input: 3.00, output: 15.00 },

  // OpenRouter & Llama Models
  'llama-3-1-405b': { input: 2.66, output: 2.66 },
  'llama-3-1-70b': { input: 0.52, output: 0.75 },
  'llama-3-1-8b': { input: 0.055, output: 0.055 },
  'llama-3-70b': { input: 0.52, output: 0.75 },
  'llama-3-8b': { input: 0.055, output: 0.055 },
  'mixtral-8x7b': { input: 0.24, output: 0.24 },
  'mistral-large': { input: 2.00, output: 6.00 },
  'command-r-plus': { input: 2.50, output: 10.00 },
  'command-r': { input: 0.15, output: 0.60 },
  'deepseek-coder': { input: 0.14, output: 0.28 },
  'deepseek-chat': { input: 0.14, output: 0.28 },

  // Default Custom / OpenRouter Fallback Rate
  'default': { input: 1.00, output: 3.00 }
};

// Calculate cost based on model and token counts
function calculateTokenCost(model, inputTokens, outputTokens) {
  // Normalize dots in model names to hyphens (e.g. llama-3.1 -> llama-3-1)
  const normalizedModel = model.toLowerCase().replace(/\./g, '-');
  const modelKey = Object.keys(PRICING_RATES).find(key => 
    normalizedModel.includes(key)
  ) || 'default';
  
  const rates = PRICING_RATES[modelKey];
  const inputCost = (inputTokens / 1000000) * rates.input;
  const outputCost = (outputTokens / 1000000) * rates.output;
  return Number((inputCost + outputCost).toFixed(6));
}

// In-Memory status storage & instances
const heartbeat = new Heartbeat();
const agentMonitor = new MultiAgentMonitor();
const publisher = new Publisher();

let cachedStatusReport = {
  timestamp: new Date().toISOString(),
  healthy: true,
  checks: {
    llms: [],
    tools: { status: 'OK', details: 'Awaiting first run' },
    memory: { status: 'OK', details: 'Awaiting first run' }
  }
};

let previousHealthState = {}; // targetId/agentId -> status

// Active target monitor loader
async function getMonitoredTargets() {
  try {
    const res = await pool.query('SELECT id, name, type, url, api_key as "apiKey" FROM monitored_llms');
    return res.rows;
  } catch (err) {
    console.error('Error fetching monitored targets from database:', err);
    return [];
  }
}

// Core diagnostics pipeline runner
async function executeHealthCheck() {
  console.log(`[Monitor Server] Executing scheduled health diagnostics...`);
  try {
    const targets = await getMonitoredTargets();
    const report = await heartbeat.runDiagnostics(targets, config.telegram.botToken);
    
    // Check registered agents status from MultiAgentMonitor
    const agentUptimeThreshold = 180000; // 3 minutes timeout for active agent ping
    const auditReport = agentMonitor.checkAllStatuses(agentUptimeThreshold);

    // Save report cache
    cachedStatusReport = {
      ...report,
      agentsReport: auditReport
    };

    const now = new Date();

    // 1. Insert diagnostic result to uptime_logs
    await pool.query(`
      INSERT INTO uptime_logs (timestamp, healthy, llms_count, agents_count, unresponsive_count)
      VALUES ($1, $2, $3, $4, $5)
    `, [
      now,
      report.healthy && auditReport.unresponsiveCount === 0,
      targets.length,
      auditReport.totalAgents,
      auditReport.unresponsiveCount
    ]);

    // 2. Synchronize agent status changes back to agents table in database
    for (const [id, agent] of Object.entries(agentMonitor.agents)) {
      await pool.query(`
        INSERT INTO agents (id, name, role, last_active, status)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (id) DO UPDATE
        SET status = EXCLUDED.status
      `, [id, agent.name, agent.role, new Date(agent.lastActive), agent.status]);
    }
    
    // Evaluate status changes & trigger alerts
    const alertsToTrigger = [];

    // 1. LLM Status changes
    report.checks.llms.forEach(llm => {
      const prevStatus = previousHealthState[llm.id];
      if (prevStatus && prevStatus !== llm.status) {
        alertsToTrigger.push({
          type: 'LLM_STATUS_CHANGE',
          subject: llm.name,
          details: `Model status changed from ${prevStatus} to ${llm.status}. Details: ${llm.error || llm.details}`
        });
      }
      previousHealthState[llm.id] = llm.status;
    });

    // 2. Agent Offline changes
    auditReport.unresponsiveAgents.forEach(agent => {
      const prevStatus = previousHealthState[agent.id];
      if (prevStatus !== 'OFFLINE') {
        alertsToTrigger.push({
          type: 'AGENT_OFFLINE',
          subject: agent.name,
          details: `Agent '${agent.name}' (${agent.role}) has missed heartbeats and is now OFFLINE. Last active: ${new Date(agent.lastActive).toLocaleTimeString()}`
        });
      }
      previousHealthState[agent.id] = 'OFFLINE';
    });

    // Reset status for agents that returned to ACTIVE
    Object.entries(agentMonitor.agents).forEach(([id, agent]) => {
      if (agent.status === 'ACTIVE' && previousHealthState[id] === 'OFFLINE') {
        alertsToTrigger.push({
          type: 'AGENT_ONLINE',
          subject: agent.name,
          details: `Agent '${agent.name}' has re-connected and is now online (ACTIVE).`
        });
        previousHealthState[id] = 'ACTIVE';
      }
    });

    // Send Telegram alerts if needed
    for (const alert of alertsToTrigger) {
      const emoji = alert.type.includes('OFFLINE') || alert.type.includes('CRITICAL') ? '🚨' : '🟢';
      const telegramMsg = `
${emoji} **Agent-Monitor Alert**
**Tip**: ${alert.type}
**Konu**: ${alert.subject}
**Açıklama**: ${alert.details}
**Zaman**: ${now.toISOString()}
`.trim();
      
      await publisher.publish(telegramMsg);
      
      // Save alert to database
      await pool.query(`
        INSERT INTO alerts (type, subject, details, timestamp)
        VALUES ($1, $2, $3, $4)
      `, [alert.type, alert.subject, alert.details, now]);
    }

    console.log(`[Monitor Server] Health check finished. Status: ${report.healthy ? 'HEALTHY' : 'DEGRADED'}`);
  } catch (err) {
    console.error(`[Monitor Server] Error during health diagnostics:`, err);
  }
}

// API Routes

// 1. Get health status summary
app.get('/api/status', (req, res) => {
  res.json(cachedStatusReport);
});

// 2. Get history data (tokens, uptime logs, registered agents, alerts)
app.get('/api/data', async (req, res) => {
  try {
    const uptimeRes = await pool.query('SELECT timestamp, healthy, llms_count as "llmsCount", agents_count as "agentsCount", unresponsive_count as "unresponsiveCount" FROM uptime_logs ORDER BY timestamp ASC LIMIT 100');
    
    const tokenRes = await pool.query('SELECT id, agent_id as "agentId", model, input_tokens as "inputTokens", output_tokens as "outputTokens", total_tokens as "totalTokens", cost, timestamp FROM token_logs ORDER BY timestamp DESC LIMIT 1000');
    
    const alertRes = await pool.query('SELECT type, subject, details, timestamp FROM alerts ORDER BY timestamp DESC LIMIT 50');
    
    const agentRes = await pool.query('SELECT id, name, role, last_active as "lastActive", status FROM agents');
    
    const agentsMap = {};
    agentRes.rows.forEach(row => {
      agentsMap[row.id] = {
        name: row.name,
        role: row.role,
        lastActive: row.lastActive.getTime(), // Convert to epoch ms for frontend
        status: row.status
      };
    });

    res.json({
      uptimeLogs: uptimeRes.rows,
      tokenLogs: tokenRes.rows.map(row => ({
        ...row,
        cost: parseFloat(row.cost)
      })),
      alerts: alertRes.rows,
      agents: agentsMap
    });
  } catch (err) {
    console.error('Error fetching data from PostgreSQL:', err);
    res.status(500).json({ error: err.message });
  }
});

// 3. Trigger manual health check
app.post('/api/trigger-check', async (req, res) => {
  await executeHealthCheck();
  res.json(cachedStatusReport);
});

// 4. Manage LLM Targets
app.get('/api/config/llms', async (req, res) => {
  try {
    const dbRes = await pool.query('SELECT id, name, type, url, api_key as "apiKey" FROM monitored_llms');
    res.json(dbRes.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/config/llms', async (req, res) => {
  const { name, type, url, apiKey } = req.body;
  if (!name || !type) {
    return res.status(400).json({ error: 'Missing name or type fields.' });
  }

  try {
    const id = `llm-${Date.now()}`;
    const newTarget = { id, name, type, url: url || '', apiKey: apiKey || '' };
    
    await pool.query(
      'INSERT INTO monitored_llms (id, name, type, url, api_key) VALUES ($1, $2, $3, $4, $5)',
      [id, name, type, newTarget.url, newTarget.apiKey]
    );
    
    executeHealthCheck();
    res.status(201).json(newTarget);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/config/llms/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM monitored_llms WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Target not found.' });
    }
    executeHealthCheck();
    res.json({ message: 'Target removed successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Agent Reporting Endpoints
app.post('/api/log/ping', async (req, res) => {
  const { agentId, name, role } = req.body;
  if (!agentId) {
    return res.status(400).json({ error: 'Missing agentId' });
  }

  // Register heartbeat in MultiAgentMonitor (in-memory state machine)
  agentMonitor.pingAgent(agentId);
  if (name) agentMonitor.agents[agentId].name = name;
  if (role) agentMonitor.agents[agentId].role = role;

  try {
    // Upsert agent in PostgreSQL
    await pool.query(`
      INSERT INTO agents (id, name, role, last_active, status)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (id) DO UPDATE
      SET name = EXCLUDED.name,
          role = EXCLUDED.role,
          last_active = EXCLUDED.last_active,
          status = EXCLUDED.status
    `, [
      agentId,
      agentMonitor.agents[agentId].name,
      agentMonitor.agents[agentId].role,
      new Date(agentMonitor.agents[agentId].lastActive),
      agentMonitor.agents[agentId].status
    ]);

    res.json({ status: 'ACK', agent: agentMonitor.agents[agentId] });
  } catch (err) {
    console.error('Error logging ping to PostgreSQL:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/log/token', async (req, res) => {
  const { agentId, model, inputTokens, outputTokens } = req.body;
  if (!agentId || !model || inputTokens === undefined || outputTokens === undefined) {
    return res.status(400).json({ error: 'Missing required token log fields (agentId, model, inputTokens, outputTokens)' });
  }

  const cost = calculateTokenCost(model, inputTokens, outputTokens);
  const logId = `tok-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
  const now = new Date();

  try {
    await pool.query(`
      INSERT INTO token_logs (id, agent_id, model, input_tokens, output_tokens, total_tokens, cost, timestamp)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    `, [
      logId,
      agentId,
      model,
      parseInt(inputTokens),
      parseInt(outputTokens),
      parseInt(inputTokens) + parseInt(outputTokens),
      cost,
      now
    ]);

    console.log(`[Token Tracker] Logged ${parseInt(inputTokens) + parseInt(outputTokens)} tokens for agent '${agentId}' using '${model}' (Cost: $${cost})`);
    res.status(201).json({
      id: logId,
      agentId,
      model,
      inputTokens: parseInt(inputTokens),
      outputTokens: parseInt(outputTokens),
      totalTokens: parseInt(inputTokens) + parseInt(outputTokens),
      cost,
      timestamp: now.toISOString()
    });
  } catch (err) {
    console.error('Error logging tokens to PostgreSQL:', err);
    res.status(500).json({ error: err.message });
  }
});

// Load stored agents at startup
async function initStartup() {
  try {
    await initDb();
    
    // Rehydrate MultiAgentMonitor memory with active DB items
    const res = await pool.query('SELECT id, name, role, last_active as "lastActive", status FROM agents');
    res.rows.forEach(agent => {
      agentMonitor.agents[agent.id] = {
        name: agent.name,
        role: agent.role,
        lastActive: agent.lastActive.getTime(),
        status: agent.status
      };
      previousHealthState[agent.id] = agent.status;
    });

    // Initial diagnostics
    await executeHealthCheck();

    // Schedule monitoring check loop
    const intervalSeconds = 60;
    setInterval(executeHealthCheck, intervalSeconds * 1000);
  } catch (err) {
    console.error('Failed to initialize server startup:', err);
  }
}

// Start Server
app.listen(config.port, () => {
  console.log(`================================================================`);
  console.log(`🚀 Agent-Ping Advanced Monitor running on http://localhost:${config.port}`);
  console.log(`📡 Connected to PostgreSQL database backend.`);
  console.log(`================================================================`);
  initStartup();
});
