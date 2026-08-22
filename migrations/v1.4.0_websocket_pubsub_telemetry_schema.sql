-- Agent-Ping Database Schema Migration v1.4.0
-- Feature: Real-Time WebSocket Telemetry Streaming Architecture & Pub/Sub Notification Layer

BEGIN;

-- 1. Telemetry Stream Channels Config Table
CREATE TABLE IF NOT EXISTS telemetry_stream_channels (
    channel_id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL,
    channel_name VARCHAR(128) NOT NULL,
    max_subscribers INTEGER NOT NULL DEFAULT 100,
    event_types text[] DEFAULT '{HEARTBEAT,TOKEN_STREAM,GUARDRAIL_ALERT,LOG_STREAM}',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_telemetry_stream_workspace ON telemetry_stream_channels(workspace_id);

-- 2. Telemetry Events Log Table (Partitioned Audit Log for Streamed Events)
CREATE TABLE IF NOT EXISTS telemetry_events (
    event_id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL,
    agent_id VARCHAR(128) NOT NULL,
    event_type VARCHAR(32) NOT NULL, -- 'HEARTBEAT', 'TOKEN_STREAM', 'GUARDRAIL_ALERT', 'LOG_STREAM'
    task_id VARCHAR(128),
    payload JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_telemetry_events_ws_created ON telemetry_events(workspace_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_telemetry_events_type ON telemetry_events(event_type);
CREATE INDEX IF NOT EXISTS idx_telemetry_events_agent ON telemetry_events(workspace_id, agent_id);

-- 3. Telemetry Subscriber Sessions Table (Tracking active WS connections across cluster)
CREATE TABLE IF NOT EXISTS telemetry_subscriber_sessions (
    session_id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL,
    node_id VARCHAR(64) NOT NULL DEFAULT 'gateway-node-1',
    agent_filter VARCHAR(128),
    event_types text[],
    remote_ip VARCHAR(45),
    connected_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_ping_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_telemetry_sessions_ws ON telemetry_subscriber_sessions(workspace_id);

-- 4. PostgreSQL LISTEN/NOTIFY Trigger Function for Live Telemetry
CREATE OR REPLACE FUNCTION notify_telemetry_event_trigger()
RETURNS TRIGGER AS $$
DECLARE
    notification_payload JSONB;
    payload_text TEXT;
BEGIN
    notification_payload = jsonb_build_object(
        'event_id', NEW.event_id,
        'workspace_id', NEW.workspace_id,
        'agent_id', NEW.agent_id,
        'event_type', NEW.event_type,
        'task_id', NEW.task_id,
        'payload', NEW.payload,
        'timestamp', NEW.created_at
    );

    payload_text = notification_payload::text;

    -- PostgreSQL pg_notify has an 8000-byte payload limit
    IF length(payload_text) > 7500 THEN
        notification_payload = jsonb_build_object(
            'event_id', NEW.event_id,
            'workspace_id', NEW.workspace_id,
            'agent_id', NEW.agent_id,
            'event_type', NEW.event_type,
            'task_id', NEW.task_id,
            'payload_truncated', true,
            'timestamp', NEW.created_at
        );
        payload_text = notification_payload::text;
    END IF;

    PERFORM pg_notify('agentping_telemetry_channel', payload_text);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Attach trigger to telemetry_events table
DROP TRIGGER IF EXISTS trigger_notify_telemetry_event ON telemetry_events;
CREATE TRIGGER trigger_notify_telemetry_event
    AFTER INSERT ON telemetry_events
    FOR EACH ROW
    EXECUTE FUNCTION notify_telemetry_event_trigger();

-- 5. Seed default telemetry stream channels
INSERT INTO telemetry_stream_channels (channel_id, workspace_id, channel_name, max_subscribers)
VALUES 
    ('chan_ws_default', 'default', 'agentping:telemetry:default', 500),
    ('chan_ws_prod', 'ws_prod_01', 'agentping:telemetry:ws_prod_01', 500)
ON CONFLICT (channel_id) DO NOTHING;

COMMIT;
