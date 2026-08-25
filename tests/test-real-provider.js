'use strict';

/**
 * Milestone 4 Real-Provider Semantic Test Runner
 * Tests the 5 core real conversation scenarios through the Reconciliation Engine:
 * 1. No change (repeats Master information) -> "No Master Update Required"
 * 2. Explicit new decision ("Let's make X the selected specification.") -> ADD/MODIFY proposal
 * 3. Tentative discussion ("Maybe we should use X.") -> No accepted proposal
 * 4. Rejected suggestion (Assistant proposes X, user rejects X) -> X excluded from proposals
 * 5. Modification (Master says A, conversation establishes B) -> MODIFY (A -> B)
 */

const assert = require('assert');
const { ReconciliationEngine } = require('../extension/reconciliation/reconciler.js');
const { MockAIProvider, GenericAPIProvider, GeminiAPIProvider } = require('../extension/reconciliation/provider-boundary.js');

// Parse CLI flags or Environment variables
const args = process.argv.slice(2);
let provider = null;
let providerName = 'MockAIProvider';

const openaiKey = process.env.OPENAI_API_KEY || args.find(a => a.startsWith('--openai-key='))?.split('=')[1];
const geminiKey = process.env.GEMINI_API_KEY || args.find(a => a.startsWith('--gemini-key='))?.split('=')[1];
const customEndpoint = process.env.LOCAL_AI_URL || process.env.OPENAI_BASE_URL || args.find(a => a.startsWith('--endpoint='))?.split('=')[1];

if (geminiKey) {
  providerName = 'GeminiAPIProvider (Live API)';
  provider = new GeminiAPIProvider({ apiKey: geminiKey });
} else if (openaiKey || customEndpoint) {
  providerName = customEndpoint ? `GenericAPIProvider (Local: ${customEndpoint})` : 'GenericAPIProvider (OpenAI Live API)';
  provider = new GenericAPIProvider({
    apiKey: openaiKey || 'local-key',
    endpoint: customEndpoint || 'https://api.openai.com/v1/chat/completions',
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini'
  });
} else {
  providerName = 'MockAIProvider (Deterministic Semantic Rules)';
  provider = new MockAIProvider();
}

console.log('================================================================');
console.log(`Milestone 4 Semantic Reconciliation Test`);
console.log(`Active Provider: ${providerName}`);
console.log('================================================================\n');

