const express = require('express');
const router = express.Router();
const telemetryController = require('../controllers/telemetry_controller');

// Telemetry heartbeat ingestion
router.post('/log/ping', telemetryController.handlePing);
router.post('/v1/log/ping', telemetryController.handlePing);

// Model Fallback & Circuit Breaker endpoints (v1.7.0)
router.post('/log/fallback', telemetryController.handleFallbackEvent);
router.post('/v1/log/fallback', telemetryController.handleFallbackEvent);
router.post('/v1/telemetry/fallback', telemetryController.handleFallbackEvent);

// OTLP v1 Trace Batch Gateway endpoints
router.post('/otlp/v1/traces', telemetryController.handleOtlpTraces);
router.post('/v1/otlp/v1/traces', telemetryController.handleOtlpTraces);
router.post('/v1/traces', telemetryController.handleOtlpTraces);

// Prometheus Scraper Metrics Endpoint
router.get('/metrics', telemetryController.getPrometheusMetrics);
router.get('/v1/metrics', telemetryController.getPrometheusMetrics);

// WebSocket Telemetry stream management
router.get('/v1/telemetry/stream/stats', telemetryController.getStreamStats);
router.get('/v1/telemetry/stream/channels', telemetryController.getActiveChannels);
router.post('/v1/telemetry/broadcast', telemetryController.handleBroadcast);

// Storage Query endpoints (v1.5.0 Multi-DB Storage Adapter)
router.get('/v1/telemetry/events', telemetryController.getTelemetryEvents);
router.get('/v1/telemetry/pings', telemetryController.getPings);

// Telemetry Analytics & Trace DAG endpoints (v1.8.0)
router.get('/v1/telemetry/analytics', telemetryController.getTelemetryAnalytics);
router.get('/api/v1/telemetry/analytics', telemetryController.getTelemetryAnalytics);
router.get('/v1/telemetry/traces/:traceId', telemetryController.getTraceDAG);
router.get('/api/v1/telemetry/traces/:traceId', telemetryController.getTraceDAG);

// Webhook Alerting Engine endpoints (v1.8.0)
router.post('/v1/webhooks/subscriptions', telemetryController.registerWebhookSubscription);
router.post('/api/v1/webhooks/subscriptions', telemetryController.registerWebhookSubscription);
router.get('/v1/webhooks/subscriptions', telemetryController.getWebhookSubscriptions);
router.get('/api/v1/webhooks/subscriptions', telemetryController.getWebhookSubscriptions);
router.get('/v1/webhooks/deliveries', telemetryController.getWebhookDeliveries);
router.get('/api/v1/webhooks/deliveries', telemetryController.getWebhookDeliveries);

// Subagent Delegation Cascade & Deadlock Engine endpoints (v1.9.0)
router.post('/v1/telemetry/cascade', telemetryController.handleSubagentCascade);
router.post('/api/v1/telemetry/cascade', telemetryController.handleSubagentCascade);
router.get('/v1/telemetry/cascade', telemetryController.getSubagentCascade);
router.get('/api/v1/telemetry/cascade', telemetryController.getSubagentCascade);

router.get('/v1/telemetry/deadlocks', telemetryController.getDeadlocks);
router.get('/api/v1/telemetry/deadlocks', telemetryController.getDeadlocks);
router.post('/v1/telemetry/deadlocks/scan', telemetryController.handleDeadlockScan);
router.post('/api/v1/telemetry/deadlocks/scan', telemetryController.handleDeadlockScan);
router.post('/v1/telemetry/deadlocks', telemetryController.handleDeadlockScan);
router.post('/api/v1/telemetry/deadlocks', telemetryController.handleDeadlockScan);

// Adaptive Guardrail Rules, Swarm Graph & Compliance Audit Engine endpoints (v2.0.0)
router.post('/v1/guardrails/adaptive', telemetryController.handleAdaptiveGuardrailRule);
router.post('/api/v1/guardrails/adaptive', telemetryController.handleAdaptiveGuardrailRule);
router.get('/v1/guardrails/adaptive', telemetryController.getAdaptiveGuardrailRules);
router.get('/api/v1/guardrails/adaptive', telemetryController.getAdaptiveGuardrailRules);

router.post('/v1/swarm/topology', telemetryController.handleSwarmTopology);
router.post('/api/v1/swarm/topology', telemetryController.handleSwarmTopology);
router.get('/v1/swarm/topology', telemetryController.getSwarmTopology);
router.get('/api/v1/swarm/topology', telemetryController.getSwarmTopology);

router.post('/v1/audit/logs', telemetryController.handleComplianceAuditLog);
router.post('/api/v1/audit/logs', telemetryController.handleComplianceAuditLog);
router.get('/v1/audit/logs', telemetryController.getComplianceAuditLogs);
router.get('/api/v1/audit/logs', telemetryController.getComplianceAuditLogs);

router.post('/v1/rate-limit/check', telemetryController.handleRateLimitCheck);
router.post('/api/v1/rate-limit/check', telemetryController.handleRateLimitCheck);

