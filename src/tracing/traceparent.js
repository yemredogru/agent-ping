const crypto = require('crypto');

/**
 * W3C Trace Context (traceparent) Parser & Generator
 * Spec: https://www.w3.org/TR/trace-context/
 * Format: 00-{trace_id}-{parent_id}-{trace_flags}
 * Example: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
 */

const TRACE_PARENT_REGEX = /^00-([a-f0-9]{32})-([a-f0-9]{16})-([a-f0-9]{2})$/i;

function parseTraceparent(header) {
  if (!header || typeof header !== 'string') {
    return { isValid: false };
  }
  const match = header.trim().match(TRACE_PARENT_REGEX);
  if (!match) {
    return { isValid: false };
  }

  const [, traceId, parentSpanId, traceFlags] = match;
  // All zeros traceId or parentSpanId are invalid per W3C spec
  if (/^0+$/.test(traceId) || /^0+$/.test(parentSpanId)) {
    return { isValid: false };
  }

  return {
    isValid: true,
    version: '00',
    traceId: traceId.toLowerCase(),
    parentSpanId: parentSpanId.toLowerCase(),
    traceFlags: traceFlags.toLowerCase(),
    isSampled: (parseInt(traceFlags, 16) & 0x01) === 1
  };
}

function generateTraceId() {
  return crypto.randomBytes(16).toString('hex');
}

function generateSpanId() {
  return crypto.randomBytes(8).toString('hex');
}

function generateTraceparent(traceId, parentSpanId, traceFlags = '01') {
  const tid = traceId || generateTraceId();
  const sid = parentSpanId || generateSpanId();
  return `00-${tid}-${sid}-${traceFlags}`;
}

function extractOrGenerateTraceContext(req) {
  const headers = (req && req.headers) || {};
  const body = (req && req.body) || {};

  const rawHeader = headers['traceparent'] || headers['x-traceparent'] || body.traceparent || body.trace_parent;
  const parsed = parseTraceparent(rawHeader);

  if (parsed.isValid) {
    const newSpanId = generateSpanId();
    return {
      traceparent: `00-${parsed.traceId}-${newSpanId}-${parsed.traceFlags}`,
      traceId: parsed.traceId,
      spanId: newSpanId,
      parentSpanId: parsed.parentSpanId,
      traceFlags: parsed.traceFlags,
      isSampled: parsed.isSampled,
      isGenerated: false
    };
  }

  // Fallback: check raw trace_id or generate fresh W3C context
  const traceId = (headers['x-trace-id'] || body.trace_id || generateTraceId()).replace(/[^a-f0-9]/gi, '').padStart(32, '0').slice(-32);
  const spanId = generateSpanId();
  const parentSpanId = generateSpanId();
  const traceFlags = '01';

  return {
    traceparent: `00-${traceId}-${spanId}-${traceFlags}`,
    traceId,
    spanId,
    parentSpanId,
    traceFlags,
    isSampled: true,
    isGenerated: true
  };
}

module.exports = {
  parseTraceparent,
  generateTraceId,
  generateSpanId,
  generateTraceparent,
  extractOrGenerateTraceContext
};
