const assert = require('assert');
const http = require('http');
const WebSocket = require('ws');
const { calculateTokenCost } = require('../src/pricing/token_calculator');
const sessionManager = require('../src/websocket/session_manager');
const telemetryService = require('../src/services/telemetry_service');
const app = require('../src/app');
const { initWebSocketServer, stopWebSocketServer } = require('../src/websocket/server');

const { runLoadAndBackpressureTests } = require('./websocket_load_test');
const { runMultiDbStorageTests } = require('./multi_db_storage.test');
const { runSdkPackageTests } = require('./sdk_package.test');
const { runOtlpAndPrometheusTests } = require('./otlp_prometheus_load.test');
const { runV17TraceAndFallbackTests } = require('./v1.7_trace_fallback_load.test');
const { runVerificationSuite: runV18AnalyticsAndAlertingTests } = require('./v1.8_analytics_alerting_load.test');
const { runVerificationSuite: runV19CascadeAndDeadlockTests } = require('./v1.9_cascade_deadlock_load.test');
const { runVerificationSuite: runV20GuardrailsSwarmAuditTests } = require('./v2.0_guardrails_swarm_audit.test');
const { runVerificationSuite: runV21MultiRegionAndShardedPostgresTests } = require('./v2.1_multi_region_sharded_postgres.test');
const { runVerificationSuite: runV22CryptographicAuditLedgerRbacTests } = require('./v2.2_cryptographic_audit_ledger_rbac.test');
const { runVerificationSuite: runV23TelemetryCompressionEdgeCacheTests } = require('./v2.3_telemetry_compression_edge_cache_load.test');
const { runVerificationSuite: runV24SelfHealingMeshInfrastructureTests } = require('./v2.4_self_healing_mesh_infrastructure.test');
const { runVerificationSuite: runV25ConsensusZkProofTests } = require('./v2.5_multi_agent_consensus_zk_proof.test');
const { runVerificationSuite: runV26CrossAgentSemanticMemoryMeshTests } = require('./v2.6_cross_agent_semantic_memory_mesh.test');
const { runV27AutonomousTelemetryPipelineAutoscaleTests } = require('./v2.7_autonomous_telemetry_pipeline_autoscale.test');
const { runV28TelemetryReplaySyntheticProbingTests } = require('./v2.8_telemetry_replay_synthetic_probing.test');
const { runV29AutonomousSwarmGovernanceFederatedMeshTests } = require('./v2.9_autonomous_swarm_governance_federated_mesh.test');
const { runV30MultiClusterFabricQuantumMeshTests } = require('./v3.0_multi_cluster_fabric_quantum_mesh.test');
const { runV31ConsensusRoutingHotswapTests } = require('./v3.1_consensus_routing_hotswap.test');
const { runV32WorkflowEventSourcingStateReconstitutionTests } = require('./v3.2_workflow_event_sourcing_state_reconstitution.test');
const { runV33VectorMemorySemanticCacheTests } = require('./v3.3_vector_memory_semantic_cache.test');
const { runV34AdaptiveSamplingAndInfrastructureTests } = require('./v3.4_adaptive_sampling_and_infrastructure.test');
const { runV35ZeroTrustMeshAndAccessControlTests } = require('./v3.5_zero_trust_mesh_and_access_control.test');
const { runV36EdgeMeshInfrastructureTests } = require('./v3.6_edge_mesh_infrastructure.test');
const { runV37SwarmIntelligenceAndMeshOptimizerTests } = require('./v3.7_swarm_intelligence_mesh_optimizer.test');
const { runV38NeuralCompressionAndSwarmPolicyTests } = require('./v3.8_neural_compression_swarm_policy.test');
const { runV39WebsocketStreamingAndSdkInfrastructureTests } = require('./v3.9_websocket_streaming_sdk_infrastructure.test');
const { runV40GatewayAndEdgeProxyInfrastructureTests } = require('./v4.0_gateway_edge_proxy_infrastructure.test');
const { runV41SwarmGovernanceDeadlockInfrastructureTests } = require('./v4.1_swarm_governance_deadlock_infrastructure.test');
const { runV42MultiCloudMeshAttestationTests } = require('./v4.2_multi_cloud_mesh_attestation.test');