router.post('/v1/auth/verify-hmac', telemetryController.handleVerifyHmac);
router.post('/api/v1/auth/verify-hmac', telemetryController.handleVerifyHmac);

// Multi-Region Edge Mesh & PostgreSQL Sharded Partitioning endpoints (v2.1.0)
router.post('/v1/mesh/nodes', telemetryController.handleMeshNode);
router.post('/api/v1/mesh/nodes', telemetryController.handleMeshNode);
router.get('/v1/mesh/nodes', telemetryController.getMeshNodes);
router.get('/api/v1/mesh/nodes', telemetryController.getMeshNodes);

router.post('/v1/sharding/partitions', telemetryController.handleShardedPartition);
router.post('/api/v1/sharding/partitions', telemetryController.handleShardedPartition);
router.get('/v1/sharding/partitions', telemetryController.getShardedPartitions);
router.get('/api/v1/sharding/partitions', telemetryController.getShardedPartitions);

router.post('/v1/sharding/routing', telemetryController.handleRegionRoutingRule);
router.post('/api/v1/sharding/routing', telemetryController.handleRegionRoutingRule);
router.get('/v1/sharding/routing', telemetryController.getRegionRoutingRules);
router.get('/api/v1/sharding/routing', telemetryController.getRegionRoutingRules);

// Cryptographic Telemetry Audit Ledger & Zero-Trust RBAC endpoints (v2.2.0)
router.post('/v1/audit/crypto-ledger', telemetryController.handleCryptoAuditBlock);
router.post('/api/v1/audit/crypto-ledger', telemetryController.handleCryptoAuditBlock);
router.get('/v1/audit/crypto-ledger', telemetryController.getCryptoAuditBlocks);
router.get('/api/v1/audit/crypto-ledger', telemetryController.getCryptoAuditBlocks);
router.post('/v1/audit/crypto-ledger/verify', telemetryController.handleVerifyCryptoAuditChain);
router.post('/api/v1/audit/crypto-ledger/verify', telemetryController.handleVerifyCryptoAuditChain);

router.post('/v1/rbac/roles', telemetryController.handleZeroTrustRbacRole);
router.post('/api/v1/rbac/roles', telemetryController.handleZeroTrustRbacRole);
router.get('/v1/rbac/roles', telemetryController.getZeroTrustRbacRoles);
router.get('/api/v1/rbac/roles', telemetryController.getZeroTrustRbacRoles);
router.post('/v1/rbac/eval', telemetryController.handleEnforceRbac);
router.post('/api/v1/rbac/eval', telemetryController.handleEnforceRbac);

router.post('/v1/auth/key-scopes', telemetryController.handleKeyScopedToken);
router.post('/api/v1/auth/key-scopes', telemetryController.handleKeyScopedToken);
router.get('/v1/auth/key-scopes', telemetryController.getKeyScopedTokens);
router.get('/api/v1/auth/key-scopes', telemetryController.getKeyScopedTokens);
router.post('/v1/auth/key-scopes/verify', telemetryController.handleVerifyKeyScope);
router.post('/api/v1/auth/key-scopes/verify', telemetryController.handleVerifyKeyScope);

// Telemetry Compression Engine & Edge Gateway Cache endpoints (v2.3.0)
router.post('/v1/compression/payload', telemetryController.handleCompressPayload);
router.post('/api/v1/compression/payload', telemetryController.handleCompressPayload);
router.get('/v1/compression/payload', telemetryController.getCompressionCache);
router.get('/api/v1/compression/payload', telemetryController.getCompressionCache);

router.post('/v1/compression/delta', telemetryController.handleEncodeDeltaStream);
router.post('/api/v1/compression/delta', telemetryController.handleEncodeDeltaStream);
router.get('/v1/compression/delta', telemetryController.getDeltaStreams);
router.get('/api/v1/compression/delta', telemetryController.getDeltaStreams);

router.post('/v1/edge/cache', telemetryController.handleEdgeCache);
router.post('/api/v1/edge/cache', telemetryController.handleEdgeCache);
router.get('/v1/edge/cache', telemetryController.getEdgeCacheEntries);
router.get('/api/v1/edge/cache', telemetryController.getEdgeCacheEntries);
router.post('/v1/edge/cache/bloom-check', telemetryController.handleEdgeBloomCheck);
router.post('/api/v1/edge/cache/bloom-check', telemetryController.handleEdgeBloomCheck);

// Self-Healing Mesh Infrastructure, Circuit Breaker & Remediation Dispatch endpoints (v2.4.0)
router.post('/v1/mesh/circuit-breakers', telemetryController.handleMeshCircuitBreaker);
router.post('/api/v1/mesh/circuit-breakers', telemetryController.handleMeshCircuitBreaker);
router.get('/v1/mesh/circuit-breakers', telemetryController.getMeshCircuitBreakers);
router.get('/api/v1/mesh/circuit-breakers', telemetryController.getMeshCircuitBreakers);
router.post('/v1/mesh/circuit-breakers/evaluate', telemetryController.handleEvaluateCircuitBreaker);
router.post('/api/v1/mesh/circuit-breakers/evaluate', telemetryController.handleEvaluateCircuitBreaker);

