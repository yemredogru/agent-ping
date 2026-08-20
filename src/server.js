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

// Global API Request Logger Middleware
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) {
    const start = Date.now();
    const timeStr = new Date().toLocaleTimeString();
    const bodyInfo = req.body && Object.keys(req.body).length > 0 
      ? ` | Gövde: ${JSON.stringify(req.body)}` 
      : '';

    console.log(`[HTTP API] 📥 [${timeStr}] ${req.method} ${req.originalUrl}${bodyInfo}`);

    res.on('finish', () => {
      const duration = Date.now() - start;
      const statusIcon = res.statusCode >= 400 ? '❌' : '✅';
      console.log(`[HTTP API] 📤 [${timeStr}] ${statusIcon} ${req.method} ${req.originalUrl} -> HTTP ${res.statusCode} (${duration}ms)`);
    });
  }
  next();
});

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
        status VARCHAR(50) NOT NULL,
        start_time TIMESTAMPTZ,
        end_time TIMESTAMPTZ,
        duration_seconds INTEGER DEFAULT 0,
        error_details TEXT
      )
    `);

    // Ensure columns exist if table was already created
    await client.query(`
      ALTER TABLE agents ADD COLUMN IF NOT EXISTS start_time TIMESTAMPTZ;
      ALTER TABLE agents ADD COLUMN IF NOT EXISTS end_time TIMESTAMPTZ;
      ALTER TABLE agents ADD COLUMN IF NOT EXISTS duration_seconds INTEGER DEFAULT 0;
      ALTER TABLE agents ADD COLUMN IF NOT EXISTS error_details TEXT;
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
export const PRICING_RATES = {
  // 2026 Flagship & Reasoning Models
  'claude-3-7-sonnet': { input: 3.00, output: 15.00 },
  'deepseek-r1': { input: 0.55, output: 2.19 },
  'deepseek-v3': { input: 0.14, output: 0.28 },
  'gemini-2-0-flash-thinking': { input: 0.10, output: 0.40 },
  'gemini-2-0-flash': { input: 0.10, output: 0.40 },
  'o1': { input: 15.00, output: 60.00 },
  'o3-mini': { input: 1.10, output: 4.40 },
  'gpt-4-5-preview': { input: 75.00, output: 150.00 },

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
  'llama-3-3-70b': { input: 0.70, output: 0.80 },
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
export function calculateTokenCost(model, inputTokens, outputTokens) {
  const safeInput = Math.max(0, parseInt(inputTokens) || 0);
  const safeOutput = Math.max(0, parseInt(outputTokens) || 0);
  
  // Normalize dots in model names to hyphens (e.g. llama-3.1 -> llama-3-1)
  const normalizedModel = (model || '').toLowerCase().replace(/\./g, '-');
  const modelKey = Object.keys(PRICING_RATES).find(key => 
    normalizedModel.includes(key)
  ) || 'default';
  
  const rates = PRICING_RATES[modelKey];
  const inputCost = (safeInput / 1000000) * rates.input;
  const outputCost = (safeOutput / 1000000) * rates.output;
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
  console.log(`[Monitor Server] 🔄 Periyodik sağlık teşhisi ve ajan denetimi başlatılıyor...`);
  try {
    const targets = await getMonitoredTargets();
    const report = await heartbeat.runDiagnostics(targets, config.telegram.botToken);
    
    // Check registered agents status from MultiAgentMonitor
    const agentUptimeThreshold = 180000; // 3 minutes timeout for active agent ping
    const auditReport = agentMonitor.checkAllStatuses(agentUptimeThreshold);

    console.log(`[Monitor Server] 🤖 Ajan Denetimi: Toplam ${auditReport.totalAgents} Kayıtlı Ajan | ${auditReport.unresponsiveCount} Cevapsız/Zaman Aşımı`);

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
        INSERT INTO agents (id, name, role, last_active, status, start_time, end_time, duration_seconds, error_details)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        ON CONFLICT (id) DO UPDATE
        SET status = EXCLUDED.status,
            last_active = EXCLUDED.last_active,
            start_time = COALESCE(agents.start_time, EXCLUDED.start_time),
            end_time = EXCLUDED.end_time,
            duration_seconds = EXCLUDED.duration_seconds,
            error_details = EXCLUDED.error_details
      `, [
        id, 
        agent.name, 
        agent.role, 
        new Date(agent.lastActive), 
        agent.status,
        agent.startTime ? new Date(agent.startTime) : null,
        agent.endTime ? new Date(agent.endTime) : null,
        agent.durationSeconds || 0,
        agent.errorDetails || null
      ]);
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
    
    const agentRes = await pool.query('SELECT id, name, role, last_active as "lastActive", status, start_time as "startTime", end_time as "endTime", duration_seconds as "durationSeconds", error_details as "errorDetails" FROM agents ORDER BY id ASC');
    
    const agentsMap = {};
    agentRes.rows.forEach(row => {
      // Prioritize in-memory state if available for live accuracy
      const liveAgent = agentMonitor.agents[row.id];
      agentsMap[row.id] = {
        name: row.name,
        role: row.role,
        lastActive: liveAgent?.lastActive || (row.lastActive ? row.lastActive.getTime() : Date.now()),
        startTime: liveAgent?.startTime || (row.startTime ? row.startTime.getTime() : (row.lastActive ? row.lastActive.getTime() : Date.now())),
        endTime: liveAgent?.endTime || (row.endTime ? row.endTime.getTime() : null),
        durationSeconds: liveAgent ? (liveAgent.durationSeconds || 0) : (row.durationSeconds || 0),
        errorDetails: liveAgent?.errorDetails || row.errorDetails || null,
        status: liveAgent?.status || row.status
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
  const { agentId, name, role, status = 'ACTIVE', error, errorDetails } = req.body;
  if (!agentId) {
    return res.status(400).json({ error: 'Missing agentId' });
  }

  const normalizedStatus = status.toUpperCase();
  const errMessage = error || errorDetails || null;

  // Register heartbeat in MultiAgentMonitor (in-memory state machine)
  agentMonitor.pingAgent(agentId, normalizedStatus, errMessage);
  if (name) agentMonitor.agents[agentId].name = name;
  if (role) agentMonitor.agents[agentId].role = role;

  const agent = agentMonitor.agents[agentId];

  try {
    // Upsert agent in PostgreSQL
    await pool.query(`
      INSERT INTO agents (id, name, role, last_active, status, start_time, end_time, duration_seconds, error_details)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      ON CONFLICT (id) DO UPDATE
      SET name = COALESCE(EXCLUDED.name, agents.name),
          role = COALESCE(EXCLUDED.role, agents.role),
          last_active = EXCLUDED.last_active,
          status = EXCLUDED.status,
          start_time = COALESCE(agents.start_time, EXCLUDED.start_time),
          end_time = EXCLUDED.end_time,
          duration_seconds = EXCLUDED.duration_seconds,
          error_details = EXCLUDED.error_details
    `, [
      agentId,
      agent.name,
      agent.role,
      new Date(agent.lastActive),
      agent.status,
      agent.startTime ? new Date(agent.startTime) : null,
      agent.endTime ? new Date(agent.endTime) : null,
      agent.durationSeconds || 0,
      agent.errorDetails || null
    ]);

    // If status is ERROR or CRITICAL, send alert
    if (normalizedStatus === 'ERROR' || normalizedStatus === 'CRITICAL') {
      const now = new Date();
      const alertMsg = `🚨 **Agent Error Alert**\n**Ajan:** ${agent.name} (${agentId})\n**Hata:** ${errMessage || 'Bilinmeyen hata ile durduruldu.'}\n**Çalışma Süresi:** ${agent.durationSeconds} sn\n**Zaman:** ${now.toISOString()}`;
      await publisher.publish(alertMsg);
      await pool.query(`
        INSERT INTO alerts (type, subject, details, timestamp)
        VALUES ($1, $2, $3, $4)
      `, ['AGENT_ERROR', agent.name, errMessage || 'Ajan hata vererek durdu.', now]);
    }

    res.json({ status: 'ACK', agent });
  } catch (err) {
    console.error('Error logging ping to PostgreSQL:', err);
    res.status(500).json({ error: err.message });
  }
});

// Explicit status/stop/error endpoint
app.post('/api/log/status', async (req, res) => {
  const { agentId, name, role, status = 'PASSIVE', error, errorDetails } = req.body;
  const normalizedStatus = status.toUpperCase();
  const errMessage = error || errorDetails || null;

  console.log(`[API: /api/log/status] 📥 Durum Güncelleme İsteği Alındı -> Ajan ID: '${agentId || 'TANIMSIZ'}', İstenen Durum: [${normalizedStatus}]${errMessage ? `, Hata: '${errMessage}'` : ''}`);

  if (!agentId) {
    console.warn(`[API: /api/log/status] ⚠️ İstek reddedildi: 'agentId' alanı eksik!`);
    return res.status(400).json({ error: 'Missing agentId' });
  }

  agentMonitor.stopAgent(agentId, normalizedStatus, errMessage);
  if (name) agentMonitor.agents[agentId].name = name;
  if (role) agentMonitor.agents[agentId].role = role;

  const agent = agentMonitor.agents[agentId];

  try {
    await pool.query(`
      INSERT INTO agents (id, name, role, last_active, status, start_time, end_time, duration_seconds, error_details)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      ON CONFLICT (id) DO UPDATE
      SET status = EXCLUDED.status,
          last_active = EXCLUDED.last_active,
          end_time = EXCLUDED.end_time,
          duration_seconds = EXCLUDED.duration_seconds,
          error_details = EXCLUDED.error_details
    `, [
      agentId,
      agent.name,
      agent.role,
      new Date(agent.lastActive),
      agent.status,
      agent.startTime ? new Date(agent.startTime) : null,
      agent.endTime ? new Date(agent.endTime) : null,
      agent.durationSeconds || 0,
      agent.errorDetails || null
    ]);

    if (normalizedStatus === 'ERROR' || normalizedStatus === 'CRITICAL') {
      const now = new Date();
      const alertMsg = `🚨 **Agent Error Alert**\n**Ajan:** ${agent.name} (${agentId})\n**Hata:** ${errMessage || 'Bilinmeyen hata ile durduruldu.'}\n**Çalışma Süresi:** ${agent.durationSeconds} sn\n**Zaman:** ${now.toISOString()}`;
      await publisher.publish(alertMsg);
      await pool.query(`
        INSERT INTO alerts (type, subject, details, timestamp)
        VALUES ($1, $2, $3, $4)
      `, ['AGENT_ERROR', agent.name, errMessage || 'Ajan hata vererek durdu.', now]);
    }

    console.log(`[API: /api/log/status] ✅ Başarıyla kaydedildi -> Ajan: '${agent.name}', Durum: [${agent.status}], Süre: ${agent.durationSeconds} sn`);
    res.json({ status: 'ACK', agent });
  } catch (err) {
    console.error('Error logging status to PostgreSQL:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/log/token', async (req, res) => {
  const { agentId, model, inputTokens, outputTokens } = req.body;
  if (!agentId || !model || inputTokens === undefined || outputTokens === undefined) {
    return res.status(400).json({ error: 'Missing required token log fields (agentId, model, inputTokens, outputTokens)' });
  }

  const safeInput = Math.max(0, parseInt(inputTokens) || 0);
  const safeOutput = Math.max(0, parseInt(outputTokens) || 0);
  const totalTokens = safeInput + safeOutput;
  const cost = calculateTokenCost(model, safeInput, safeOutput);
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
      safeInput,
      safeOutput,
      totalTokens,
      cost,
      now
    ]);

    console.log(`[Token Tracker] Logged ${totalTokens} tokens for agent '${agentId}' using '${model}' (Cost: $${cost})`);
    res.status(201).json({
      id: logId,
      agentId,
      model,
      inputTokens: safeInput,
      outputTokens: safeOutput,
      totalTokens,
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
    const res = await pool.query('SELECT id, name, role, last_active as "lastActive", status, start_time as "startTime", end_time as "endTime", duration_seconds as "durationSeconds", error_details as "errorDetails" FROM agents');
    res.rows.forEach(agent => {
      agentMonitor.agents[agent.id] = {
        name: agent.name,
        role: agent.role,
        lastActive: agent.lastActive ? agent.lastActive.getTime() : Date.now(),
        startTime: agent.startTime ? agent.startTime.getTime() : (agent.lastActive ? agent.lastActive.getTime() : Date.now()),
        endTime: agent.endTime ? agent.endTime.getTime() : null,
        durationSeconds: agent.durationSeconds || 0,
        errorDetails: agent.errorDetails || null,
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

// Start Server (only if executed directly, not during test imports)
const isMain = process.argv[1] && (
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1]) ||
  process.argv[1].endsWith('server.js')
);

if (isMain && process.env.NODE_ENV !== 'test') {
  app.listen(config.port, () => {
    console.log(`================================================================`);
    console.log(`🚀 Agent-Ping Advanced Monitor running on http://localhost:${config.port}`);
    console.log(`📡 Connected to PostgreSQL database backend.`);
    console.log(`================================================================`);
    initStartup();
  });
}

export { app, initStartup, executeHealthCheck };