async function runTests() {
  console.log('🧪 Starting Agent-Ping v4.2.0 Verification Test Suite...\n');

  // Test 1: Token Pricing Calculator
  console.log('1. Testing Token Pricing Calculator...');
  const gpt4oCost = calculateTokenCost('gpt-4o', 1000000, 1000000);
  assert.strictEqual(gpt4oCost.promptCostUsd, 2.50, 'GPT-4o prompt cost should be $2.50');
  assert.strictEqual(gpt4oCost.completionCostUsd, 10.00, 'GPT-4o completion cost should be $10.00');
  assert.strictEqual(gpt4oCost.totalCostUsd, 12.50, 'GPT-4o total cost should be $12.50');
  const claudeCost = calculateTokenCost('openrouter/anthropic/claude-3.5-sonnet', 1250, 420);
  assert.strictEqual(claudeCost.totalCostUsd, 0.01005, 'Claude 3.5 Sonnet total cost should match');
  console.log('   ✅ Token Pricing Calculator tests passed.');

  // Test 2: WebSocket Telemetry Server Handshake & Streaming
  console.log('\n2. Testing WebSocket Server & Real-Time Telemetry Streaming...');
  const server = http.createServer(app);
  initWebSocketServer(server);

  await new Promise((resolve, reject) => {
    server.listen(0, async () => {
      const port = server.address().port;
      const wsUrl = `ws://localhost:${port}/ws/v1/telemetry?workspace_id=ws_test_runner`;
      const ws = new WebSocket(wsUrl);

      let ackReceived = false;

      ws.on('message', async (data) => {
        const frame = JSON.parse(data.toString());
        if (frame.event_type === 'SYSTEM_ACK') {
          assert.strictEqual(frame.status, 'CONNECTED');
          assert.strictEqual(frame.workspace_id, 'ws_test_runner');
          assert.strictEqual(frame.server_version, '4.2.0');
          ackReceived = true;

          // Process telemetry ping to verify live stream broadcast
          await telemetryService.processTelemetryPing('ws_test_runner', {
            agent_name: 'runner-agent',
            model: 'gpt-4o',
            prompt_tokens: 500,
            completion_tokens: 250
          });
        } else if (frame.event_type === 'TOKEN_STREAM') {
          assert.strictEqual(frame.workspace_id, 'ws_test_runner');
          assert.strictEqual(frame.agent_id, 'runner-agent');
          assert.strictEqual(frame.metrics.total_tokens, 750);
          console.log('   ✅ WebSocket Handshake & Token Stream Broadcast passed.');
          ws.close();
          stopWebSocketServer();
          server.close(resolve);
        }
      });

      ws.on('error', reject);
    });
  });

  // Test 3: Prometheus Scraper & OTLP Gateway Load Test Suite
  console.log('\n3. Testing Prometheus Scraper & OTLP Trace Gateway Ingestion Load...');
  await runOtlpAndPrometheusTests();

  // Test 4: WebSocket 50k Load & Backpressure Control
  console.log('\n4. Testing 50k WebSocket Session Capacity & Backpressure Policy...');
  await runLoadAndBackpressureTests();

  // Test 5: Multi-Database Storage Adapter Test Suite
  console.log('\n5. Testing Multi-Database Storage Adapter Layer (PostgreSQL, SQLite, In-Memory)...');
  await runMultiDbStorageTests();

  // Test 6: SDK Packages Test Suite (Node.js/TS & Python Sync/Async)
  console.log('\n6. Testing Complete Node.js / TS & Python SDK Packages...');
  await runSdkPackageTests();

  // Test 7: v1.7.0 W3C Trace Context & Model Fallback Circuit Breakers
  console.log('\n7. Testing v1.7.0 W3C Trace Context & Model Fallback Circuit Breaker Infrastructure...');
  await runV17TraceAndFallbackTests();

  // Test 8: v1.8.0 Telemetry Analytics, Webhook Alerting Engine & Trace DAG Infrastructure
  console.log('\n8. Testing v1.8.0 Telemetry Analytics, Webhook Alerting Engine & Trace DAG Infrastructure...');
  await runV18AnalyticsAndAlertingTests();

  // Test 9: v1.9.0 Subagent Cascade & Deadlock Engine Infrastructure
  console.log('\n9. Testing v1.9.0 Subagent Cascade & Deadlock Engine Infrastructure...');
  await runV19CascadeAndDeadlockTests();

  // Test 10: v2.0.0 Guardrails, Swarm Graph & Audit Infrastructure
  console.log('\n10. Testing v2.0.0 Guardrails, Swarm Graph & Audit Infrastructure...');
  await runV20GuardrailsSwarmAuditTests();

  // Test 11: v2.1.0 Multi-Region & Sharded PostgreSQL Infrastructure
  console.log('\n11. Testing v2.1.0 Multi-Region Edge Mesh & PostgreSQL Sharded Infrastructure...');
  await runV21MultiRegionAndShardedPostgresTests();

  // Test 12: v2.2.0 Cryptographic Telemetry Audit Ledger & Zero-Trust RBAC Infrastructure
  console.log('\n12. Testing v2.2.0 Cryptographic Telemetry Audit Ledger & Zero-Trust RBAC Infrastructure...');
  await runV22CryptographicAuditLedgerRbacTests();

  // Test 13: v2.3.0 High-Performance Telemetry Compression Engine, Delta Stream Protocol & Edge Gateway Cache
  console.log('\n13. Testing v2.3.0 High-Performance Telemetry Compression Engine, Delta Stream Protocol & Edge Gateway Cache...');
  await runV23TelemetryCompressionEdgeCacheTests();

  // Test 14: v2.4.0 Self-Healing Mesh Infrastructure, Circuit Breaker Failover Resilience & Remediation Dispatch Engine
  console.log('\n14. Testing v2.4.0 Self-Healing Mesh Infrastructure, Circuit Breaker Failover Resilience & Remediation Dispatch Engine...');
  await runV24SelfHealingMeshInfrastructureTests();

  // Test 15: v2.5.0 Multi-Agent Consensus Protocol, Zero-Knowledge Trace Proof Verification & Cluster Quorum Engine
  console.log('\n15. Testing v2.5.0 Multi-Agent Consensus Protocol, Zero-Knowledge Trace Proof Verification & Cluster Quorum Engine...');
  await runV25ConsensusZkProofTests();

  // Test 16: v2.6.0 Cross-Agent Semantic Memory Mesh, Vector Indexing Storage Pools & Operational Performance
  console.log('\n16. Testing v2.6.0 Cross-Agent Semantic Memory Mesh, Vector Indexing Storage Pools & Operational Performance...');
  await runV26CrossAgentSemanticMemoryMeshTests();

  // Test 17: v2.7.0 Autonomous Telemetry Event Bus & Swarm Auto-Scaling Infrastructure
  console.log('\n17. Testing v2.7.0 Autonomous Telemetry Event Bus, Swarm Auto-Scaling Policy Engine & Dynamic Pipeline Dispatcher...');
  await runV27AutonomousTelemetryPipelineAutoscaleTests();

  // Test 18: v2.8.0 Telemetry Stream Replay, Synthetic Agent Probing & Chaos Remediation Engine
  console.log('\n18. Testing v2.8.0 Autonomous Telemetry Stream Replay, Synthetic Agent Probing & Chaos Remediation Engine...');
  await runV28TelemetryReplaySyntheticProbingTests();

  // Test 19: v2.9.0 Autonomous Swarm Self-Governance, Federated Telemetry Mesh & Real-Time Anomaly Synthesis Engine
  console.log('\n19. Testing v2.9.0 Autonomous Swarm Self-Governance, Federated Telemetry Mesh & Real-Time Anomaly Synthesis Engine...');
  await runV29AutonomousSwarmGovernanceFederatedMeshTests();

  // Test 20: v3.0.0 Verified Deployment Manifests, Multi-Region Cluster Fabric Networking & Post-Quantum Cryptographic Key Rotation Ledgers
  console.log('\n20. Testing v3.0.0 Verified Deployment Manifests, Multi-Region Cluster Fabric Networking & Post-Quantum Cryptographic Key Rotation Ledgers...');
  await runV30MultiClusterFabricQuantumMeshTests();

  // Test 21: v3.1.0 Multi-Agent Consensus Mesh, Dynamic Provider Routing Matrix & Sub-Second Agent Hot-Swapping Infrastructure
  console.log('\n21. Testing v3.1.0 Multi-Agent Consensus Mesh, Dynamic Provider Routing Matrix & Sub-Second Agent Hot-Swapping Infrastructure...');
  await runV31ConsensusRoutingHotswapTests();

  // Test 22: v3.2.0 Workflow Engine, Cross-Cluster Event Sourcing Stream & Sub-15ms State Reconstitution Fabric
  console.log('\n22. Testing v3.2.0 Workflow Engine, Cross-Cluster Event Sourcing Stream & Sub-15ms State Reconstitution Fabric...');
  await runV32WorkflowEventSourcingStateReconstitutionTests();

  // Test 23: v3.3.0 Vector Memory Indexing, Semantic Cache Engine & Memory Usage Watchdog
  console.log('\n23. Testing v3.3.0 Vector Memory Indexing, Semantic Cache Engine & Memory Usage Watchdog...');
  await runV33VectorMemorySemanticCacheTests();

  // Test 24: v3.4.0 Infrastructure Resilience, High-Volume Telemetry Ingest & Adaptive Sampling
  console.log('\n24. Testing v3.4.0 Infrastructure Resilience, High-Volume Telemetry Ingest & Adaptive Sampling...');
  await runV34AdaptiveSamplingAndInfrastructureTests();

  // Test 25: v3.5.0 Zero-Trust Mesh & Access Control Infrastructure
  console.log('\n25. Testing v3.5.0 Zero-Trust Mesh & Access Control Infrastructure...');
  await runV35ZeroTrustMeshAndAccessControlTests();

  // Test 26: v3.6.0 Edge Mesh Federation, Distributed Trace Aggregation & Health Consensus Quorum Infrastructure
  console.log('\n26. Testing v3.6.0 Edge Mesh Federation, Distributed Trace Aggregation & Health Consensus Quorum Infrastructure...');
  await runV36EdgeMeshInfrastructureTests();

  // Test 27: v3.7.0 Swarm Intelligence Orchestrator, Dynamic Agent Pipeline Synthesis & Self-Optimizing Mesh Fabric
  console.log('\n27. Testing v3.7.0 Swarm Intelligence Orchestrator, Dynamic Agent Pipeline Synthesis & Mesh Optimizer Infrastructure...');
  await runV37SwarmIntelligenceAndMeshOptimizerTests();

  // Test 28: v3.8.0 Neural Telemetry Compression, Real-Time Distributed Trace Graph Synthesis & Swarm Mesh Policy Engine
  console.log('\n28. Testing v3.8.0 Neural Telemetry Compression, Real-Time Distributed Trace Graph Synthesis & Swarm Mesh Policy Engine...');
  await runV38NeuralCompressionAndSwarmPolicyTests();

  // Test 29: v3.9.0 Real-Time WebSocket Telemetry Streaming, SDK & Infrastructure Suite
  console.log('\n29. Testing v3.9.0 Real-Time WebSocket Telemetry Streaming, SDK & Infrastructure Suite...');
  await runV39WebsocketStreamingAndSdkInfrastructureTests();

  // Test 30: v4.0.0 Autonomous Multi-Agent Gateway, Multi-LLM Protocol Router & Enterprise Edge Proxy Fabric
  await runV40GatewayAndEdgeProxyInfrastructureTests();

  // Test 31: v4.1.0 Swarm Governance Infrastructure & Database Schema
  await runV41SwarmGovernanceDeadlockInfrastructureTests();

  // Test 32: v4.2.0 Autonomous Federated Multi-Cloud Telemetry Mesh & Real-Time Security Attestation Engine
  await runV42MultiCloudMeshAttestationTests();

  console.log('\n🎉 ALL AGENT-PING V4.2.0 VERIFICATION TESTS PASSED SUCCESSFULLY!');
  process.exit(0);
}

runTests().catch((err) => {
  console.error('\n❌ Test Suite Failed:', err.message);
  process.exit(1);
});
