const EventEmitter = require('events');
const config = require('../config');

class TelemetryPubSubAdapter extends EventEmitter {
  constructor() {
    super();
    this.isRedisActive = false;
    this.pubClient = null;
    this.subClient = null;
    this.channelPrefix = config.redis.pubSubChannelPrefix;
  }

  async connect() {
    let Redis;
    try {
      Redis = require('ioredis');
    } catch (e) {
      console.warn('[Redis PubSub] ioredis module not found. Operating in pure In-Memory EventBus mode.');
      this.isRedisActive = false;
      return;
    }

    try {
      this.pubClient = new Redis(config.redis.url, { maxRetriesPerRequest: 1, enableOfflineQueue: false });
      this.subClient = new Redis(config.redis.url, { maxRetriesPerRequest: 1, enableOfflineQueue: false });

      this.pubClient.on('error', (err) => this._handleError('Publisher', err));
      this.subClient.on('error', (err) => this._handleError('Subscriber', err));

      await Promise.all([
        this.pubClient.ping(),
        this.subClient.ping()
      ]);

      this.isRedisActive = true;
      console.log('[Redis PubSub] Connected to Redis cluster/standalone at', config.redis.url);

      this.subClient.on('pmessage', (pattern, channel, message) => {
        try {
          const workspaceId = channel.replace(this.channelPrefix, '');
          const eventData = JSON.parse(message);
          this.emit('telemetry_event', { workspaceId, channel, eventData });
        } catch (err) {
          console.error('[Redis PubSub] Failed to parse message:', err.message);
        }
      });

      await this.subClient.psubscribe(`${this.channelPrefix}*`);
    } catch (err) {
      console.warn('[Redis PubSub] Redis server connection unavailable. Operating in internal Memory EventBus mode:', err.message);
      this.isRedisActive = false;
    }
  }

  _handleError(type, err) {
    if (this.isRedisActive) {
      console.warn(`[Redis PubSub ${type}] Connection issue:`, err.message);
      this.isRedisActive = false;
    }
  }

  /**
   * Publishes a telemetry event to a workspace channel
   * @param {string} workspaceId 
   * @param {object} event 
   */
  async publish(workspaceId, event) {
    const channelName = `${this.channelPrefix}${workspaceId}`;
    const payloadStr = JSON.stringify(event);

    if (this.isRedisActive && this.pubClient) {
      try {
        await this.pubClient.publish(channelName, payloadStr);
      } catch (err) {
        console.error('[Redis PubSub] Publish error:', err.message);
        this.emit('telemetry_event', { workspaceId, channel: channelName, eventData: event });
      }
    } else {
      // In-memory fallback
      setImmediate(() => {
        this.emit('telemetry_event', { workspaceId, channel: channelName, eventData: event });
      });
    }
  }
}

const pubSubAdapter = new TelemetryPubSubAdapter();

module.exports = pubSubAdapter;
