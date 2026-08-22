#!/bin/bash
# Shell wrapper script for WebSocket event fan-out load testing
set -euo pipefail

CONNECTIONS="${1:-100}"
WORKSPACES="${2:-5}"
RATE="${3:-10}"
DURATION="${4:-10}"

echo "Starting Agent-Ping WebSocket Load Test..."
node scripts/websocket_load_test.js --connections "${CONNECTIONS}" --workspaces "${WORKSPACES}" --rate "${RATE}" --duration "${DURATION}"
