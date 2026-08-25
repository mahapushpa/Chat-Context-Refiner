'use strict';

/**
 * Milestone 9 Automated Test Suite:
 * Heading-Path Targeting, Boundary Slicing, & Section Assembly Edge Cases
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const {
  applyProposalsToMaster,
  normalizeHeadingName,
  STANDARD_TECHNICAL_TEMPLATE
} = require('../extension/reconciliation/assembler.js');

const { computeMasterHash, validateProposalStaleness } = require('../extension/reconciliation/reconciler.js');

async function runMilestone9Tests() {
  console.log('====================================================');
  console.log('Milestone 9 Automated Test Suite: Heading-Path Targeting');
  console.log('====================================================\n');

  // --- TEST 1: Canonical 8-Section Standard Targeting ---
  console.log('[TEST 1] Testing Standard Canonical 8-Section Targeting...');
  const baseMaster = STANDARD_TECHNICAL_TEMPLATE;
  const canonicalProposals = [
    {
      targetSection: '## 1. Executive Summary',
      operation: 'MODIFY',
      currentContent: 'Brief project summary, core objective, and current status.',
      proposedContent: 'Updated executive summary for Milestone 9.',
      reviewState: 'accepted'
    },
    {
      targetSection: '## 2. Requirements',
      operation: 'ADD',
      proposedContent: '- Requirement 2: Heading-path targeting locked.',
      reviewState: 'accepted'
    },
    {
      targetSection: '## 4. Current Technical Specifications',
      operation: 'ADD',
      proposedContent: '- Specification 2: Pure Markdown preservation.',
      reviewState: 'accepted'
    }
  ];

  const res1 = applyProposalsToMaster(baseMaster, canonicalProposals);
  assert.strictEqual(res1.success, true);
  assert.strictEqual(res1.proposalCount, 3);
  assert.ok(res1.assembledText.includes('Updated executive summary for Milestone 9.'));
  assert.ok(res1.assembledText.includes('Requirement 2: Heading-path targeting locked.'));
  assert.ok(res1.assembledText.includes('Specification 2: Pure Markdown preservation.'));
  console.log('[PASS 1] Canonical 8-section targeting verified successfully!');

  // --- TEST 2: Heading Normalization & Numeric Prefix Invariance ---
  console.log('\n[TEST 2] Testing Heading Normalization & Punctuation Invariance...');
  assert.strictEqual(normalizeHeadingName('## 2. Requirements'), 'requirements');
  assert.strictEqual(normalizeHeadingName('## 2) Requirements:'), 'requirements:');
  assert.strictEqual(normalizeHeadingName('### 4. Technical Specifications'), 'technical specifications');
  assert.strictEqual(normalizeHeadingName('Requirements'), 'requirements');
  assert.strictEqual(normalizeHeadingName('# 5. Accepted Decisions'), 'accepted decisions');
  console.log('[PASS 2] Heading normalization strips markers and prefixes reliably!');

  // --- TEST 3: Nested Heading Boundary Slicing ---
  console.log('\n[TEST 3] Testing Nested Heading Boundary Slicing (Child Sub-sections)...');
  const nestedDoc = `# Project Master

## 2. Requirements
Parent requirement description.

### 2.1 Sub-requirement A
- Child detail A.

### 2.2 Sub-requirement B
- Child detail B.

## 3. Constraints
- Must run locally.
`;

  const nestedProposal = [
    {
      targetSection: '## 2. Requirements',
      operation: 'ADD',
      proposedContent: '- Added to parent requirement section.',
      reviewState: 'accepted'
    }
  ];

  const res3 = applyProposalsToMaster(nestedDoc, nestedProposal);
  assert.strictEqual(res3.success, true);
  // Must be added before Section 3, while preserving child sub-sections
  const reqIdx = res3.assembledText.indexOf('## 2. Requirements');
  const subAIdx = res3.assembledText.indexOf('### 2.1 Sub-requirement A');
  const addedIdx = res3.assembledText.indexOf('Added to parent requirement section');
  const constrIdx = res3.assembledText.indexOf('## 3. Constraints');

  assert.ok(reqIdx < addedIdx);
  assert.ok(addedIdx < constrIdx);
  assert.ok(res3.assembledText.includes('Child detail A.'));
  assert.ok(res3.assembledText.includes('Child detail B.'));
  console.log('[PASS 3] Nested headings correctly bounded within parent section!');

  // --- TEST 4: Heading Level Invariance (# vs ## vs ###) ---
  console.log('\n[TEST 4] Testing Heading Level Invariance...');
  const level1Doc = `# Project Master\n\n# Requirements\n- Level 1 requirement.\n\n# Constraints\n- Level 1 constraint.\n`;
  const level1Proposal = [
    {
      targetSection: '## Requirements',
      operation: 'ADD',
      proposedContent: '- Level-invariant addition.',
      reviewState: 'accepted'
    }
  ];

  const res4 = applyProposalsToMaster(level1Doc, level1Proposal);
  assert.strictEqual(res4.success, true);
  assert.ok(res4.assembledText.includes('Level-invariant addition.'));
  assert.ok(res4.assembledText.includes('# Constraints'));
  console.log('[PASS 4] Heading levels matched independently of depth!');

  // --- TEST 5: Fuzzy / Substring Fallback Matching ---
  console.log('\n[TEST 5] Testing Substring Fallback Matching...');
  const fuzzyDoc = `# Project Master\n\n## 2. Project Core Requirements\n- Existing core req.\n\n## 3. Technical Constraints\n- Existing constraint.\n`;
  const fuzzyProposal = [
    {
      targetSection: 'Requirements',
      operation: 'ADD',
      proposedContent: '- New fuzzy matched requirement.',
      reviewState: 'accepted'
    }
  ];

  const res5 = applyProposalsToMaster(fuzzyDoc, fuzzyProposal);
  assert.strictEqual(res5.success, true);
  assert.ok(res5.assembledText.includes('New fuzzy matched requirement.'));
  console.log('[PASS 5] Substring fallback matching verified!');

  // --- TEST 6: Missing Section Append (Zero Data Loss) ---
  console.log('\n[TEST 6] Testing Missing Section Append (Zero Data Loss)...');
  const missingSectionProposal = [
    {
      targetSection: '## 9. Appendix and Notes',
      operation: 'ADD',
      proposedContent: '- Appendix item 1: Supplementary documentation.',
      reviewState: 'accepted'
    }
  ];

  const res6 = applyProposalsToMaster(baseMaster, missingSectionProposal);
  assert.strictEqual(res6.success, true);
  assert.ok(res6.assembledText.includes('## 9. Appendix and Notes'));
  assert.ok(res6.assembledText.includes('Appendix item 1: Supplementary documentation.'));
  console.log('[PASS 6] Missing section safely appended at EOF without data loss!');

  // --- TEST 7: Duplicate Headings Deterministic Order (Known Limitation) ---
  console.log('\n[TEST 7] Testing Duplicate Headings Handling (Deterministic First Occurrence)...');
  const duplicateDoc = `# Project Master\n\n## Features\n- First features block.\n\n## Other Section\n- Content.\n\n## Features\n- Second features block.\n`;
  const dupProposal = [
    {
      targetSection: '## Features',
      operation: 'ADD',
      proposedContent: '- Added to first features block.',
      reviewState: 'accepted'
    }
  ];

  const res7 = applyProposalsToMaster(duplicateDoc, dupProposal);
  assert.strictEqual(res7.success, true);
  const firstFeatIdx = res7.assembledText.indexOf('## Features\n- First features block.');
  const addedToFeatIdx = res7.assembledText.indexOf('- Added to first features block.');
  const otherIdx = res7.assembledText.indexOf('## Other Section');
  const secondFeatIdx = res7.assembledText.indexOf('## Features\n- Second features block.');

  assert.ok(firstFeatIdx < addedToFeatIdx);
  assert.ok(addedToFeatIdx < otherIdx);
  assert.ok(otherIdx < secondFeatIdx);
  console.log('[PASS 7] Duplicate headings target first occurrence deterministically!');

  // --- TEST 8: Section Reordering Invariance ---
  console.log('\n[TEST 8] Testing Section Reordering Invariance...');
  const reorderedDoc = `# Project Master\n\n## 5. Accepted Decisions\n- Decision 1.\n\n## 2. Requirements\n- Requirement 1.\n`;
  const reorderProposal = [
    {
      targetSection: '## 2. Requirements',
      operation: 'ADD',
      proposedContent: '- Reordered addition to requirements.',
      reviewState: 'accepted'
    }
  ];

  const res8 = applyProposalsToMaster(reorderedDoc, reorderProposal);
  assert.strictEqual(res8.success, true);
  assert.ok(res8.assembledText.includes('Reordered addition to requirements.'));
  console.log('[PASS 8] Reordered Markdown sections resolved correctly!');

  // --- TEST 9: Manual Master Edits & Stale Protection Integration ---
  console.log('\n[TEST 9] Testing Manual Master Edits & baseMasterHash Stale Protection...');
  const originalMaster = `# Project Master\n\n## 2. Requirements\n- Req 1.\n`;
  const baseHash = await computeMasterHash(originalMaster);

  // User edits file externally
  const externallyEditedMaster = `# Project Master\n\n## 2. Requirements\n- Req 1 modified externally.\n`;
  const staleCheck = await validateProposalStaleness(baseHash, externallyEditedMaster);

  assert.strictEqual(staleCheck.isStale, true);
  assert.notStrictEqual(staleCheck.baseHash, staleCheck.currentHash);
  console.log('[PASS 9] External edits detected and protected by baseMasterHash validation!');

  // --- TEST 10: Malformed Heading Resilience ---
  console.log('\n[TEST 10] Testing Malformed Heading Resilience...');
  const malformedDoc = `# Project Master\n##NoSpaceHeading\n- Body content.\n\n## 2. Requirements\n- Req 1.\n`;
  const malformedProposal = [
    {
      targetSection: '## 2. Requirements',
      operation: 'ADD',
      proposedContent: '- Handled properly.',
      reviewState: 'accepted'
    }
  ];

  const res10 = applyProposalsToMaster(malformedDoc, malformedProposal);
  assert.strictEqual(res10.success, true);
  assert.ok(res10.assembledText.includes('##NoSpaceHeading'));
  assert.ok(res10.assembledText.includes('Handled properly.'));
  console.log('[PASS 10] Malformed headings processed safely without parser crash!');

  // --- TEST 11: 1MB Safety Limit Enforcement ---
  console.log('\n[TEST 11] Testing 1MB Assembly Safety Limit...');
  const hugeContent = 'A'.repeat(1024 * 1024 + 100);
  const oversizedProposal = [
    {
      targetSection: '## 2. Requirements',
      operation: 'ADD',
      proposedContent: hugeContent,
      reviewState: 'accepted'
    }
  ];

  assert.throws(() => {
    applyProposalsToMaster(baseMaster, oversizedProposal);
  }, /Assembler safety error: Assembled master content exceeds 1MB limit/);
  console.log('[PASS 11] 1MB size limit strictly enforced on assembled output!');

  console.log('\n====================================================');
  console.log('[PASS] ALL MILESTONE 9 TESTS PASSED (11/11)!');
  console.log('====================================================\n');
}

// Run test suite
runMilestone9Tests().catch((err) => {
  console.error('\n[FAIL] Milestone 9 Test Suite Error:', err);
  process.exit(1);
});