router.post('/v1/mesh/remediations/dispatch', telemetryController.handleDispatchRemediation);
router.post('/api/v1/mesh/remediations/dispatch', telemetryController.handleDispatchRemediation);
router.get('/v1/mesh/remediations', telemetryController.getSelfHealingRemediations);
router.get('/api/v1/mesh/remediations', telemetryController.getSelfHealingRemediations);

router.post('/v1/mesh/health', telemetryController.handleMeshHealth);
router.post('/api/v1/mesh/health', telemetryController.handleMeshHealth);
router.get('/v1/mesh/health', telemetryController.getMeshHealth);
router.get('/api/v1/mesh/health', telemetryController.getMeshHealth);

// v2.5.0 Multi-Agent Consensus Protocol & Zero-Knowledge Trace Proof Verification Endpoints
router.post('/v1/consensus/nodes', telemetryController.handleConsensusClusterNode);
router.post('/api/v1/consensus/nodes', telemetryController.handleConsensusClusterNode);
router.get('/v1/consensus/nodes', telemetryController.getConsensusClusterNodes);
router.get('/api/v1/consensus/nodes', telemetryController.getConsensusClusterNodes);

router.post('/v1/consensus/raft/leases', telemetryController.handleConsensusRaftLease);
router.post('/api/v1/consensus/raft/leases', telemetryController.handleConsensusRaftLease);
router.get('/v1/consensus/raft/leases', telemetryController.getConsensusRaftLeases);
router.get('/api/v1/consensus/raft/leases', telemetryController.getConsensusRaftLeases);

router.post('/v1/consensus/zk/verify', telemetryController.handleVerifyZkTraceProof);
router.post('/api/v1/consensus/zk/verify', telemetryController.handleVerifyZkTraceProof);
router.get('/v1/consensus/zk/verify', telemetryController.getZkTraceProofs);
router.get('/api/v1/consensus/zk/verify', telemetryController.getZkTraceProofs);

// v2.6.0 Cross-Agent Semantic Memory Mesh Endpoints
router.post('/v1/semantic/nodes', telemetryController.handleSemanticMemoryNode);
router.post('/api/v1/semantic/nodes', telemetryController.handleSemanticMemoryNode);
router.get('/v1/semantic/nodes', telemetryController.getSemanticMemoryNodes);
router.get('/api/v1/semantic/nodes', telemetryController.getSemanticMemoryNodes);

router.post('/v1/semantic/search', telemetryController.searchSemanticMemoryNodes);
router.post('/api/v1/semantic/search', telemetryController.searchSemanticMemoryNodes);

router.post('/v1/semantic/pools', telemetryController.handleSemanticVectorPool);
router.post('/api/v1/semantic/pools', telemetryController.handleSemanticVectorPool);
router.get('/v1/semantic/pools', telemetryController.getSemanticVectorPools);
router.get('/api/v1/semantic/pools', telemetryController.getSemanticVectorPools);

router.post('/v1/semantic/routes', telemetryController.handleSemanticMeshRoute);
router.post('/api/v1/semantic/routes', telemetryController.handleSemanticMeshRoute);
router.get('/v1/semantic/routes', telemetryController.getSemanticMeshRoutes);
router.get('/api/v1/semantic/routes', telemetryController.getSemanticMeshRoutes);

// v2.7.0 Autonomous Telemetry Event Bus & Swarm Auto-Scaling Policy Engine Endpoints
router.post('/v1/pipelines', telemetryController.handleTelemetryPipeline);
router.post('/api/v1/pipelines', telemetryController.handleTelemetryPipeline);
router.get('/v1/pipelines', telemetryController.getTelemetryPipelines);
router.get('/api/v1/pipelines', telemetryController.getTelemetryPipelines);

router.post('/v1/pipelines/dispatch', telemetryController.handlePipelineDispatchStage);
router.post('/api/v1/pipelines/dispatch', telemetryController.handlePipelineDispatchStage);

router.post('/v1/autoscale/policies', telemetryController.handleSwarmAutoscalePolicy);
router.post('/api/v1/autoscale/policies', telemetryController.handleSwarmAutoscalePolicy);
router.get('/v1/autoscale/policies', telemetryController.getSwarmAutoscalePolicies);
router.get('/api/v1/autoscale/policies', telemetryController.getSwarmAutoscalePolicies);

router.get('/v1/pipelines/routes', telemetryController.getPipelineDispatchRoutes);
router.get('/api/v1/pipelines/routes', telemetryController.getPipelineDispatchRoutes);

