'use strict';

/**
 * Milestone 5 Automated Test Suite:
 * Proposal Persistence, Deterministic SHA-256 Hashing, & Stale Protection
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const { ReconciliationEngine, computeMasterHash, validateProposalStaleness } = require('../extension/reconciliation/reconciler.js');
const { MockAIProvider } = require('../extension/reconciliation/provider-boundary.js');

const sampleMasterPath = path.resolve(__dirname, 'fixtures/sample_master.md');

async function runMilestone5Tests() {
  console.log('====================================================');
  console.log('Milestone 5 Automated Test Suite: Persistence & Stale Protection');
  console.log('====================================================\n');

  const baseMasterText = `
# Sample Project Master

## 1. Executive Summary
This is a sample Project Master file.

## 2. Requirements
- Requirement 1: User explicitly selects the project master file.
- Requirement 2: Old API sync mechanism.

## 3. Constraints
- Must run on same machine as Firefox.

## 4. Current Technical Specifications
- Host identifier: local_ai_context_manager.

## 5. Accepted Decisions
- 2026-08-24: Host exposes application-specific action master.read.
`.trim();

  // Test 1: Deterministic SHA-256 Hashing (Identical Master -> Identical Hash)
  console.log('[TEST 1] Testing Deterministic SHA-256 Hashing...');
  const hash1 = await computeMasterHash(baseMasterText);
  const hash2 = await computeMasterHash(baseMasterText.replace(/\n/g, '\r\n')); // CRLF vs LF normalization

  console.log('[RESULT 1] Hash 1 (LF):', hash1);
  console.log('[RESULT 1] Hash 2 (CRLF):', hash2);
  assert.strictEqual(typeof hash1, 'string');
  assert.strictEqual(hash1.length, 64, 'Expected 64-char hex SHA-256 hash');
  assert.strictEqual(hash1, hash2, 'Normalized CRLF and LF must yield identical hash');
  console.log('[PASS 1] Deterministic SHA-256 hashing verified!\n');

  // Test 2: Changed Master -> Different Hash
  console.log('[TEST 2] Testing Changed Master -> Different Hash...');
  const modifiedMasterText = baseMasterText + '\n- Extra line added externally.';
  const hashModified = await computeMasterHash(modifiedMasterText);

  console.log('[RESULT 2] Modified Hash:', hashModified);
  assert.notStrictEqual(hash1, hashModified, 'Modified Master content must produce different hash');
  console.log('[PASS 2] Modified Master content hash differentiation verified!\n');

  // Test 3: Proposal Generation with baseMasterHash
  console.log('[TEST 3] Testing Proposal Generation with baseMasterHash...');
  const engine = new ReconciliationEngine(new MockAIProvider());
  const turns = [
    { role: 'user', content: 'We decided to replace the old sync mechanism. Let\'s make native host read our requirement 2.' }
  ];

  const reconcileRes = await engine.reconcile({
    masterText: baseMasterText,
    conversationTurns: turns,
    masterPath: 'E:/test/sample_master.md'
  });

  console.log('[RESULT 3] Proposal Base Hash:', reconcileRes.baseMasterHash);
  assert.strictEqual(reconcileRes.baseMasterHash, hash1, 'Proposal must record correct baseMasterHash');
  assert.strictEqual(reconcileRes.proposals.length, 1);
  console.log('[PASS 3] Proposal generation with baseMasterHash verified!\n');

  // Test 4: Proposal Persistence & Deserialization (Simulated Popup Reopen)
  console.log('[TEST 4] Testing Proposal Persistence & Session Reopen...');
  const serialized = engine.serializeProposalData();
  console.log('[RESULT 4] Serialized State:', JSON.stringify(serialized, null, 2));

  assert.strictEqual(serialized.baseMasterHash, hash1);
  assert.strictEqual(serialized.masterPath, 'E:/test/sample_master.md');
  assert.strictEqual(serialized.proposals.length, 1);
  assert.strictEqual(serialized.proposals[0].reviewState, 'pending');

  // Simulate a fresh engine instance restoring state on popup reopen
  const restoredEngine = new ReconciliationEngine(new MockAIProvider());
  restoredEngine.deserializeProposalData(serialized);

  const restoredProposals = restoredEngine.getProposals();
  const restoredResult = restoredEngine.getLastResult();
  assert.strictEqual(restoredProposals.length, 1);
  assert.strictEqual(restoredResult.baseMasterHash, hash1);
  assert.strictEqual(restoredProposals[0].id, serialized.proposals[0].id);
  console.log('[PASS 4] Proposal persistence & session restore verified!\n');

  // Test 5: Valid Proposal Review & State Persistence
  console.log('[TEST 5] Testing Valid Proposal Review (Accept / Reject)...');
  const propId = restoredProposals[0].id;

  // Accept with identical Master text (Valid)
  await restoredEngine.setProposalReviewState(propId, 'accepted', baseMasterText);
  assert.strictEqual(restoredEngine.getProposals()[0].reviewState, 'accepted');

  // Reserialize and verify accepted state persists
  const reserialized = restoredEngine.serializeProposalData();
  assert.strictEqual(reserialized.proposals[0].reviewState, 'accepted');

  // Reject and verify rejected state persists
  await restoredEngine.setProposalReviewState(propId, 'rejected', baseMasterText);
  assert.strictEqual(restoredEngine.getProposals()[0].reviewState, 'rejected');
  console.log('[PASS 5] Valid proposal review and state persistence verified!\n');

  // Test 6: Changed Master Makes Proposal Stale
  console.log('[TEST 6] Testing Changed Master Makes Proposal Stale...');
  const stalenessCheckValid = await validateProposalStaleness(hash1, baseMasterText);
  console.log('[RESULT 6A] Staleness against same Master:', stalenessCheckValid);
  assert.strictEqual(stalenessCheckValid.isStale, false, 'Expected proposal against same Master to be VALID');

  const stalenessCheckStale = await validateProposalStaleness(hash1, modifiedMasterText);
  console.log('[RESULT 6B] Staleness against modified Master:', stalenessCheckStale);
  assert.strictEqual(stalenessCheckStale.isStale, true, 'Expected proposal against modified Master to be STALE');
  assert.strictEqual(stalenessCheckStale.baseHash, hash1);
  assert.strictEqual(stalenessCheckStale.currentHash, hashModified);
  console.log('[PASS 6] Stale detection against modified Master verified!\n');

  // Test 7: Stale Proposal Blocks Acceptance
  console.log('[TEST 7] Testing Stale Proposal Blocks Acceptance...');
  let blockedError = null;
  try {
    // Attempt to Accept against modified Master text
    await restoredEngine.setProposalReviewState(propId, 'accepted', modifiedMasterText);
  } catch (err) {
    blockedError = err;
  }

  console.log('[RESULT 7] Blocked Error:', blockedError ? blockedError.message : 'NONE');
  assert.ok(blockedError !== null, 'Expected acceptance of stale proposal to be blocked with an error');
  assert.ok(blockedError.message.includes('Cannot accept stale proposal'));
  console.log('[PASS 7] Stale proposal acceptance blocking verified!\n');

  // Test 8: Physical Master File Read-Only Invariant
  console.log('[TEST 8] Testing Physical Master File Read-Only Invariant...');
  const initialContent = fs.readFileSync(sampleMasterPath, 'utf8');
  const initialStat = fs.statSync(sampleMasterPath);

  // Execute full reconciliation with a turn that adds a constraint
  const testEngine = new ReconciliationEngine(new MockAIProvider());
  const runRes = await testEngine.reconcile({
    masterText: initialContent,
    conversationTurns: [
      { role: 'user', content: 'We established a new constraint: Master file size must cap at 1MB.' }
    ],
    masterPath: sampleMasterPath
  });

  assert.strictEqual(runRes.proposals.length, 1);
  const pId = runRes.proposals[0].id;
  await testEngine.setProposalReviewState(pId, 'accepted', initialContent);
  const serializedState = testEngine.serializeProposalData();

  // Restore and reject
  const testEngine2 = new ReconciliationEngine(new MockAIProvider());
  testEngine2.deserializeProposalData(serializedState);
  await testEngine2.setProposalReviewState(pId, 'rejected', initialContent);

  // Verify physical file on disk
  const afterContent = fs.readFileSync(sampleMasterPath, 'utf8');
  const afterStat = fs.statSync(sampleMasterPath);

  assert.strictEqual(afterContent, initialContent, 'Physical file content MUST NOT change');
  assert.strictEqual(afterStat.mtimeMs, initialStat.mtimeMs, 'Physical file mtime MUST NOT change');
  console.log('[PASS 8] Physical Master file read-only invariant verified!\n');

  console.log('====================================================');
  console.log('[PASS] ALL MILESTONE 5 TESTS PASSED (8/8)!');
  console.log('====================================================\n');
}

runMilestone5Tests().catch(err => {
  console.error('\n[FAIL] Test suite failed:', err);
  process.exit(1);
});

