const assert = require('assert');
const auditLedgerService = require('../src/services/audit_ledger_service');
const rbacService = require('../src/services/rbac_service');
const { StorageAdapter, MemoryStorageAdapter, SQLiteStorageAdapter } = require('../src/db/storage_adapter');
const { AgentPingClient } = require('../src/client/index');

async function runEnterpriseAuditLedgerRbacTests() {
  console.log('🔒 Starting Enterprise Cryptographic Telemetry Audit Ledger & Zero-Trust RBAC Test Suite (v2.2.0)...');

  // 1. Merkle Tree & SHA-256 Payload Hashing Tests
  console.log('   1. Testing Merkle Tree Generation & Cryptographic Hashing...');
  const hash1 = auditLedgerService.hashPayload({ agent: 'agent-1', tokens: 100 });
  const hash2 = auditLedgerService.hashPayload({ agent: 'agent-2', tokens: 200 });
  assert.strictEqual(typeof hash1, 'string');
  assert.strictEqual(hash1.length, 64);

  const merkleRoot = auditLedgerService.generateMerkleRoot([hash1, hash2]);
  assert.strictEqual(typeof merkleRoot, 'string');
  assert.strictEqual(merkleRoot.length, 64);

  const emptyMerkleRoot = auditLedgerService.generateMerkleRoot([]);
  assert.strictEqual(typeof emptyMerkleRoot, 'string');
  console.log('   ✅ Merkle Tree calculation and payload hashing passed.');

  // 2. Audit Ledger Block Signing & Tampering Verification Tests
  console.log('   2. Testing HMAC Block Signing & Chain Validation...');
  const rec1 = auditLedgerService.createAuditRecord('ws_audit_test', [{ event: 'ping_1' }]);
  const rec2 = auditLedgerService.createAuditRecord('ws_audit_test', [{ event: 'ping_2' }]);

  assert.strictEqual(rec1.sequence_number, 1);
  assert.strictEqual(rec2.sequence_number, 2);
  assert.strictEqual(rec2.prev_merkle_root, rec1.merkle_root);

  const chainResult = auditLedgerService.verifyAuditLedgerChain([rec1, rec2]);
  assert.strictEqual(chainResult.valid, true, 'Valid audit ledger chain should pass verification');
  assert.strictEqual(chainResult.verifiedCount, 2);

  // Test Tampering Detection
  const tamperedRec = { ...rec2, merkle_root: auditLedgerService.hashPayload('TAMPERED') };
  const tamperedChainResult = auditLedgerService.verifyAuditLedgerChain([rec1, tamperedRec]);
  assert.strictEqual(tamperedChainResult.valid, false, 'Tampered block must fail chain verification');
  assert.ok(tamperedChainResult.errors.length > 0);
  console.log('   ✅ Cryptographic signature signing & tampering detection passed.');

  // 3. Zero-Trust RBAC Role Permissions & Key Generation
  console.log('   3. Testing Zero-Trust RBAC Permission Evaluation & Key Generation...');
  assert.strictEqual(rbacService.hasPermission('admin', 'telemetry:write'), true);
  assert.strictEqual(rbacService.hasPermission('telemetry_writer', 'telemetry:write'), true);
  assert.strictEqual(rbacService.hasPermission('telemetry_writer', 'admin:write'), false);
  assert.strictEqual(rbacService.hasPermission('auditor_read_only', 'telemetry:write'), false);

  const newKeyObj = await rbacService.createApiKey('ws_rbac_test', 'telemetry_writer', 600);
  assert.ok(newKeyObj.apiKey.startsWith('ap_live_'));
  assert.strictEqual(newKeyObj.workspace_id, 'ws_rbac_test');
  assert.strictEqual(newKeyObj.role, 'telemetry_writer');

  // Test Access Evaluation with Valid Key
  const evalValid = rbacService.evaluateAccess(newKeyObj.apiKey, 'telemetry:write', 'ws_rbac_test');
  assert.strictEqual(evalValid.authorized, true, 'Valid API key should be authorized');
  assert.strictEqual(evalValid.keyRecord.key_id, newKeyObj.key_id);

  // Test Access Evaluation with Role Permission Mismatch
  const evalRoleMismatch = rbacService.evaluateAccess(newKeyObj.apiKey, 'guardrails:write', 'ws_rbac_test');
  assert.strictEqual(evalRoleMismatch.authorized, false, 'Key with telemetry_writer role must lack guardrails:write');

  // Test Workspace Isolation Mismatch
  const evalWorkspaceMismatch = rbacService.evaluateAccess(newKeyObj.apiKey, 'telemetry:write', 'ws_other_workspace');
  assert.strictEqual(evalWorkspaceMismatch.authorized, false, 'Workspace mismatch must be rejected');

  // Test Invalid Key Rejection
  const evalInvalid = rbacService.evaluateAccess('ap_live_invalidkey123', 'telemetry:write', 'ws_rbac_test');
  assert.strictEqual(evalInvalid.authorized, false, 'Unknown API key must be rejected');

  // Test Key Revocation
  const revokeRes = await rbacService.revokeKey(newKeyObj.key_id);
  assert.strictEqual(revokeRes, true, 'Key revocation should return true');

  const evalRevoked = rbacService.evaluateAccess(newKeyObj.apiKey, 'telemetry:write', 'ws_rbac_test');
  assert.strictEqual(evalRevoked.authorized, false, 'Revoked API key must be rejected');
  console.log('   ✅ Zero-Trust RBAC permissions, workspace isolation & revocation passed.');

  // 4. Storage Adapter Persistence for Audit Ledger & RBAC Keys
  console.log('   4. Testing Multi-DB Storage Persistence for Audit Ledger & RBAC Keys...');
  const memAdapter = new MemoryStorageAdapter();
  await memAdapter.init();

  await memAdapter.saveAuditLedgerRecord(rec1);
  const fetchedMemLedger = await memAdapter.getAuditLedgerRecords({ workspace_id: 'ws_audit_test' });
  assert.strictEqual(fetchedMemLedger.length, 1);
  assert.strictEqual(fetchedMemLedger[0].ledger_id, rec1.ledger_id);

  await memAdapter.saveRbacKey(newKeyObj);
  const fetchedMemKeys = await memAdapter.getRbacKeys({ workspace_id: 'ws_rbac_test' });
  assert.strictEqual(fetchedMemKeys.length, 1);
  assert.strictEqual(fetchedMemKeys[0].key_id, newKeyObj.key_id);

  const sqliteAdapter = new SQLiteStorageAdapter({ dbPath: ':memory:' });
  await sqliteAdapter.init();
  await sqliteAdapter.saveAuditLedgerRecord(rec1);
  const fetchedSqliteLedger = await sqliteAdapter.getAuditLedgerRecords({ workspace_id: 'ws_audit_test' });
  assert.strictEqual(fetchedSqliteLedger.length, 1);
  assert.strictEqual(fetchedSqliteLedger[0].ledger_id, rec1.ledger_id);

  await sqliteAdapter.saveRbacKey(newKeyObj);
  const fetchedSqliteKeys = await sqliteAdapter.getRbacKeys({ workspace_id: 'ws_rbac_test' });
  assert.strictEqual(fetchedSqliteKeys.length, 1);
  assert.strictEqual(fetchedSqliteKeys[0].key_id, newKeyObj.key_id);

  await sqliteAdapter.updateRbacKeyStatus(newKeyObj.key_id, 'REVOKED');
  const fetchedRevokedKeys = await sqliteAdapter.getRbacKeys({ workspace_id: 'ws_rbac_test' });
  assert.strictEqual(fetchedRevokedKeys[0].status, 'REVOKED');
  await sqliteAdapter.close();
  console.log('   ✅ Storage adapter persistence across Memory & SQLite passed.');

  console.log('\n🎉 ALL ENTERPRISE AUDIT LEDGER & ZERO-TRUST RBAC TESTS PASSED SUCCESSFULLY!');
}

module.exports = {
  runEnterpriseAuditLedgerRbacTests
};