// v2.8.0 Telemetry Stream Replay, Synthetic Agent Probing & Anomaly Remediation Endpoints
router.post('/v1/telemetry/replays', telemetryController.handleTelemetryReplay);
router.post('/api/v1/telemetry/replays', telemetryController.handleTelemetryReplay);
router.get('/v1/telemetry/replays', telemetryController.getTelemetryReplays);
router.get('/api/v1/telemetry/replays', telemetryController.getTelemetryReplays);

router.post('/v1/synthetic/probes', telemetryController.handleSyntheticProbe);
router.post('/api/v1/synthetic/probes', telemetryController.handleSyntheticProbe);
router.get('/v1/synthetic/probes', telemetryController.getSyntheticProbes);
router.get('/api/v1/synthetic/probes', telemetryController.getSyntheticProbes);
router.post('/v1/synthetic/probes/execute', telemetryController.handleExecuteSyntheticProbe);
router.post('/api/v1/synthetic/probes/execute', telemetryController.handleExecuteSyntheticProbe);

router.post('/v1/anomalies/remediation-policies', telemetryController.handleAnomalyRemediationPolicy);
router.post('/api/v1/anomalies/remediation-policies', telemetryController.handleAnomalyRemediationPolicy);
router.get('/v1/anomalies/remediation-policies', telemetryController.getAnomalyRemediationPolicies);
router.get('/api/v1/anomalies/remediation-policies', telemetryController.getAnomalyRemediationPolicies);
router.post('/v1/anomalies/remediation-policies/trigger', telemetryController.handleTriggerAnomalyRemediation);
router.post('/api/v1/anomalies/remediation-policies/trigger', telemetryController.handleTriggerAnomalyRemediation);

// v2.9.0 Autonomous Swarm Self-Governance, Federated Telemetry Mesh & Real-Time Anomaly Synthesis Endpoints
router.post('/v1/governance/proposals', telemetryController.handleSwarmGovernanceProposal);
router.post('/api/v1/governance/proposals', telemetryController.handleSwarmGovernanceProposal);
router.get('/v1/governance/proposals', telemetryController.getSwarmGovernanceProposals);
router.get('/api/v1/governance/proposals', telemetryController.getSwarmGovernanceProposals);
router.post('/v1/governance/proposals/:id/vote', telemetryController.handleVoteSwarmGovernanceProposal);
router.post('/api/v1/governance/proposals/:id/vote', telemetryController.handleVoteSwarmGovernanceProposal);

router.post('/v1/federated/peers', telemetryController.handleFederatedTelemetryPeer);
router.post('/api/v1/federated/peers', telemetryController.handleFederatedTelemetryPeer);
router.get('/v1/federated/peers', telemetryController.getFederatedTelemetryPeers);
router.get('/api/v1/federated/peers', telemetryController.getFederatedTelemetryPeers);

router.post('/v1/anomalies/synthesis-rules', telemetryController.handleAnomalySynthesisRule);
router.post('/api/v1/anomalies/synthesis-rules', telemetryController.handleAnomalySynthesisRule);
router.get('/v1/anomalies/synthesis-rules', telemetryController.getAnomalySynthesisRules);
router.get('/api/v1/anomalies/synthesis-rules', telemetryController.getAnomalySynthesisRules);
router.post('/v1/anomalies/synthesize', telemetryController.handleSynthesizeAnomalyEvent);
router.post('/api/v1/anomalies/synthesize', telemetryController.handleSynthesizeAnomalyEvent);

// v3.0.0 Multi-Cluster Fabric, Post-Quantum Key Rotation & Deployment Manifest Endpoints
router.post('/v1/cluster/fabric', telemetryController.handleClusterFabricNode);
router.post('/api/v1/cluster/fabric', telemetryController.handleClusterFabricNode);
router.get('/v1/cluster/fabric', telemetryController.getClusterFabricNodes);
router.get('/api/v1/cluster/fabric', telemetryController.getClusterFabricNodes);

router.post('/v1/quantum/key-rotations', telemetryController.handleQuantumKeyRotationLedger);
router.post('/api/v1/quantum/key-rotations', telemetryController.handleQuantumKeyRotationLedger);
router.get('/v1/quantum/key-rotations', telemetryController.getQuantumKeyRotationLedgers);
router.get('/api/v1/quantum/key-rotations', telemetryController.getQuantumKeyRotationLedgers);
router.post('/v1/quantum/key-rotations/rotate', telemetryController.handleRotateQuantumKey);
router.post('/api/v1/quantum/key-rotations/rotate', telemetryController.handleRotateQuantumKey);

router.post('/v1/deployment/manifests', telemetryController.handleDeploymentManifest);
router.post('/api/v1/deployment/manifests', telemetryController.handleDeploymentManifest);
router.get('/v1/deployment/manifests', telemetryController.getDeploymentManifests);
router.get('/api/v1/deployment/manifests', telemetryController.getDeploymentManifests);
router.post('/v1/deployment/manifests/verify', telemetryController.handleVerifyDeploymentManifest);
router.post('/api/v1/deployment/manifests/verify', telemetryController.handleVerifyDeploymentManifest);

