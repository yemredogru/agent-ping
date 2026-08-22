const assert = require('assert');
const { consensusService, ConsensusService } = require('../src/services/consensus_service');

async function runConsensusZkProofTests() {
  console.log('🧪 Starting Agent-Ping v2.5.0 Multi-Agent Consensus & ZK Trace Proof Unit & Integration Test Suite...\n');

  // 1. Cluster Quorum Nodes & Leader Management
  console.log('1. Testing Cluster Quorum Node Registration & Leader Selection...');
  const testService = new ConsensusService();
  const nodes = testService.getNodes('*');
  assert.ok(nodes.length >= 3, 'Seed nodes should be initialized');

  const leader = testService.getLeader('*');
  assert.strictEqual(leader.role, 'LEADER', 'Leader node should be designated');

  const registered = testService.registerNode({
    node_id: 'node-ap-east-1',
    address: 'https://ap-east.agent-ping.internal',
    role: 'FOLLOWER',
    status: 'ONLINE'
  });
  assert.strictEqual(registered.node_id, 'node-ap-east-1');
  assert.strictEqual(testService.getNodes('*').length, 4);

  const heartbeatNode = testService.heartbeatNode('node-ap-east-1', 'ONLINE');
  assert.strictEqual(heartbeatNode.status, 'ONLINE');
  assert.ok(heartbeatNode.last_heartbeat);
  console.log('   ✅ Cluster node registration & heartbeats verified.');

  // 2. Zero-Knowledge HMAC Trace Proof Engine
  console.log('\n2. Testing Zero-Knowledge HMAC Trace Proof Generation & Verification...');
  const spanId = 'span_zk_test_1001';
  const stateData = { agent_id: 'agent_lead', step_index: 4, output_hash: 'abc123hash' };
  
  const proof = testService.generateTraceProof(spanId, stateData, 'custom_secret_key');
  assert.ok(proof.proof_id.startsWith('zk_proof_'));
  assert.strictEqual(proof.span_id, spanId);
  assert.ok(proof.state_hash);
  assert.ok(proof.zk_merkle_root);
  assert.ok(proof.signature);

  // Valid proof verification
  const validVerification = testService.verifyTraceProof(proof.proof_id, spanId, proof.signature, 'custom_secret_key');
  assert.strictEqual(validVerification.verified, true);
  assert.strictEqual(validVerification.span_id, spanId);

  // Invalid proof verification (tampered signature)
  const invalidVerification = testService.verifyTraceProof(proof.proof_id, spanId, 'invalid_signature_123', 'custom_secret_key');
  assert.strictEqual(invalidVerification.verified, false);
  console.log('   ✅ ZK HMAC trace proof generation & verification verified.');

  // 3. Multi-Agent Consensus Protocol & BFT/Raft Quorum Voting
  console.log('\n3. Testing State Proposal, Quorum Voting & Commit Lifecycle...');
  const proposal = testService.proposeState({
    workspace_id: 'ws_consensus_test',
    span_id: 'span_bft_2001',
    state_data: { decision: 'DEPLOY_MODEL_REVISION_V2' }
  });
  assert.ok(proposal.proposal_id);
  assert.strictEqual(proposal.status, 'COMMITTED');
  assert.ok(proposal.commit_index > 0);
  assert.ok(proposal.proof.verified);

  const proposalsList = testService.getProposals('ws_consensus_test');
  assert.strictEqual(proposalsList.length, 1);
  assert.strictEqual(proposalsList[0].proposal_id, proposal.proposal_id);

  // 4. Cluster Consensus Status & Quorum Health
  console.log('\n4. Testing Consensus Quorum Status Engine...');
  const statusInfo = testService.getConsensusStatus('ws_consensus_test');
  assert.strictEqual(statusInfo.status, 'healthy');
  assert.strictEqual(statusInfo.version, '2.6.0');
  assert.strictEqual(statusInfo.protocol, 'Raft-BFT Multi-Agent Quorum Engine');
  assert.ok(statusInfo.active_proposals >= 1);
  assert.ok(statusInfo.verified_proofs >= 1);
  console.log('   ✅ Consensus Quorum Status verified.');

  console.log('\n🎉 ALL CONSENSUS & ZK TRACE PROOF UNIT TESTS PASSED SUCCESSFULLY!');
}

if (require.main === module) {
  runConsensusZkProofTests().catch((err) => {
    console.error('❌ Consensus & ZK Trace Proof Unit Tests Failed:', err);
    process.exit(1);
  });
}

module.exports = { runConsensusZkProofTests };
