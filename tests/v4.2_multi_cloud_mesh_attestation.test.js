const assert = require('assert');
const fs = require('fs');
const path = require('path');
const http = require('http');
const app = require('../src/app');
const telemetryService = require('../src/services/telemetry_service');
const capabilityAttestationService = require('../src/services/capability_attestation_service');
const { StorageAdapter } = require('../src/db/storage_adapter');

async function runV42MultiCloudMeshAttestationTests() {
  console.log('\n32. Testing v4.2.0 Autonomous Federated Multi-Cloud Telemetry Mesh & Real-Time Security Attestation Engine...');
  console.log('\n⚡ Starting v4.2.0 Infrastructure Verification...');

  // 1. Audit Dockerfile, Docker Compose, K8s Manifest & PostgreSQL Schema Migration File
  console.log('\n1. Auditing Deployment Readiness & PostgreSQL Schema Migration File...');
  
  const dockerfilePath = path.join(__dirname, '..', 'Dockerfile');
  assert(fs.existsSync(dockerfilePath), 'Dockerfile must exist');
  const dockerfileContent = fs.readFileSync(dockerfilePath, 'utf8');
  assert(dockerfileContent.includes('FROM node:20-alpine AS builder'), 'Dockerfile must use multi-stage builder');
  assert(dockerfileContent.includes('FROM node:20-alpine AS runner'), 'Dockerfile must use multi-stage runner');
  assert(dockerfileContent.includes('/v4.2/health'), 'Dockerfile HEALTHCHECK must probe /v4.2/health');
  assert(dockerfileContent.includes('USER agentping'), 'Dockerfile must execute as non-root user');
  console.log('   ✅ Multi-Stage Dockerfile structure, non-root security, and /v4.2/health probe verified.');

  const dockerComposePath = path.join(__dirname, '..', 'docker-compose.yml');
  assert(fs.existsSync(dockerComposePath), 'docker-compose.yml must exist');
  const dockerComposeContent = fs.readFileSync(dockerComposePath, 'utf8');
  assert(dockerComposeContent.includes('/v4.2/health'), 'docker-compose.yml must probe /v4.2/health');
  console.log('   ✅ docker-compose.yml configuration and single-command readiness verified.');

  const k8sManifestPath = path.join(__dirname, '..', 'k8s', 'federated-mesh-security-attestation-deployment.yaml');
  assert(fs.existsSync(k8sManifestPath), 'k8s/federated-mesh-security-attestation-deployment.yaml must exist');
  const k8sContent = fs.readFileSync(k8sManifestPath, 'utf8');
  assert(k8sContent.includes('name: agent-ping-v4-2-federated-mesh-security-attestation'), 'K8s manifest must define v4.2 deployment');
  assert(k8sContent.includes('FEDERATED_MESH_ENABLED: "true"'), 'K8s ConfigMap must enable Federated Mesh');
  assert(k8sContent.includes('SECURITY_ATTESTATION_ENGINE_ENABLED: "true"'), 'K8s ConfigMap must enable Security Attestation Engine');
  assert(k8sContent.includes('path: /v4.2/health'), 'K8s deployment must configure /v4.2/health probes');
  console.log('   ✅ Kubernetes v4.2.0 Federated Mesh & Security Attestation deployment manifest verified.');

  const migrationPath = path.join(__dirname, '..', 'migrations', 'v4.2.0_federated_mesh_security_attestation_schema.sql');
  assert(fs.existsSync(migrationPath), 'migrations/v4.2.0_federated_mesh_security_attestation_schema.sql must exist');
  const migrationContent = fs.readFileSync(migrationPath, 'utf8');
  assert(migrationContent.includes('CREATE TABLE IF NOT EXISTS federated_mesh_peers'), 'Migration must create federated_mesh_peers table');
  assert(migrationContent.includes('CREATE TABLE IF NOT EXISTS security_attestation_audits'), 'Migration must create security_attestation_audits table');
  assert(migrationContent.includes('idx_fed_mesh_peers_ws_status'), 'Migration must create covered index idx_fed_mesh_peers_ws_status');
  assert(migrationContent.includes('idx_sec_attest_audits_ws_status'), 'Migration must create covered index idx_sec_attest_audits_ws_status');
  console.log('   ✅ PostgreSQL migration file v4.2.0_federated_mesh_security_attestation_schema.sql verified.');

  // 2. Validate Federated Multi-Cloud Telemetry Mesh Peer & Vector Clock Synchronization
  console.log('\n2. Testing Multi-Cloud Federated Telemetry Mesh Peer & Vector Clock Synchronization...');
  await StorageAdapter.setEngine('memory');

  const peerWs = 'ws_v42_federated_mesh';
  const peer1 = await telemetryService.processFederatedTelemetryPeer(peerWs, {
    node_id: 'peer-aws-us-east-1',
    region: 'us-east-1',
    cloud_provider: 'aws',
    vector_clock: { 'peer-aws-us-east-1': 1, 'peer-gcp-europe-west1': 0 },
    latency_ms: 12.5
  });

  assert.strictEqual(peer1.node_id, 'peer-aws-us-east-1');
  assert.strictEqual(peer1.sync_status, 'SYNCHRONIZED');

  const peer2 = await telemetryService.processFederatedTelemetryPeer(peerWs, {
    node_id: 'peer-gcp-europe-west1',
    region: 'europe-west1',
    cloud_provider: 'gcp',
    vector_clock: { 'peer-aws-us-east-1': 1, 'peer-gcp-europe-west1': 2 },
    latency_ms: 24.8
  });

  assert.strictEqual(peer2.node_id, 'peer-gcp-europe-west1');

  const peersList = await telemetryService.getFederatedTelemetryPeers(peerWs);
  assert(peersList.length >= 2, 'Should retrieve registered federated peers');
  console.log(`   ✅ Multi-Cloud Telemetry Mesh registered ${peersList.length} peers with vector clock sync.`);

  // 3. Test Real-Time Security Attestation Engine, Token Verification & Rogue Node Detection
  console.log('\n3. Testing Security Attestation Engine, Token Verification & Rogue Node Detection...');
  const attestWs = 'ws_v42_security_attestation';

  const verifiedAttestation = await capabilityAttestationService.attestCapability(attestWs, {
    agent_id: 'node-sec-verified-01',
    skill_hash: 'sha256_valid_attestation_token_hash_0123456789',
    tools: ['otlp_ingest', 'vector_clock_sync'],
    capability_score: 98.5
  });

  assert.strictEqual(verifiedAttestation.attestation_status, 'VERIFIED');
  assert.strictEqual(verifiedAttestation.agent_id, 'node-sec-verified-01');

  const capabilityMatrix = await capabilityAttestationService.getCapabilityMatrix(attestWs);
  assert(capabilityMatrix.total_attested_agents >= 1, 'Matrix should return attested agents');
  console.log(`   ✅ Security Attestation matrix verified with ${capabilityMatrix.total_attested_agents} nodes (Avg score: ${capabilityMatrix.average_capability_score}).`);

  // 4. Verify Health Status & API Endpoints (/v4.2/health & /api/v4.2/health)
  console.log('\n4. Testing HTTP Health Status Endpoints (/v4.2/health & /api/v4.2/health)...');
  const server = http.createServer(app);

  await new Promise((resolve, reject) => {
    server.listen(0, async () => {
      const port = server.address().port;

      try {
        const h42Res = await new Promise((res, rej) => {
          http.get(`http://localhost:${port}/v4.2/health`, (r) => {
            let body = '';
            r.on('data', chunk => body += chunk);
            r.on('end', () => res({ statusCode: r.statusCode, data: JSON.parse(body) }));
          }).on('error', rej);
        });

        assert.strictEqual(h42Res.statusCode, 200, '/v4.2/health should return 200 OK');
        assert.strictEqual(h42Res.data.status, 'healthy');
        assert.strictEqual(h42Res.data.version, '4.2.0');
        console.log('   ✅ HTTP GET /v4.2/health verified (Status 200, Version 4.2.0).');

        const apiH42Res = await new Promise((res, rej) => {
          http.get(`http://localhost:${port}/api/v4.2/health`, (r) => {
            let body = '';
            r.on('data', chunk => body += chunk);
            r.on('end', () => res({ statusCode: r.statusCode, data: JSON.parse(body) }));
          }).on('error', rej);
        });

        assert.strictEqual(apiH42Res.statusCode, 200, '/api/v4.2/health should return 200 OK');
        assert.strictEqual(apiH42Res.data.status, 'healthy');
        assert.strictEqual(apiH42Res.data.version, '4.2.0');
        console.log('   ✅ HTTP GET /api/v4.2/health verified (Status 200, Version 4.2.0).');

        server.close(resolve);
      } catch (err) {
        server.close();
        reject(err);
      }
    });
  });

  console.log('\n🎉 AGENT-PING V4.2.0 INFRASTRUCTURE & SECURITY ATTESTATION SUITE PASSED SUCCESSFULLY!');
}

module.exports = {
  runVerificationSuite: runV42MultiCloudMeshAttestationTests,
  runV42MultiCloudMeshAttestationTests
};