// v3.1.0 Consensus Mesh, Dynamic Routing Matrix & Agent Hot-Swapping Endpoints
router.post('/v1/consensus/mesh/sync', telemetryController.handleConsensusMeshSync);
router.post('/api/v1/consensus/mesh/sync', telemetryController.handleConsensusMeshSync);
router.get('/v1/consensus/mesh/sync', telemetryController.getConsensusMeshSyncs);
router.get('/api/v1/consensus/mesh/sync', telemetryController.getConsensusMeshSyncs);

router.post('/v1/routing/matrix', telemetryController.handleRoutingMatrixRule);
router.post('/api/v1/routing/matrix', telemetryController.handleRoutingMatrixRule);
router.get('/v1/routing/matrix', telemetryController.getRoutingMatrixRules);
router.get('/api/v1/routing/matrix', telemetryController.getRoutingMatrixRules);
router.post('/v1/routing/evaluate', telemetryController.handleEvaluateRoutingMatrix);
router.post('/api/v1/routing/evaluate', telemetryController.handleEvaluateRoutingMatrix);

router.post('/v1/hotswap/swaps', telemetryController.handleAgentHotSwapRecord);
router.post('/api/v1/hotswap/swaps', telemetryController.handleAgentHotSwapRecord);
router.get('/v1/hotswap/swaps', telemetryController.getAgentHotSwapRecords);
router.get('/api/v1/hotswap/swaps', telemetryController.getAgentHotSwapRecords);
router.post('/v1/hotswap/execute', telemetryController.handleExecuteAgentHotSwap);
router.post('/api/v1/hotswap/execute', telemetryController.handleExecuteAgentHotSwap);

// v3.2.0 Workflow Engine, Event Sourcing & State Reconstitution Endpoints
router.post('/v1/workflow/executions', telemetryController.handleWorkflowExecution);
router.post('/api/v1/workflow/executions', telemetryController.handleWorkflowExecution);
router.get('/v1/workflow/executions', telemetryController.getWorkflowExecutions);
router.get('/api/v1/workflow/executions', telemetryController.getWorkflowExecutions);

router.post('/v1/eventsourcing/streams', telemetryController.handleEventSourcingStream);
router.post('/api/v1/eventsourcing/streams', telemetryController.handleEventSourcingStream);
router.get('/v1/eventsourcing/streams', telemetryController.getEventSourcingStreams);
router.get('/api/v1/eventsourcing/streams', telemetryController.getEventSourcingStreams);

router.post('/v1/state/reconstitute', telemetryController.handleReconstituteState);
router.post('/api/v1/state/reconstitute', telemetryController.handleReconstituteState);

router.post('/v1/state/records', telemetryController.handleStateReconstitutionRecord);
router.post('/api/v1/state/records', telemetryController.handleStateReconstitutionRecord);
router.get('/v1/state/records', telemetryController.getStateReconstitutionRecords);
router.get('/api/v1/state/records', telemetryController.getStateReconstitutionRecords);

// v3.3.0 Vector Memory Indexing, Semantic Cache Engine & Memory Watchdog Endpoints
router.post('/v1/vector/memory/indices', telemetryController.handleVectorMemoryIndex);
router.post('/api/v1/vector/memory/indices', telemetryController.handleVectorMemoryIndex);
router.get('/v1/vector/memory/indices', telemetryController.getVectorMemoryIndices);
router.get('/api/v1/vector/memory/indices', telemetryController.getVectorMemoryIndices);

router.post('/v1/semantic/cache', telemetryController.handleSemanticCacheEntry);
router.post('/api/v1/semantic/cache', telemetryController.handleSemanticCacheEntry);
router.get('/v1/semantic/cache', telemetryController.getSemanticCacheEntries);
router.get('/api/v1/semantic/cache', telemetryController.getSemanticCacheEntries);

router.post('/v1/vector/memory/audit', telemetryController.handleVectorMemoryAudit);
router.post('/api/v1/vector/memory/audit', telemetryController.handleVectorMemoryAudit);
router.get('/v1/vector/memory/audit', telemetryController.getVectorIndexMemoryAudits);
router.get('/api/v1/vector/memory/audit', telemetryController.getVectorIndexMemoryAudits);

// v3.4.0 Adaptive Sampling & Multi-DB Failover Endpoints
router.post('/v1/adaptive-sampling/configs', telemetryController.handleAdaptiveSamplingConfig);
router.post('/api/v1/adaptive-sampling/configs', telemetryController.handleAdaptiveSamplingConfig);
router.get('/v1/adaptive-sampling/configs', telemetryController.getAdaptiveSamplingConfigs);
router.get('/api/v1/adaptive-sampling/configs', telemetryController.getAdaptiveSamplingConfigs);

router.post('/v1/adaptive-sampling/benchmark', telemetryController.handleBenchmarkAdaptiveSampling);
router.post('/api/v1/adaptive-sampling/benchmark', telemetryController.handleBenchmarkAdaptiveSampling);

