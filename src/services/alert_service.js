const http = require('http');
const https = require('https');
const { URL } = require('url');
const pubSubAdapter = require('../pubsub/redis_adapter');

/**
 * In-Memory Alert Rules Store per Workspace
 * WorkspaceId -> Map<RuleId, Rule>
 */
const alertRules = new Map();

/**
 * Default Alert Rule Schema:
 * {
 *   rule_id: 'rule_123',
 *   workspace_id: 'default',
 *   name: 'Cost Limit Alert',
 *   metric: 'cost_limit_usd' | 'latency_ms' | 'error_rate_pct' | 'fallback_triggered',
 *   threshold: 5.0,
 *   webhook_url: 'https://example.com/webhook',
 *   enabled: true,
 *   created_at: '2026-08-21T00:00:00.000Z'
 * }
 */

/**
 * Gets all alert rules for a workspace
 */
function getRules(workspaceId) {
  const wsRules = alertRules.get(workspaceId);
  if (!wsRules) return [];
  return Array.from(wsRules.values());
}

/**
 * Creates or updates an alert rule for a workspace
 */
function createOrUpdateRule(workspaceId, ruleData) {
  if (!ruleData.name || !ruleData.metric || ruleData.threshold === undefined || !ruleData.webhook_url) {
    throw new Error('Fields name, metric, threshold, and webhook_url are required.');
  }

  const validMetrics = ['cost_limit_usd', 'latency_ms', 'error_rate_pct', 'fallback_triggered'];
  if (!validMetrics.includes(ruleData.metric)) {
    throw new Error(`Invalid metric '${ruleData.metric}'. Must be one of: ${validMetrics.join(', ')}`);
  }

  if (!alertRules.has(workspaceId)) {
    alertRules.set(workspaceId, new Map());
  }

  const wsRules = alertRules.get(workspaceId);
  const ruleId = ruleData.rule_id || `rule_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;

  const rule = {
    rule_id: ruleId,
    workspace_id: workspaceId,
    name: ruleData.name,
    metric: ruleData.metric,
    threshold: parseFloat(ruleData.threshold),
    webhook_url: ruleData.webhook_url,
    enabled: ruleData.enabled !== false,
    created_at: ruleData.created_at || new Date().toISOString()
  };

  wsRules.set(ruleId, rule);
  return rule;
}

/**
 * Deletes an alert rule by ID
 */
function deleteRule(workspaceId, ruleId) {
  const wsRules = alertRules.get(workspaceId);
  if (!wsRules || !wsRules.has(ruleId)) {
    return false;
  }
  return wsRules.delete(ruleId);
}

/**
 * Sends asynchronous HTTP webhook notification
 */
function dispatchWebhook(webhookUrl, alertPayload) {
  try {
    const parsedUrl = new URL(webhookUrl);
    const isHttps = parsedUrl.protocol === 'https:';
    const transport = isHttps ? https : http;
    const bodyStr = JSON.stringify(alertPayload);

    const options = {
      hostname: parsedUrl.hostname,
      port: parsedUrl.port || (isHttps ? 443 : 80),
      path: parsedUrl.pathname + parsedUrl.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(bodyStr),
        'User-Agent': 'Agent-Ping-Alert-Webhook/1.8.0'
      },
      timeout: 5000
    };

    const req = transport.request(options, (res) => {
      // Drain response
      res.on('data', () => {});
    });

    req.on('error', (err) => {
      console.warn(`[AlertService] Webhook dispatch warning to ${webhookUrl}:`, err.message);
    });

    req.write(bodyStr);
    req.end();
  } catch (err) {
    console.warn(`[AlertService] Invalid webhook URL or network dispatch error:`, err.message);
  }
}

/**
 * Evaluates telemetry event / ping metrics against configured alert rules
 */
async function evaluateAndDispatchAlerts(workspaceId, telemetryEvent, pingData = {}) {
  const rules = getRules(workspaceId).filter(r => r.enabled);
  if (rules.length === 0) return [];

  const triggeredAlerts = [];
  const metrics = telemetryEvent.metrics || {};
  const fallback = telemetryEvent.fallback || {};

  for (const rule of rules) {
    let triggered = false;
    let actualValue = 0;

    switch (rule.metric) {
      case 'cost_limit_usd':
        actualValue = metrics.total_cost_usd || pingData.usd_cost || 0;
        if (actualValue >= rule.threshold) {
          triggered = true;
        }
        break;

      case 'latency_ms':
        actualValue = metrics.latency_ms || pingData.latency_ms || 0;
        if (actualValue >= rule.threshold) {
          triggered = true;
        }
        break;

      case 'fallback_triggered':
        if (fallback && fallback.triggered) {
          triggered = true;
          actualValue = 1;
        }
        break;

      case 'error_rate_pct':
        if (telemetryEvent.status === 'ERROR' || pingData.status === 'ERROR') {
          triggered = true;
          actualValue = 100;
        }
        break;

      default:
        break;
    }

    if (triggered) {
      const alertNotification = {
        alert_id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        event_type: 'ALERT_TRIGGERED',
        rule_id: rule.rule_id,
        rule_name: rule.name,
        workspace_id: workspaceId,
        agent_id: telemetryEvent.agent_id || pingData.agent_name || 'unnamed-agent',
        metric: rule.metric,
        threshold: rule.threshold,
        actual_value: actualValue,
        timestamp: new Date().toISOString(),
        traceparent: telemetryEvent.traceparent,
        event_ref: telemetryEvent.event_id
      };

      triggeredAlerts.push(alertNotification);

      // Async webhook dispatch
      dispatchWebhook(rule.webhook_url, alertNotification);

      // Broadcast ALERT_TRIGGERED to active WebSocket subscribers
      await pubSubAdapter.publish(workspaceId, alertNotification);
    }
  }

  return triggeredAlerts;
}

module.exports = {
  getRules,
  createOrUpdateRule,
  deleteRule,
  evaluateAndDispatchAlerts,
  dispatchWebhook
};
