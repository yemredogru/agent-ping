const telemetryService = require('./telemetry_service');
const { recordMetrics } = require('../metrics/prometheus_exporter');

/**
 * Extract attribute value from OTLP attribute object format:
 * { key: "x", value: { stringValue: "y" } } or { key: "x", value: { intValue: 10 } }
 * or primitive values.
 */
function extractAttributeValue(attrValObj) {
  if (attrValObj === null || attrValObj === undefined) return null;
  if (typeof attrValObj !== 'object') return attrValObj;
  if ('stringValue' in attrValObj) return attrValObj.stringValue;
  if ('intValue' in attrValObj) return parseInt(attrValObj.intValue, 10);
  if ('doubleValue' in attrValObj) return parseFloat(attrValObj.doubleValue);
  if ('boolValue' in attrValObj) return Boolean(attrValObj.boolValue);
  if ('arrayValue' in attrValObj) return attrValObj.arrayValue?.values?.map(extractAttributeValue);
  if ('kvlistValue' in attrValObj) return parseOtlpAttributes(attrValObj.kvlistValue?.values);
  if ('value' in attrValObj) return extractAttributeValue(attrValObj.value);
  return attrValObj;
}

/**
 * Convert array of OTLP attribute key-value objects to a plain JS object dictionary
 */
function parseOtlpAttributes(attributesArray = []) {
  const dict = {};
  if (!Array.isArray(attributesArray)) return dict;
  for (const item of attributesArray) {
    if (item && item.key !== undefined && item.value !== undefined) {
      dict[item.key] = extractAttributeValue(item.value);
    }
  }
  return dict;
}

/**
 * Process OTLP trace export payload (POST /api/v1/otlp/v1/traces)
 */
async function processOtlpTraces(otlpPayload, headerWorkspaceId) {
  if (!otlpPayload || typeof otlpPayload !== 'object') {
    throw new Error('Invalid OTLP payload body');
  }

  const resourceSpans = otlpPayload.resourceSpans || [];
  const ingestedEvents = [];

  for (const rSpan of resourceSpans) {
    const resourceAttrs = parseOtlpAttributes(rSpan.resource?.attributes);
    const scopeSpans = rSpan.scopeSpans || [];

    for (const sSpan of scopeSpans) {
      const spans = sSpan.spans || [];

      for (const span of spans) {
        const spanAttrs = parseOtlpAttributes(span.attributes);
        const mergedAttrs = { ...resourceAttrs, ...spanAttrs };

        const workspaceId = headerWorkspaceId || mergedAttrs['workspace.id'] || mergedAttrs['x-workspace-id'] || mergedAttrs['workspace_id'] || 'default';
        const agentId = mergedAttrs['agent.id'] || mergedAttrs['agent.name'] || mergedAttrs['service.name'] || mergedAttrs['agent_id'] || 'otlp-agent';
        const taskId = mergedAttrs['task.id'] || mergedAttrs['task_id'] || span.traceId || `otlp_task_${Date.now()}`;
        const model = mergedAttrs['llm.model'] || mergedAttrs['gen_ai.request.model'] || mergedAttrs['model'] || 'gpt-4o';
        
        const promptTokens = parseInt(
          mergedAttrs['llm.prompt_tokens'] ??
          mergedAttrs['gen_ai.usage.prompt_tokens'] ??
          mergedAttrs['llm.usage.prompt_tokens'] ??
          mergedAttrs['prompt_tokens'] ?? 0,
          10
        );
        const completionTokens = parseInt(
          mergedAttrs['llm.completion_tokens'] ??
          mergedAttrs['gen_ai.usage.completion_tokens'] ??
          mergedAttrs['llm.usage.completion_tokens'] ??
          mergedAttrs['completion_tokens'] ?? 0,
          10
        );

        let latencyMs = 0;
        if (span.startTimeUnixNano !== undefined && span.endTimeUnixNano !== undefined) {
          try {
            const start = BigInt(span.startTimeUnixNano);
            const end = BigInt(span.endTimeUnixNano);
            latencyMs = Number((end - start) / 1000000n);
          } catch (e) {
            latencyMs = parseFloat(mergedAttrs['latency_ms'] || 0);
          }
        } else if (mergedAttrs['latency_ms']) {
          latencyMs = parseFloat(mergedAttrs['latency_ms']);
        }

        const pingData = {
          agent_name: agentId,
          agent_id: agentId,
          task_id: taskId,
          status: mergedAttrs['status'] || (span.status?.code === 2 || span.status?.code === 'STATUS_CODE_ERROR' ? 'ERROR' : 'RUNNING'),
          model: model,
          prompt_tokens: promptTokens,
          completion_tokens: completionTokens,
          latency_ms: latencyMs,
          output_snippet: mergedAttrs['llm.output'] || mergedAttrs['output_snippet'] || span.name,
          otlp_meta: {
            trace_id: span.traceId,
            span_id: span.spanId,
            parent_span_id: span.parentSpanId,
            span_name: span.name,
            kind: span.kind
          }
        };

        const event = await telemetryService.processTelemetryPing(workspaceId, pingData);
        ingestedEvents.push(event);
      }
    }
  }

  return {
    ingested_count: ingestedEvents.length,
    events: ingestedEvents
  };
}

module.exports = {
  extractAttributeValue,
  parseOtlpAttributes,
  processOtlpTraces
};