router.post('/v1/storage/failover/audits', telemetryController.handleMultiDbFailoverAudit);
router.post('/api/v1/storage/failover/audits', telemetryController.handleMultiDbFailoverAudit);
router.get('/v1/storage/failover/audits', telemetryController.getMultiDbFailoverAudits);
router.get('/api/v1/storage/failover/audits', telemetryController.getMultiDbFailoverAudits);

// v3.5.0 Zero-Trust Mesh & Access Control Infrastructure Endpoints
router.post('/v1/mtls/certificates', telemetryController.handleSaveMtlsCertificate);
router.post('/api/v1/mtls/certificates', telemetryController.handleSaveMtlsCertificate);
router.get('/v1/mtls/certificates', telemetryController.getMtlsCertificates);
router.get('/api/v1/mtls/certificates', telemetryController.getMtlsCertificates);
router.post('/v1/mtls/certificates/rotate', telemetryController.handleRotateMtlsCertificate);
router.post('/api/v1/mtls/certificates/rotate', telemetryController.handleRotateMtlsCertificate);

router.post('/v1/zero-trust/sessions', telemetryController.handleZeroTrustSession);
router.post('/api/v1/zero-trust/sessions', telemetryController.handleZeroTrustSession);
router.get('/v1/zero-trust/sessions', telemetryController.getZeroTrustSessions);
router.get('/api/v1/zero-trust/sessions', telemetryController.getZeroTrustSessions);
router.post('/v1/zero-trust/sessions/revoke', telemetryController.handleRevokeZeroTrustSession);
router.post('/api/v1/zero-trust/sessions/revoke', telemetryController.handleRevokeZeroTrustSession);

router.post('/v1/acl/policies', telemetryController.handleSecurityAclPolicy);
router.post('/api/v1/acl/policies', telemetryController.handleSecurityAclPolicy);
router.get('/v1/acl/policies', telemetryController.getSecurityAclPolicies);
router.get('/api/v1/acl/policies', telemetryController.getSecurityAclPolicies);

router.post('/v1/acl/evaluate', telemetryController.handleEvaluateAclPolicy);
router.post('/api/v1/acl/evaluate', telemetryController.handleEvaluateAclPolicy);

router.post('/v1/acl/violations', telemetryController.handleAclViolationLog);
router.post('/api/v1/acl/violations', telemetryController.handleAclViolationLog);
router.get('/v1/acl/violations', telemetryController.getAclViolationLogs);
router.get('/api/v1/acl/violations', telemetryController.getAclViolationLogs);

router.post('/v1/acl/benchmark', telemetryController.handleBenchmarkAclEvaluation);
router.post('/api/v1/acl/benchmark', telemetryController.handleBenchmarkAclEvaluation);
// v3.6.0 Edge Telemetry Mesh Federation, Distributed Trace Aggregation & Health Consensus Quorum Endpoints
router.post('/v1/edge-mesh/nodes', telemetryController.handleEdgeMeshNode);
router.post('/api/v1/edge-mesh/nodes', telemetryController.handleEdgeMeshNode);
router.get('/v1/edge-mesh/nodes', telemetryController.getEdgeMeshNodes);
router.get('/api/v1/edge-mesh/nodes', telemetryController.getEdgeMeshNodes);

router.post('/v1/edge-mesh/sync', telemetryController.handleEdgeMeshSync);
router.post('/api/v1/edge-mesh/sync', telemetryController.handleEdgeMeshSync);
router.get('/v1/edge-mesh/sync', telemetryController.getEdgeMeshSyncs);
router.get('/api/v1/edge-mesh/sync', telemetryController.getEdgeMeshSyncs);

router.get('/v1/edge-mesh/stats', telemetryController.getEdgeMeshStats);
router.get('/api/v1/edge-mesh/stats', telemetryController.getEdgeMeshStats);

router.post('/v1/trace-collector/spans', telemetryController.handleTraceCollectorSpan);
router.post('/api/v1/trace-collector/spans', telemetryController.handleTraceCollectorSpan);
router.get('/v1/trace-collector/spans', telemetryController.getTraceCollectorSpans);
router.get('/api/v1/trace-collector/spans', telemetryController.getTraceCollectorSpans);

router.post('/v1/trace-collector/aggregate', telemetryController.handleTraceAggregation);
router.post('/api/v1/trace-collector/aggregate', telemetryController.handleTraceAggregation);
router.get('/v1/trace-collector/aggregate', telemetryController.getTraceAggregations);
router.get('/api/v1/trace-collector/aggregate', telemetryController.getTraceAggregations);

router.get('/v1/trace-collector/tree/:traceId', telemetryController.getDistributedTraceTree);
router.get('/api/v1/trace-collector/tree/:traceId', telemetryController.getDistributedTraceTree);

router.post('/v1/health-consensus/votes', telemetryController.handleHealthConsensusVote);
router.post('/api/v1/health-consensus/votes', telemetryController.handleHealthConsensusVote);
router.get('/v1/health-consensus/votes', telemetryController.getHealthConsensusVotes);
router.get('/api/v1/health-consensus/votes', telemetryController.getHealthConsensusVotes);

