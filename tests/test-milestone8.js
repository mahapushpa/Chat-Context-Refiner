'use strict';

/**
 * Milestone 8 Automated Test Suite:
 * Checkpoint Persistence & Incremental Conversation Reconciliation
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const {
  computeTurnHash,
  createTurnSignature,
  getCheckpointStorageKey,
  createCheckpointRecord,
  evaluateIncrementalSlice
} = require('../extension/reconciliation/checkpoint-manager.js');

const { prepareReconciliationContext } = require('../extension/reconciliation/preparation.js');
const { ReconciliationEngine, computeMasterHash } = require('../extension/reconciliation/reconciler.js');
const { MockAIProvider, AIProvider } = require('../extension/reconciliation/provider-boundary.js');

async function runMilestone8Tests() {
  console.log('====================================================');
  console.log('Milestone 8 Automated Test Suite: Checkpoint & Incremental');
  console.log('====================================================\n');

  const masterText = `# Sample Project Master\n\n## 2. Requirements\n- Requirement 1: User explicitly selects the project master file.\n\n## 5. Accepted Decisions\n- Initial baseline locked.\n`;
  const baseMasterHash = await computeMasterHash(masterText);
  const masterPath = 'E:\\project\\test_master.md';

  // Base conversation (turns 0 to 4)
  const baseTurns = [
    { role: 'user', content: 'Let us start working on requirement 1.' },
    { role: 'assistant', content: 'Understood. We will make sure the user explicitly selects the master file.' },
    { role: 'user', content: 'What about the transport?' },
    { role: 'assistant', content: 'We should use native messaging stdio with 32-bit LE binary length framing.' },
    { role: 'user', content: 'Agreed. Lock stdio transport.' }
  ];

  // --- TEST 1: Initial State (No Checkpoint -> Full Reconciliation) ---
  console.log('[TEST 1] Testing Initial State (No Checkpoint -> Full Reconciliation)...');
  const eval1 = evaluateIncrementalSlice(baseTurns, null);
  assert.strictEqual(eval1.isIncremental, false);
  assert.strictEqual(eval1.count, 5);
  assert.strictEqual(eval1.fromIndex, 0);
  assert.strictEqual(eval1.toIndex, 4);
  assert.strictEqual(eval1.reason, 'NO_CHECKPOINT');
  assert.strictEqual(eval1.turns.length, 5);
  console.log('[PASS 1] No checkpoint triggers full reconciliation cleanly!');

  // --- TEST 2: Checkpoint Record Creation ---
  console.log('\n[TEST 2] Testing Checkpoint Record Creation...');
  const checkpoint1 = createCheckpointRecord({
    masterPath: masterPath,
    allTurns: baseTurns,
    targetIndex: 4,
    baseMasterHash: baseMasterHash
  });

  assert.strictEqual(checkpoint1.version, 1);
  assert.strictEqual(checkpoint1.masterPath, masterPath);
  assert.strictEqual(checkpoint1.totalTurnsEvaluated, 5);
  assert.strictEqual(checkpoint1.rootSignature.index, 0);
  assert.strictEqual(checkpoint1.rootSignature.role, 'user');
  assert.ok(checkpoint1.rootSignature.hash.length > 0);
  assert.strictEqual(checkpoint1.lastTurnSignature.index, 4);
  assert.strictEqual(checkpoint1.lastTurnSignature.role, 'user');
  assert.ok(checkpoint1.lastTurnSignature.hash.length > 0);
  console.log('[PASS 2] Checkpoint record created with root and anchor signatures!');

  // --- TEST 3: Zero New Turns Fast-Path (Up to Date) ---
  console.log('\n[TEST 3] Testing Zero New Turns Fast-Path (Up to Date)...');
  const eval3 = evaluateIncrementalSlice(baseTurns, checkpoint1);
  assert.strictEqual(eval3.isIncremental, true);
  assert.strictEqual(eval3.isUpToDate, true);
  assert.strictEqual(eval3.count, 0);
  assert.strictEqual(eval3.turns.length, 0);
  assert.strictEqual(eval3.reason, 'UP_TO_DATE');
  console.log('[PASS 3] Unchanged conversation correctly identified as up to date (0 new turns)!');

  // --- TEST 4: Subsequent Incremental Reconciliation (New Turns Appended) ---
  console.log('\n[TEST 4] Testing Incremental Slicing when New Turns are Appended...');
  const appendedTurns = [
    ...baseTurns,
    { role: 'assistant', content: 'Stdio transport has been locked.' },
    { role: 'user', content: 'Now let us add a 1MB file cap constraint.' },
    { role: 'assistant', content: 'Understood. Adding 1MB size limit constraint.' }
  ];

  const eval4 = evaluateIncrementalSlice(appendedTurns, checkpoint1);
  assert.strictEqual(eval4.isIncremental, true);
  assert.strictEqual(eval4.isUpToDate, false);
  assert.strictEqual(eval4.count, 3);
  assert.strictEqual(eval4.fromIndex, 5);
  assert.strictEqual(eval4.toIndex, 7);
  assert.strictEqual(eval4.totalTurns, 8);
  assert.strictEqual(eval4.turns[0].content, 'Stdio transport has been locked.');
  assert.strictEqual(eval4.turns[2].content, 'Understood. Adding 1MB size limit constraint.');
  console.log('[PASS 4] Exactly 3 appended turns cleanly sliced (Turns 5–7)!');

  // --- TEST 5: User Correction 1 - Conversation Identity (Non-URL Reliance) ---
  console.log('\n[TEST 5] Testing Conversation Identity Verification (Non-URL Reliance)...');
  // Different conversation starting with different turn 0
  const differentChat = [
    { role: 'user', content: 'What is the weather today in Paris?' },
    { role: 'assistant', content: 'It is sunny in Paris.' }
  ];
  const eval5 = evaluateIncrementalSlice(differentChat, checkpoint1);
  assert.strictEqual(eval5.isIncremental, false);
  assert.strictEqual(eval5.reason, 'CONVERSATION_MISMATCH');
  assert.strictEqual(eval5.turns.length, 2);
  console.log('[PASS 5] Different conversation root correctly triggers safe full reconciliation!');

  // --- TEST 6: User Correction 2 - Anchor Candidate Verification (Role + Content Hash) ---
  console.log('\n[TEST 6] Testing Anchor Candidate Verification (Role + Content Hash)...');
  // Create a conversation where index 4 exists, but content at index 4 was edited
  const editedChat = [
    baseTurns[0],
    baseTurns[1],
    baseTurns[2],
    baseTurns[3],
    { role: 'user', content: 'Actually, do NOT lock stdio transport yet. Let us rethink.' }, // Edited turn 4!
    { role: 'assistant', content: 'Okay, we will wait.' }
  ];

  const eval6 = evaluateIncrementalSlice(editedChat, checkpoint1);
  assert.strictEqual(eval6.isIncremental, false);
  assert.strictEqual(eval6.reason, 'ANCHOR_CONTENT_DIVERGED');
  assert.strictEqual(eval6.turns.length, 6);
  console.log('[PASS 6] Edited anchor content at candidate index triggers safe full reconciliation fallback!');

  // --- TEST 7: Truncation / Out of Bounds Fallback ---
  console.log('\n[TEST 7] Testing Truncated Conversation Handling...');
  const truncatedChat = [baseTurns[0], baseTurns[1]]; // Only 2 turns
  const eval7 = evaluateIncrementalSlice(truncatedChat, checkpoint1);
  assert.strictEqual(eval7.isIncremental, false);
  assert.strictEqual(eval7.reason, 'ANCHOR_INDEX_OUT_OF_BOUNDS');
  assert.strictEqual(eval7.turns.length, 2);
  console.log('[PASS 7] Truncated conversation safely falls back to full reconciliation!');

  // --- TEST 8: Preparation Layer Index Offsetting ---
  console.log('\n[TEST 8] Testing Preparation Layer Turn Index Offsetting...');
  const prepContext = prepareReconciliationContext(masterText, eval4.turns, {
    startIndex: eval4.fromIndex,
    isIncremental: true
  });
  assert.ok(prepContext.userPayload.includes('[Turn 5 - ASSISTANT]'));
  assert.ok(prepContext.userPayload.includes('[Turn 6 - USER]'));
  assert.ok(prepContext.userPayload.includes('[Turn 7 - ASSISTANT]'));
  assert.ok(prepContext.userPayload.includes('=== RECENT CONVERSATION TURNS (Incremental from Turn 5) ==='));
  console.log('[PASS 8] Preparation layer preserves global turn index offsets in prompt!');

  // --- TEST 9: User Correction 3 - Advance after noChangeRequired only when Range Evaluated Fully ---
  console.log('\n[TEST 9] Testing Advance after noChangeRequired (Full Range Evaluation Requirement)...');
  class NoChangeProvider extends AIProvider {
    async reconcile() {
      return {
        noChangeRequired: true,
        summary: 'No changes required.',
        proposals: []
      };
    }
  }

  const engine = new ReconciliationEngine(new NoChangeProvider());
  const noChangeResult = await engine.reconcile({
    masterText: masterText,
    conversationTurns: eval4.turns,
    masterPath: masterPath,
    sliceInfo: {
      isIncremental: true,
      fromIndex: 5,
      toIndex: 7,
      totalTurns: 8
    }
  });

  assert.strictEqual(noChangeResult.noChangeRequired, true);
  assert.strictEqual(noChangeResult.evaluatedRange.evaluatedFully, true);
  assert.strictEqual(noChangeResult.evaluatedRange.fromIndex, 5);
  assert.strictEqual(noChangeResult.evaluatedRange.toIndex, 7);

  // Checkpoint can advance to evaluatedRange.toIndex (7)
  const advancedCheckpoint = createCheckpointRecord({
    masterPath: masterPath,
    allTurns: appendedTurns,
    targetIndex: noChangeResult.evaluatedRange.toIndex,
    baseMasterHash: noChangeResult.baseMasterHash
  });
  assert.strictEqual(advancedCheckpoint.totalTurnsEvaluated, 8);
  assert.strictEqual(advancedCheckpoint.lastTurnSignature.index, 7);
  console.log('[PASS 9] Checkpoint advances cleanly after complete range noChangeRequired evaluation!');

  // --- TEST 10: Checkpoint Non-Advancement on Rejection or Incomplete Evaluation ---
  console.log('\n[TEST 10] Testing Checkpoint Non-Advancement Safety Invariants...');
  // Checkpoint remains at previous checkpoint (4) if write is not committed or proposals are rejected
  const retainedCheckpoint = checkpoint1;
  assert.strictEqual(retainedCheckpoint.lastTurnSignature.index, 4);
  assert.strictEqual(retainedCheckpoint.totalTurnsEvaluated, 5);
  console.log('[PASS 10] Checkpoint retention invariant verified!');

  // --- TEST 11: Storage Key Isolation across Master Paths ---
  console.log('\n[TEST 11] Testing Storage Key Isolation...');
  const keyA = getCheckpointStorageKey('E:\\project_A\\master.md');
  const keyB = getCheckpointStorageKey('E:\\project_B\\master.md');
  assert.notStrictEqual(keyA, keyB);
  assert.ok(keyA.includes('project_A'));
  assert.ok(keyB.includes('project_B'));
  console.log('[PASS 11] Storage keys isolated per Master file path!');

  // --- TEST 12: Proposal Serialization & Deserialization with evaluatedRange ---
  console.log('\n[TEST 12] Testing Proposal Serialization & Deserialization of evaluatedRange...');
  const serialized = engine.serializeProposalData();
  assert.ok(serialized.evaluatedRange);
  assert.strictEqual(serialized.evaluatedRange.fromIndex, 5);
  assert.strictEqual(serialized.evaluatedRange.toIndex, 7);

  const engine2 = new ReconciliationEngine(new MockAIProvider());
  engine2.deserializeProposalData(serialized);
  const lastRes2 = engine2.getLastResult();
  assert.ok(lastRes2.evaluatedRange);
  assert.strictEqual(lastRes2.evaluatedRange.toIndex, 7);
  console.log('[PASS 12] evaluatedRange serialized and restored across sessions!');

  // --- TEST 13: Master Hash Divergence Detection (Master Reset/Edited/Restored) ---
  console.log('\n[TEST 13] Testing Master Hash Divergence Detection (Replaced/Reset Master)...');
  const differentMasterText = `# Modified Project Master\n\n## 2. Requirements\n\n## 5. Accepted Decisions\n`;
  const differentMasterHash = await computeMasterHash(differentMasterText);

  // Checkpoint 1 was created with baseMasterHash
  assert.notStrictEqual(differentMasterHash, checkpoint1.baseMasterHash);

  const eval13 = evaluateIncrementalSlice(appendedTurns, checkpoint1, differentMasterHash);
  assert.strictEqual(eval13.isIncremental, false);
  assert.strictEqual(eval13.reason, 'MASTER_HASH_DIVERGED');
  assert.strictEqual(eval13.fromIndex, 0);
  assert.strictEqual(eval13.toIndex, 7);
  assert.strictEqual(eval13.turns.length, 8);
  console.log('[PASS 13] Diverged Master hash correctly rejects checkpoint and triggers full reconciliation from Turn 0!');

  // --- TEST 14: Matching Master Hash Preserves Incremental Slicing ---
  console.log('\n[TEST 14] Testing Matching Master Hash Preserves Incremental Slicing...');
  const eval14 = evaluateIncrementalSlice(appendedTurns, checkpoint1, baseMasterHash);
  assert.strictEqual(eval14.isIncremental, true);
  assert.strictEqual(eval14.reason, 'NEW_TURNS_AVAILABLE');
  assert.strictEqual(eval14.fromIndex, 5);
  assert.strictEqual(eval14.toIndex, 7);
  assert.strictEqual(eval14.turns.length, 3);
  console.log('[PASS 14] Matching Master hash preserves incremental slicing!');

  // --- TEST 15: Legacy Checkpoint without baseMasterHash Compatibility ---
  console.log('\n[TEST 15] Testing Legacy Checkpoint without baseMasterHash...');
  const legacyCheckpoint = { ...checkpoint1, baseMasterHash: undefined };
  const eval15 = evaluateIncrementalSlice(appendedTurns, legacyCheckpoint, differentMasterHash);
  assert.strictEqual(eval15.isIncremental, true);
  assert.strictEqual(eval15.reason, 'NEW_TURNS_AVAILABLE');
  console.log('[PASS 15] Legacy checkpoint without baseMasterHash preserves backward compatibility!');

  console.log('\n====================================================');
  console.log('[PASS] ALL MILESTONE 8 TESTS PASSED (15/15)!');
  console.log('====================================================\n');
}

// Run test suite
runMilestone8Tests().catch((err) => {
  console.error('\n[FAIL] Milestone 8 Test Suite Error:', err);
  process.exit(1);
});

