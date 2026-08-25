'use strict';

/**
 * Milestone 7 Automated Test Suite:
 * Context Hydration Engine (New AI Session Preparation)
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const crypto = require('crypto');

const {
  normalizeLineEndings,
  extractProjectTitle,
  computeInformationalStats,
  formatHydrationPayload
} = require('../extension/hydration/hydration-engine.js');

const HOST_SCRIPT = path.resolve(__dirname, '../host/index.js');
const FIXTURES_DIR = path.resolve(__dirname, 'fixtures');

// Helper to spawn host process and communicate via stdio framing
function createHostSession() {
  const child = spawn(process.execPath, [HOST_SCRIPT], {
    stdio: ['pipe', 'pipe', 'pipe']
  });

  let buffer = Buffer.alloc(0);
  const pendingRequests = [];

  child.stdout.on('data', (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    while (buffer.length >= 4) {
      const len = buffer.readUInt32LE(0);
      if (buffer.length < 4 + len) break;
      const msgBytes = buffer.subarray(4, 4 + len);
      buffer = buffer.subarray(4 + len);
      const msg = JSON.parse(msgBytes.toString('utf8'));
      if (pendingRequests.length > 0) {
        const resolve = pendingRequests.shift();
        resolve(msg);
      }
    }
  });

  function send(msg) {
    return new Promise((resolve) => {
      pendingRequests.push(resolve);
      const json = JSON.stringify(msg);
      const len = Buffer.byteLength(json, 'utf8');
      const header = Buffer.alloc(4);
      header.writeUInt32LE(len, 0);
      child.stdin.write(header);
      child.stdin.write(json, 'utf8');
    });
  }

  function close() {
    child.stdin.end();
    child.kill();
  }

  return { send, close };
}

function computeNormalizedHash(text) {
  const norm = text.replace(/\r\n/g, '\n').trim();
  return crypto.createHash('sha256').update(norm, 'utf8').digest('hex');
}

async function runMilestone7Tests() {
  console.log('====================================================');
  console.log('Milestone 7 Automated Test Suite: Context Hydration Engine');
  console.log('====================================================\n');

  const session = createHostSession();

  try {
    // --- TEST 1: Master Content Preservation & Line Ending Normalization ---
    console.log('[TEST 1] Testing Exact Master Content Preservation (Verbatim)...');
    const sampleMaster = `# Embedded Context Engine

## 1. Executive Summary
High-performance local context manager.

## 2. Requirements
- Requirement 1: User explicitly selects and manages the project master file.
- Requirement 2: Native host securely validates and reads the selected markdown file.

## 3. Constraints
- Constraint 1: Must operate locally on the user machine.
- Constraint 2: Plain ES6+ JS without build steps.

## 4. Current Technical Specifications
\`\`\`javascript
const FRAME_HEADER_LEN = 4;
\`\`\`

## 5. Accepted Decisions
- 2026-08-25: Stdio transport with 32-bit LE binary framing locked.

## 6. Open Items
- None currently.

## 7. Implementation References
- \`src/index.js\` - Entry point.

## 8. History
- Project initialized.
`;

    // Inject Windows CRLF line endings
    const crlfMaster = sampleMaster.replace(/\n/g, '\r\n');
    const res1 = formatHydrationPayload(crlfMaster, { filename: 'sample_master.md' });

    assert.ok(res1.formattedContext, 'Formatted context must not be empty');
    assert.strictEqual(res1.title, 'Embedded Context Engine');

    // Verify all original content is preserved verbatim inside the framing
    assert.ok(res1.formattedContext.includes('## 1. Executive Summary\nHigh-performance local context manager.'));
    assert.ok(res1.formattedContext.includes('const FRAME_HEADER_LEN = 4;'));
    assert.ok(res1.formattedContext.includes('## 8. History\n- Project initialized.'));

    // Verify line endings were cleanly normalized to Unix \n
    assert.strictEqual(res1.formattedContext.includes('\r\n'), false, 'Hydrated context must have normalized \\n line endings without \\r\\n');
    console.log('[PASS 1] Exact Master content preservation and line ending normalization verified!');

    // --- TEST 2: Header Framing and Absence of Footer Prompt Instructions ---
    console.log('\n[TEST 2] Testing Header Framing and Absence of Conversational Footer Prompts...');
    assert.ok(res1.formattedContext.startsWith('# Local Project Context: Embedded Context Engine\n\nThe following is the authoritative local Project Master containing current requirements, constraints, accepted decisions, and specifications for this project:\n\n---\n'));
    assert.ok(res1.formattedContext.endsWith('\n---'));
    
    // Explicitly verify forbidden "Please confirm..." or system injection prompts do not exist
    assert.strictEqual(res1.formattedContext.includes('Please confirm'), false, 'Forbidden conversational footer prompt must not be present');
    assert.strictEqual(res1.formattedContext.includes('System Message'), false, 'Forbidden system injection claim must not be present');
    assert.strictEqual(res1.formattedContext.includes('100% accurate'), false, 'Forbidden 100% accuracy claim must not be present');
    console.log('[PASS 2] Header framing verified and conversational footer prompt absence confirmed!');

    // --- TEST 3: Project Title Extraction and Filename Fallback ---
    console.log('\n[TEST 3] Testing Project Title Extraction & Filename Fallback...');
    // Case A: Standard # Heading
    const titleA = extractProjectTitle('# My Special Technical Project\n\nContent here');
    assert.strictEqual(titleA, 'My Special Technical Project');

    // Case B: No # Heading, with filename fallback
    const titleB = extractProjectTitle('## Section 1\nContent without h1', 'flight_controller_spec.md');
    assert.strictEqual(titleB, 'flight_controller_spec');

    // Case C: No # Heading and no filename
    const titleC = extractProjectTitle('Just plain text without headings');
    assert.strictEqual(titleC, 'Project Master');
    console.log('[PASS 3] Title extraction and fallback logic verified!');

    // --- TEST 4: Informational Metrics Computation ---
    console.log('\n[TEST 4] Testing Informational Metrics Calculation...');
    const testText = 'Hello World from Local AI Context Manager.\nLine 2 content here.';
    const stats = computeInformationalStats(testText);
    
    assert.strictEqual(stats.lineCount, 2);
    assert.strictEqual(stats.wordCount, 11);
    assert.strictEqual(stats.charCount, testText.length);
    assert.strictEqual(stats.estimatedTokens, Math.ceil(testText.length / 4));

    // Zero-length safety
    const emptyStats = computeInformationalStats('');
    assert.strictEqual(emptyStats.charCount, 0);
    assert.strictEqual(emptyStats.wordCount, 0);
    assert.strictEqual(emptyStats.estimatedTokens, 0);
    console.log('[PASS 4] Informational metrics computation verified!');

    // --- TEST 5: Live Master Read from Native Host & Hydration Integration ---
    console.log('\n[TEST 5] Testing Live master.read from Disk & End-to-End Hydration...');
    const hydrationMasterPath = path.join(FIXTURES_DIR, 'm7_hydration_master.md');
    
    // Ensure test fixture exists on disk
    fs.writeFileSync(hydrationMasterPath, sampleMaster, 'utf8');

    const readResp = await session.send({
      action: 'master.read',
      path: hydrationMasterPath
    });

    assert.strictEqual(readResp.status, 'ok');
    assert.strictEqual(readResp.action, 'master.read');
    assert.ok(readResp.content);
    assert.strictEqual(readResp.target.name, 'm7_hydration_master.md');

    // Feed live disk read result to Hydration Engine
    const liveHydration = formatHydrationPayload(readResp.content, {
      filename: readResp.target.name,
      path: hydrationMasterPath
    });

    assert.strictEqual(liveHydration.title, 'Embedded Context Engine');
    assert.ok(liveHydration.formattedContext.includes('# Local Project Context: Embedded Context Engine'));
    assert.ok(liveHydration.stats.charCount > 0);
    assert.ok(liveHydration.stats.estimatedTokens > 0);
    console.log('[PASS 5] Live master.read and end-to-end hydration integration verified!');

    // --- TEST 6: Native Host Error Handling Reuse during Hydration ---
    console.log('\n[TEST 6] Testing Native Host Error Handling Reuse during Hydration...');
    const nonExistentPath = path.join(FIXTURES_DIR, 'non_existent_hydrated_file.md');
    const missingResp = await session.send({
      action: 'master.read',
      path: nonExistentPath
    });

    assert.strictEqual(missingResp.status, 'error');
    assert.strictEqual(missingResp.code, 'FILE_NOT_FOUND');
    assert.ok(missingResp.error.includes('Master file not found'));

    // Non-markdown file rejection
    const invalidPath = path.join(FIXTURES_DIR, 'invalid_test.txt');
    const invalidResp = await session.send({
      action: 'master.read',
      path: invalidPath
    });

    assert.strictEqual(invalidResp.status, 'error');
    assert.strictEqual(invalidResp.code, 'INVALID_TARGET');
    console.log('[PASS 6] Native host error handling reuse verified!');

    // --- TEST 7: Pure Function / Read-Only Invariant (No Disk or State Mutation) ---
    console.log('\n[TEST 7] Testing Pure Read-Only Invariant (No Disk Mutation)...');
    const diskContentBefore = fs.readFileSync(hydrationMasterPath, 'utf8');
    const diskHashBefore = computeNormalizedHash(diskContentBefore);

    // Call hydration multiple times
    const h1 = formatHydrationPayload(diskContentBefore, { filename: 'm7_hydration_master.md' });
    const h2 = formatHydrationPayload(diskContentBefore, { filename: 'm7_hydration_master.md' });

    assert.strictEqual(h1.formattedContext, h2.formattedContext, 'Hydration output must be deterministic');

    const diskContentAfter = fs.readFileSync(hydrationMasterPath, 'utf8');
    const diskHashAfter = computeNormalizedHash(diskContentAfter);

    assert.strictEqual(diskContentBefore, diskContentAfter, 'Disk content must remain untouched');
    assert.strictEqual(diskHashBefore, diskHashAfter, 'Disk hash must remain unchanged');
    console.log('[PASS 7] Pure read-only invariant verified!');

    // Clean up fixture file
    if (fs.existsSync(hydrationMasterPath)) {
      fs.unlinkSync(hydrationMasterPath);
    }

    console.log('\n====================================================');
    console.log('[PASS] ALL MILESTONE 7 TESTS PASSED (7/7)!');
    console.log('====================================================\n');

  } finally {
    session.close();
  }
}

// Run test suite
runMilestone7Tests().catch((err) => {
  console.error('\n[FAIL] Milestone 7 Test Suite Error:', err);
  process.exit(1);
});