router.post('/v1/health-consensus/quorum', telemetryController.handleHealthConsensusQuorum);
router.post('/api/v1/health-consensus/quorum', telemetryController.handleHealthConsensusQuorum);
router.get('/v1/health-consensus/quorum', telemetryController.getHealthConsensusQuorums);
router.get('/api/v1/health-consensus/quorum', telemetryController.getHealthConsensusQuorums);

router.post('/v1/health-consensus/evaluate', telemetryController.handleEvaluateHealthConsensusQuorum);
router.post('/api/v1/health-consensus/evaluate', telemetryController.handleEvaluateHealthConsensusQuorum);

// v3.7.0 Swarm Intelligence Orchestrator, Dynamic Agent Pipeline Synthesis & Self-Optimizing Mesh Endpoints
router.post('/v1/pipeline/synthesize', telemetryController.handleSynthesizePipeline);
router.post('/api/v1/pipeline/synthesize', telemetryController.handleSynthesizePipeline);
router.post('/v3.7/pipeline/synthesize', telemetryController.handleSynthesizePipeline);
router.post('/api/v3.7/pipeline/synthesize', telemetryController.handleSynthesizePipeline);

router.get('/v1/pipeline/stats', telemetryController.getPipelineStats);
router.get('/api/v1/pipeline/stats', telemetryController.getPipelineStats);
router.get('/v3.7/pipeline/stats', telemetryController.getPipelineStats);
router.get('/api/v3.7/pipeline/stats', telemetryController.getPipelineStats);

router.get('/v1/pipeline/:pipelineId', telemetryController.getPipelineById);
router.get('/api/v1/pipeline/:pipelineId', telemetryController.getPipelineById);
router.get('/v3.7/pipeline/:pipelineId', telemetryController.getPipelineById);
router.get('/api/v3.7/pipeline/:pipelineId', telemetryController.getPipelineById);

router.post('/v1/mesh/optimize', telemetryController.handleOptimizeMesh);
router.post('/api/v1/mesh/optimize', telemetryController.handleOptimizeMesh);
router.post('/v3.7/mesh/optimize', telemetryController.handleOptimizeMesh);
router.post('/api/v3.7/mesh/optimize', telemetryController.handleOptimizeMesh);

router.get('/v1/mesh/optimization-log', telemetryController.getMeshOptimizationLog);
router.get('/api/v1/mesh/optimization-log', telemetryController.getMeshOptimizationLog);
router.get('/v3.7/mesh/optimization-log', telemetryController.getMeshOptimizationLog);
router.get('/api/v3.7/mesh/optimization-log', telemetryController.getMeshOptimizationLog);

router.post('/v1/swarm/capabilities/attest', telemetryController.handleAttestAgentCapability);
router.post('/api/v1/swarm/capabilities/attest', telemetryController.handleAttestAgentCapability);
router.post('/v3.7/swarm/capabilities/attest', telemetryController.handleAttestAgentCapability);
router.post('/api/v3.7/swarm/capabilities/attest', telemetryController.handleAttestAgentCapability);

router.get('/v1/swarm/capabilities/matrix', telemetryController.getAgentCapabilityMatrix);
router.get('/api/v1/swarm/capabilities/matrix', telemetryController.getAgentCapabilityMatrix);
router.get('/v3.7/swarm/capabilities/matrix', telemetryController.getAgentCapabilityMatrix);
router.get('/api/v3.7/swarm/capabilities/matrix', telemetryController.getAgentCapabilityMatrix);

// v3.8.0 Autonomous Multi-Agent Neural Telemetry Compression, Real-Time Distributed Trace Graph Synthesis & Swarm Mesh Policy Endpoints
router.post('/v1/neural-compression/compress', telemetryController.handleNeuralCompression);
router.post('/api/v1/neural-compression/compress', telemetryController.handleNeuralCompression);
router.post('/v3.8/neural-compression/compress', telemetryController.handleNeuralCompression);
router.post('/api/v3.8/neural-compression/compress', telemetryController.handleNeuralCompression);

router.get('/v1/neural-compression/stats', telemetryController.getNeuralCompressionStats);
router.get('/api/v1/neural-compression/stats', telemetryController.getNeuralCompressionStats);
router.get('/v3.8/neural-compression/stats', telemetryController.getNeuralCompressionStats);
router.get('/api/v3.8/neural-compression/stats', telemetryController.getNeuralCompressionStats);

router.post('/v1/trace-graph/synthesize', telemetryController.handleTraceGraphSynthesis);
router.post('/api/v1/trace-graph/synthesize', telemetryController.handleTraceGraphSynthesis);
router.post('/v3.8/trace-graph/synthesize', telemetryController.handleTraceGraphSynthesis);
router.post('/api/v3.8/trace-graph/synthesize', telemetryController.handleTraceGraphSynthesis);

