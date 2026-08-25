'use strict';

/**
 * Milestone 4 Automated Test Suite:
 * Hybrid Reconciliation Engine & Semantic AI Provider Boundary
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const { prepareReconciliationContext } = require('../extension/reconciliation/preparation.js');
const { AIProvider, MockAIProvider, GenericAPIProvider } = require('../extension/reconciliation/provider-boundary.js');
const { ReconciliationEngine } = require('../extension/reconciliation/reconciler.js');

const sampleMasterPath = path.resolve(__dirname, 'fixtures/sample_master.md');

function runReconciliationTests() {
  console.log('====================================================');
  console.log('Milestone 4 Automated Test Suite: Hybrid Reconciliation');
  console.log('====================================================\n');

  const baseMasterContent = `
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
- Temporary debug logging enabled on all ports.

## 5. Accepted Decisions
- 2026-08-24: Host exposes application-specific action master.read.
`.trim();

  // Test 1: No Change Scenario
  console.log('[TEST 1] Testing No-Change Scenario (casual chat / repeated explanations)...');
  const turnsNoChange = [
    { role: 'user', content: 'Can you explain how Firefox WebExtensions work?' },
    { role: 'assistant', content: 'Firefox WebExtensions use Manifest V3 and background scripts.' },
    { role: 'user', content: 'Thanks, that is helpful.' }
  ];

  const engine1 = new ReconciliationEngine(new MockAIProvider());
  engine1.reconcile({ masterText: baseMasterContent, conversationTurns: turnsNoChange })
    .then(res => {
      console.log('[RESULT 1]', JSON.stringify({ noChangeRequired: res.noChangeRequired, count: res.proposals.length }));
      assert.strictEqual(res.success, true);
      assert.strictEqual(res.noChangeRequired, true, 'Expected noChangeRequired to be true');
      assert.strictEqual(res.proposals.length, 0, 'Expected 0 proposals for casual conversation');
      console.log('[PASS 1] No-change scenario verified successfully!\n');

      // Test 2: New Information (ADD)
      console.log('[TEST 2] Testing New Information (ADD new constraint)...');
      const turnsAdd = [
        { role: 'user', content: 'We established a new constraint: Master file size must cap at 1MB (strict file size limit).' }
      ];

      return engine1.reconcile({ masterText: baseMasterContent, conversationTurns: turnsAdd });
    })
    .then(res => {
      console.log('[RESULT 2]', JSON.stringify(res.proposals));
      assert.strictEqual(res.success, true);
      assert.strictEqual(res.noChangeRequired, false);
      assert.strictEqual(res.proposals.length, 1);
      const prop = res.proposals[0];
      assert.strictEqual(prop.operation, 'ADD');
      assert.strictEqual(prop.targetSection, '## 3. Constraints');
      assert.ok(prop.proposedContent.includes('1MB'));
      assert.ok(prop.reason.length > 0);
      assert.ok(prop.evidence.includes('1MB'));
      assert.strictEqual(prop.reviewState, 'pending');
      console.log('[PASS 2] New information (ADD) verified successfully!\n');

      // Test 3: Modified Information (MODIFY / Compress-and-Replace)
      console.log('[TEST 3] Testing Modified Information (MODIFY requirement)...');
      const turnsModify = [
        { role: 'user', content: 'We decided to replace the old sync mechanism. Let\'s lock native host read as the requirement.' }
      ];

      return engine1.reconcile({ masterText: baseMasterContent, conversationTurns: turnsModify });
    })
    .then(res => {
      console.log('[RESULT 3]', JSON.stringify(res.proposals));
      assert.strictEqual(res.success, true);
      assert.strictEqual(res.proposals.length, 1);
      const prop = res.proposals[0];
      assert.strictEqual(prop.operation, 'MODIFY');
      assert.strictEqual(prop.targetSection, '## 2. Requirements');
      assert.ok(prop.currentContent.includes('Old API sync mechanism'));
      assert.ok(prop.proposedContent.includes('Native host securely validates and reads'));
      assert.ok(prop.reason.includes('replaced'));
      console.log('[PASS 3] Modified information (MODIFY) verified successfully!\n');

      // Test 4: Explicit Decision vs Tentative Discussion
      console.log('[TEST 4] Testing Explicit Decision vs Tentative Discussion...');
      const turnsTentative = [
        { role: 'user', content: 'What if we consider SQLite? Maybe we could use a database instead?' },
        { role: 'assistant', content: 'SQLite is an option, but Markdown is simpler.' },
        { role: 'user', content: 'I am just wondering, let us think about it.' }
      ];

      return engine1.reconcile({ masterText: baseMasterContent, conversationTurns: turnsTentative });
    })
    .then(res => {
      console.log('[RESULT 4]', JSON.stringify({ noChangeRequired: res.noChangeRequired, count: res.proposals.length }));
      assert.strictEqual(res.noChangeRequired, true);
      assert.strictEqual(res.proposals.length, 0, 'Tentative exploration must not create proposals');
      console.log('[PASS 4] Tentative discussion correctly ignored!\n');

      // Test 5: Rejected Assistant Suggestion
      console.log('[TEST 5] Testing Rejected Assistant Suggestion...');
      const turnsRejection = [
        { role: 'assistant', content: 'I propose we add cloud backup synchronization for all master files.' },
        { role: 'user', content: 'No, let us not do that. Reject cloud sync, we strictly want local storage.' }
      ];

      return engine1.reconcile({ masterText: baseMasterContent, conversationTurns: turnsRejection });
    })
    .then(res => {
      console.log('[RESULT 5]', JSON.stringify({ noChangeRequired: res.noChangeRequired, count: res.proposals.length }));
      assert.strictEqual(res.noChangeRequired, true);
      assert.strictEqual(res.proposals.length, 0, 'Rejected assistant suggestion must not be proposed');
      console.log('[PASS 5] Rejected assistant suggestion correctly filtered!\n');

      // Test 6: Superseded / Obsolete Information (REMOVE)
      console.log('[TEST 6] Testing Superseded / Obsolete Information (REMOVE)...');
      const turnsRemove = [
        { role: 'user', content: 'Remove temporary debug logging from active master, it is obsolete now.' }
      ];

      return engine1.reconcile({ masterText: baseMasterContent, conversationTurns: turnsRemove });
    })
    .then(res => {
      console.log('[RESULT 6]', JSON.stringify(res.proposals));
      assert.strictEqual(res.proposals.length, 1);
      const prop = res.proposals[0];
      assert.strictEqual(prop.operation, 'REMOVE');
      assert.strictEqual(prop.targetSection, '## 4. Current Technical Specifications');
      assert.ok(prop.currentContent.includes('Temporary debug logging'));
      assert.strictEqual(prop.proposedContent, '');
      console.log('[PASS 6] Superseded information removal (REMOVE) verified successfully!\n');

      // Test 7: Multiple Independent Changes
      console.log('[TEST 7] Testing Multiple Independent Changes...');
      const turnsMulti = [
        { role: 'user', content: 'We decided to replace the old sync mechanism. Let\'s lock native host read as the requirement.' },
        { role: 'user', content: 'Also, we established a new constraint: Master file size must cap at 1MB.' }
      ];

      return engine1.reconcile({ masterText: baseMasterContent, conversationTurns: turnsMulti });
    })
    .then(res => {
      console.log('[RESULT 7]', JSON.stringify(res.proposals.map(p => ({ sec: p.targetSection, op: p.operation }))));
      assert.strictEqual(res.proposals.length, 2, 'Expected 2 independent proposals');
      assert.strictEqual(res.proposals[0].targetSection, '## 2. Requirements');
      assert.strictEqual(res.proposals[1].targetSection, '## 3. Constraints');
      console.log('[PASS 7] Multiple independent changes verified successfully!\n');

      // Test 8: Master Read-Only Invariant
      console.log('[TEST 8] Testing Master Read-Only Invariant on physical file...');
      const initialFileContent = fs.readFileSync(sampleMasterPath, 'utf8');
      const initialStat = fs.statSync(sampleMasterPath);

      return engine1.reconcile({ masterText: initialFileContent, conversationTurns: [
        { role: 'user', content: 'We established a new constraint: Master file size must cap at 1MB.' }
      ] }).then(res => {
        assert.strictEqual(res.proposals.length, 1);
        const propId = res.proposals[0].id;

        // User accepts proposal in memory
        engine1.setProposalReviewState(propId, 'accepted');
        assert.strictEqual(engine1.getProposals()[0].reviewState, 'accepted');

        // User rejects proposal in memory
        engine1.setProposalReviewState(propId, 'rejected');
        assert.strictEqual(engine1.getProposals()[0].reviewState, 'rejected');

        // Check physical Master file on disk
        const currentFileContent = fs.readFileSync(sampleMasterPath, 'utf8');
        const currentStat = fs.statSync(sampleMasterPath);

        assert.strictEqual(currentFileContent, initialFileContent, 'Physical Master file content MUST NOT be changed');
        assert.strictEqual(currentStat.mtimeMs, initialStat.mtimeMs, 'Physical Master file mtime MUST NOT be modified');
        console.log('[PASS 8] Master Read-Only Invariant verified successfully!\n');
      });
    })
    .then(() => {
      // Test 9: Provider Boundary & Error Handling
      console.log('[TEST 9] Testing Provider Boundary Error Handling...');
      class ErrorProvider extends AIProvider {
        async reconcile() {
          throw new Error('Simulated upstream network failure');
        }
      }

      const errorEngine = new ReconciliationEngine(new ErrorProvider('ErrorProvider'));
      return errorEngine.reconcile({ masterText: 'Sample', conversationTurns: [{ role: 'user', content: 'hi' }] })
        .then(() => {
          assert.fail('Expected engine to reject on provider error');
        })
        .catch(err => {
          assert.ok(err.message.includes('Simulated upstream network failure'));
          console.log('[PASS 9] Provider boundary error handling verified successfully!\n');
        });
    })
    .then(() => {
      console.log('====================================================');
      console.log('[PASS] ALL MILESTONE 4 RECONCILIATION TESTS PASSED (9/9)!');
      console.log('====================================================\n');
    })
    .catch(err => {
      console.error('\n[FAIL] Test suite failed:', err);
      process.exit(1);
    });
}

runReconciliationTests();

