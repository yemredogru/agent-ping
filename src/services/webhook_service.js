const http = require('http');
const https = require('https');
const { URL } = require('url');
const { StorageAdapter } = require('../db/storage_adapter');

/**
 * Webhook Alerting Engine
 * Supports SLA delivery (< 50ms initial delivery), payload retry policies,
 * exponential backoff, HMAC signature verification, and delivery logging.
 */
class WebhookService {
  constructor() {
    this.subscriptions = new Map();
    this.deliveries = [];
    this.metrics = {
      deliveriesTotal: 0,
      retriesTotal: 0,
      failuresTotal: 0,
      successTotal: 0,
      totalLatencyMs: 0,
      latencyCount: 0
    };
    this.retryTimeoutMs = 100; // Base retry delay for exponential backoff in tests/prod
  }

  /**
   * Registers a new webhook subscription for a workspace
   */
  async registerSubscription(workspaceId, subData) {
    const subscription = {
      id: subData.id || `sub_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      workspace_id: workspaceId || subData.workspace_id || 'default',
      url: subData.url,
      events: subData.events || ['GUARDRAIL_ALERT', 'CIRCUIT_OPEN', 'HIGH_LATENCY', 'MODEL_FALLBACK'],
      secret: subData.secret || null,
      is_active: subData.is_active !== undefined ? Boolean(subData.is_active) : true,
      created_at: new Date().toISOString()
    };

    if (!subscription.url) {
      throw new Error('Webhook URL is required');
    }

    if (!this.subscriptions.has(subscription.workspace_id)) {
      this.subscriptions.set(subscription.workspace_id, []);
    }
    this.subscriptions.get(subscription.workspace_id).push(subscription);

    try {
      if (StorageAdapter.isInitialized && StorageAdapter.saveWebhookSubscription) {
        await StorageAdapter.saveWebhookSubscription(subscription);
      }
    } catch (err) {
      console.warn('[WebhookService] Storage warning:', err.message);
    }

    return subscription;
  }

  /**
   * Retrieves all active subscriptions for a workspace
   */
  async getSubscriptions(workspaceId) {
    const memorySubs = this.subscriptions.get(workspaceId) || [];
    if (memorySubs.length > 0) return memorySubs;

    try {
      if (StorageAdapter.isInitialized && StorageAdapter.getWebhookSubscriptions) {
        return await StorageAdapter.getWebhookSubscriptions(workspaceId);
      }
    } catch (err) {
      console.warn('[WebhookService] Failed to fetch subscriptions:', err.message);
    }
    return memorySubs;
  }

  /**
   * Triggers an alert event and dispatches payloads to matching subscriptions
   */
  async triggerAlert(workspaceId, eventType, alertPayload) {
    const subs = await this.getSubscriptions(workspaceId);
    const activeSubs = subs.filter(s => s.is_active && (!s.events || s.events.includes(eventType) || s.events.includes('*')));

    const deliveryPromises = activeSubs.map(sub => this.dispatchDelivery(sub, eventType, alertPayload));
    return Promise.all(deliveryPromises);
  }

  /**
   * Dispatches a single webhook delivery with SLA tracking & retry policy execution
   */
  async dispatchDelivery(subscription, eventType, payload) {
    const deliveryId = `del_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const deliveryRecord = {
      id: deliveryId,
      subscription_id: subscription.id,
      workspace_id: subscription.workspace_id,
      event_type: eventType,
      payload: payload,
      status: 'PENDING',
      attempts: 0,
      max_attempts: 3,
      response_code: null,
      error_message: null,
      delivered_at: null,
      created_at: new Date().toISOString()
    };

    this.deliveries.unshift(deliveryRecord);
    if (this.deliveries.length > 5000) this.deliveries.pop();

    return this.executeDeliveryWithRetry(subscription, deliveryRecord);
  }

  /**
   * Executes HTTP POST delivery with exponential backoff retries
   */
  async executeDeliveryWithRetry(subscription, deliveryRecord) {
    const startTime = Date.now();
    deliveryRecord.attempts++;
    this.metrics.deliveriesTotal++;

    try {
      const response = await this.sendHttpRequest(subscription.url, {
        event_id: deliveryRecord.id,
        event_type: deliveryRecord.event_type,
        workspace_id: deliveryRecord.workspace_id,
        timestamp: new Date().toISOString(),
        data: deliveryRecord.payload
      }, subscription.secret);

      const elapsedMs = Date.now() - startTime;
      this.metrics.totalLatencyMs += elapsedMs;
      this.metrics.latencyCount++;
      this.metrics.successTotal++;

      deliveryRecord.status = 'SUCCESS';
      deliveryRecord.response_code = response.statusCode || 200;
      deliveryRecord.delivered_at = new Date().toISOString();
      deliveryRecord.latency_ms = elapsedMs;

      return deliveryRecord;
    } catch (err) {
      deliveryRecord.error_message = err.message;
      deliveryRecord.response_code = err.statusCode || 500;

      if (deliveryRecord.attempts < deliveryRecord.max_attempts) {
        deliveryRecord.status = 'RETRYING';
        this.metrics.retriesTotal++;
        
        // Exponential backoff delay
        const backoffDelay = this.retryTimeoutMs * Math.pow(2, deliveryRecord.attempts - 1);
        await new Promise(resolve => setTimeout(resolve, backoffDelay));
        
        return this.executeDeliveryWithRetry(subscription, deliveryRecord);
      } else {
        deliveryRecord.status = 'FAILED';
        this.metrics.failuresTotal++;
        return deliveryRecord;
      }
    }
  }

  /**
   * Internal HTTP POST sender helper
   */
  sendHttpRequest(targetUrl, payload, secret) {
    return new Promise((resolve, reject) => {
      try {
        const parsedUrl = new URL(targetUrl);
        const postData = JSON.stringify(payload);

        const options = {
          hostname: parsedUrl.hostname,
          port: parsedUrl.port || (parsedUrl.protocol === 'https:' ? 443 : 80),
          path: parsedUrl.pathname + parsedUrl.search,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(postData),
            'User-Agent': 'Agent-Ping-Webhook-Engine/1.8.0',
            'X-AgentPing-Event': payload.event_type
          },
          timeout: 2000
        };

        if (secret) {
          const crypto = require('crypto');
          const signature = crypto.createHmac('sha256', secret).update(postData).digest('hex');
          options.headers['X-AgentPing-Signature'] = `sha256=${signature}`;
        }

        const client = parsedUrl.protocol === 'https:' ? https : http;
        const req = client.request(options, (res) => {
          let data = '';
          res.on('data', chunk => data += chunk);
          res.on('end', () => {
            if (res.statusCode >= 200 && res.statusCode < 300) {
              resolve({ statusCode: res.statusCode, body: data });
            } else {
              const err = new Error(`Webhook target returned HTTP status ${res.statusCode}`);
              err.statusCode = res.statusCode;
              reject(err);
            }
          });
        });

        req.on('error', (err) => reject(err));
        req.on('timeout', () => {
          req.destroy();
          const err = new Error('Webhook request timed out (2000ms)');
          err.statusCode = 504;
          reject(err);
        });

        req.write(postData);
        req.end();
      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * Returns current delivery SLA & status metrics
   */
  getMetrics() {
    const avgLatency = this.metrics.latencyCount > 0
      ? Math.round((this.metrics.totalLatencyMs / this.metrics.latencyCount) * 100) / 100
      : 0;

    return {
      deliveries_total: this.metrics.deliveriesTotal,
      retries_total: this.metrics.retriesTotal,
      failures_total: this.metrics.failuresTotal,
      success_total: this.metrics.successTotal,
      average_latency_ms: avgLatency,
      active_subscriptions_count: Array.from(this.subscriptions.values()).reduce((a, b) => a + b.length, 0)
    };
  }

  /**
   * Retrieves recent webhook delivery audit logs
   */
  async getDeliveries(workspaceId, options = {}) {
    let results = [...this.deliveries];
    if (workspaceId) {
      results = results.filter(d => d.workspace_id === workspaceId);
    }
    if (options.status) {
      results = results.filter(d => d.status === options.status);
    }
    const limit = parseInt(options.limit || 50, 10);
    return results.slice(0, limit);
  }

  clear() {
    this.subscriptions.clear();
    this.deliveries = [];
    this.metrics = {
      deliveriesTotal: 0,
      retriesTotal: 0,
      failuresTotal: 0,
      successTotal: 0,
      totalLatencyMs: 0,
      latencyCount: 0
    };
  }
}

const webhookService = new WebhookService();
module.exports = webhookService;