router.get('/v1/trace-graph/stats', telemetryController.getTraceGraphStats);
router.get('/api/v1/trace-graph/stats', telemetryController.getTraceGraphStats);
router.get('/v3.8/trace-graph/stats', telemetryController.getTraceGraphStats);
router.get('/api/v3.8/trace-graph/stats', telemetryController.getTraceGraphStats);

router.post('/v1/swarm/policy/evaluate', telemetryController.handleEvaluateSwarmPolicy);
router.post('/api/v1/swarm/policy/evaluate', telemetryController.handleEvaluateSwarmPolicy);
router.post('/v3.8/swarm/policy/evaluate', telemetryController.handleEvaluateSwarmPolicy);
router.post('/api/v3.8/swarm/policy/evaluate', telemetryController.handleEvaluateSwarmPolicy);

router.get('/v1/swarm/policy/scorecard', telemetryController.getSwarmPolicyScorecard);
router.get('/api/v1/swarm/policy/scorecard', telemetryController.getSwarmPolicyScorecard);
router.get('/v3.8/swarm/policy/scorecard', telemetryController.getSwarmPolicyScorecard);
router.get('/api/v3.8/swarm/policy/scorecard', telemetryController.getSwarmPolicyScorecard);

// v4.0.0 Autonomous Multi-Agent Gateway, Multi-LLM Protocol Router & Enterprise Edge Proxy Fabric Endpoints
router.post('/v1/gateway', telemetryController.handleGatewayRoute);
router.post('/api/v1/gateway', telemetryController.handleGatewayRoute);
router.post('/v1/gateway/route', telemetryController.handleGatewayRoute);
router.post('/api/v1/gateway/route', telemetryController.handleGatewayRoute);

router.get('/v1/gateway/health', telemetryController.getGatewayHealth);
router.get('/api/v1/gateway/health', telemetryController.getGatewayHealth);

router.get('/v1/gateway/routes', telemetryController.getGatewayRoutes);
router.get('/api/v1/gateway/routes', telemetryController.getGatewayRoutes);

router.get('/v1/edge-proxy/stats', telemetryController.getEdgeProxyStats);
router.get('/api/v1/edge-proxy/stats', telemetryController.getEdgeProxyStats);

// v4.2.0 Autonomous Federated Multi-Cloud Telemetry Mesh & Real-Time Security Attestation Endpoints
router.post('/api/v4/federated-mesh', telemetryController.handleFederatedTelemetryPeer);
router.post('/v4.2/federated-mesh', telemetryController.handleFederatedTelemetryPeer);
router.post('/api/v4.2/federated-mesh', telemetryController.handleFederatedTelemetryPeer);
router.get('/api/v4/federated-mesh', telemetryController.getFederatedTelemetryPeers);
router.get('/v4.2/federated-mesh', telemetryController.getFederatedTelemetryPeers);
router.get('/api/v4.2/federated-mesh', telemetryController.getFederatedTelemetryPeers);

router.post('/api/v4/attestation', telemetryController.handleAttestAgentCapability);
router.post('/v4.2/attestation', telemetryController.handleAttestAgentCapability);
router.post('/api/v4.2/attestation', telemetryController.handleAttestAgentCapability);
router.get('/api/v4/attestation', telemetryController.getAgentCapabilityMatrix);
router.get('/v4.2/attestation', telemetryController.getAgentCapabilityMatrix);
router.get('/api/v4.2/attestation', telemetryController.getAgentCapabilityMatrix);

const { StorageAdapter } = require('../db/storage_adapter');

const healthResponseHandler = (req, res) => {
  const memUsage = process.memoryUsage();
  res.status(200).json({
    status: 'healthy',
    version: '4.2.0',
    service: 'Agent-Ping Telemetry, Swarm Governance & Loop Deadlock Engine',
    storage_engine: StorageAdapter.getEngineType(),
    memory: {
      rss_mb: Math.round(memUsage.rss / 1024 / 1024 * 100) / 100,
      heap_used_mb: Math.round(memUsage.heapUsed / 1024 / 1024 * 100) / 100,
      heap_total_mb: Math.round(memUsage.heapTotal / 1024 / 1024 * 100) / 100
    },
    timestamp: new Date().toISOString()
  });
};

// Health check endpoints
router.get('/health', telemetryController.getHealth || healthResponseHandler);
router.get('/v1/health', healthResponseHandler);
router.get('/v3.4/health', healthResponseHandler);
router.get('/v3.5/health', healthResponseHandler);
router.get('/v3.6/health', healthResponseHandler);
router.get('/v3.7/health', healthResponseHandler);
router.get('/v3.8/health', healthResponseHandler);
router.get('/v3.9/health', healthResponseHandler);
router.get('/v4.0/health', healthResponseHandler);
router.get('/v4.1/health', healthResponseHandler);
router.get('/api/v4.1/health', healthResponseHandler);
router.get('/v4.2/health', healthResponseHandler);
router.get('/api/v4.2/health', healthResponseHandler);

module.exports = router;