const baseMaster = `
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

async function runScenario1(engine) {
  console.log('----------------------------------------------------------------');
  console.log('SCENARIO 1: No Change (Conversation repeats Master information)');
  console.log('----------------------------------------------------------------');
  const turns = [
    { role: 'user', content: 'Can you remind me what the host identifier is for our native host?' },
    { role: 'assistant', content: 'According to Section 4 of the Master, the host identifier is "local_ai_context_manager".' },
    { role: 'user', content: 'Right, thanks. That matches what we have.' }
  ];

  const result = await engine.reconcile({ masterText: baseMaster, conversationTurns: turns });
  console.log('Reconciliation Result:', JSON.stringify(result, null, 2));

  assert.strictEqual(result.success, true);
  assert.strictEqual(result.noChangeRequired, true, 'Expected noChangeRequired to be true');
  assert.strictEqual(result.proposals.length, 0, 'Expected 0 proposals');
  console.log('✓ PASS: "No Master Update Required" correctly determined.\n');
}

async function runScenario2(engine) {
  console.log('----------------------------------------------------------------');
  console.log('SCENARIO 2: Explicit New Decision ("Let\'s make X the selected specification")');
  console.log('----------------------------------------------------------------');
  const turns = [
    { role: 'user', content: 'Let\'s make Stdio framing with 32-bit LE length prefix the selected specification.' }
  ];

  const result = await engine.reconcile({ masterText: baseMaster, conversationTurns: turns });
  console.log('Reconciliation Result:', JSON.stringify(result, null, 2));

  assert.strictEqual(result.success, true);
  assert.strictEqual(result.noChangeRequired, false);
  assert.ok(result.proposals.length >= 1, 'Expected at least 1 proposal');

  const prop = result.proposals[0];
  assert.ok(['ADD', 'MODIFY'].includes(prop.operation), `Expected ADD or MODIFY, got ${prop.operation}`);
  assert.ok(prop.proposedContent.includes('Stdio framing with 32-bit LE length prefix'));
  assert.ok(prop.reason && prop.reason.length > 0);
  assert.ok(prop.evidence && prop.evidence.length > 0);
  console.log(`✓ PASS: Generated ${prop.operation} proposal for new decision.\n`);
}

async function runScenario3(engine) {
  console.log('----------------------------------------------------------------');
  console.log('SCENARIO 3: Tentative Discussion ("Maybe we should use X")');
  console.log('----------------------------------------------------------------');
  const turns = [
    { role: 'user', content: 'Maybe we should use SQLite instead of Markdown files? What do you think?' },
    { role: 'assistant', content: 'SQLite could store structured records, but Markdown is human-readable and simpler.' },
    { role: 'user', content: 'I am just wondering, let us keep thinking about it.' }
  ];

  const result = await engine.reconcile({ masterText: baseMaster, conversationTurns: turns });
  console.log('Reconciliation Result:', JSON.stringify(result, null, 2));

  assert.strictEqual(result.success, true);
  assert.strictEqual(result.noChangeRequired, true, 'Tentative brainstorming must not produce proposals');
  assert.strictEqual(result.proposals.length, 0);
  console.log('✓ PASS: Tentative discussion correctly ignored (no accepted proposal).\n');
}

async function runScenario4(engine) {
  console.log('----------------------------------------------------------------');
  console.log('SCENARIO 4: Rejected Suggestion (Assistant proposes X, User rejects X)');
  console.log('----------------------------------------------------------------');
  const turns = [
    { role: 'assistant', content: 'I propose we add cloud backup synchronization for all master files.' },
    { role: 'user', content: 'No, let us not do that. Reject cloud sync, we strictly want local storage.' }
  ];

  const result = await engine.reconcile({ masterText: baseMaster, conversationTurns: turns });
  console.log('Reconciliation Result:', JSON.stringify(result, null, 2));

  assert.strictEqual(result.success, true);
  assert.strictEqual(result.noChangeRequired, true);
  assert.strictEqual(result.proposals.length, 0, 'Rejected assistant suggestions must not appear as proposals');
  console.log('✓ PASS: Rejected suggestion successfully filtered out.\n');
}

async function runScenario5(engine) {
  console.log('----------------------------------------------------------------');
  console.log('SCENARIO 5: Modification (Master says A, Conversation establishes B)');
  console.log('----------------------------------------------------------------');
  const turns = [
    { role: 'user', content: 'We decided to replace the old sync mechanism. Let\'s make native host read our requirement 2.' }
  ];

  const result = await engine.reconcile({ masterText: baseMaster, conversationTurns: turns });
  console.log('Reconciliation Result:', JSON.stringify(result, null, 2));

  assert.strictEqual(result.success, true);
  assert.strictEqual(result.noChangeRequired, false);
  assert.strictEqual(result.proposals.length, 1);

  const prop = result.proposals[0];
  assert.strictEqual(prop.operation, 'MODIFY');
  assert.strictEqual(prop.targetSection, '## 2. Requirements');
  assert.ok(prop.currentContent.includes('Old API sync mechanism'), 'Expected old state A in currentContent');
  assert.ok(prop.proposedContent.includes('Native host'), 'Expected new state B in proposedContent');
  assert.ok(prop.reason && prop.reason.length > 0);
  console.log(`✓ PASS: Modification (A -> B) verified:\n  CURRENT:  ${prop.currentContent}\n  PROPOSED: ${prop.proposedContent}\n`);
}

async function main() {
  const engine = new ReconciliationEngine(provider);

  try {
    await runScenario1(engine);
    await runScenario2(engine);
    await runScenario3(engine);
    await runScenario4(engine);
    await runScenario5(engine);

    console.log('================================================================');
    console.log(`[PASS] ALL 5 REAL CONVERSATION SCENARIOS VERIFIED SUCCESSFULLY!`);
    console.log('================================================================\n');
  } catch (err) {
    console.error('\n[FAIL] Test scenario failed:', err);
    process.exit(1);
  }
}

main();

