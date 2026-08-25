'use strict';

/**
 * Milestone 6 Automated Test Suite:
 * Safe Master Creation, Section Assembly, & Atomic Write with 1-Generation Backup
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const crypto = require('crypto');

const { applyProposalsToMaster, STANDARD_TECHNICAL_TEMPLATE } = require('../extension/reconciliation/assembler.js');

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

async function runMilestone6Tests() {
  console.log('====================================================');
  console.log('Milestone 6 Automated Test Suite: Safe Create & Write');
  console.log('====================================================\n');

  // Test paths
  const testCreatePath = path.join(FIXTURES_DIR, 'm6_created_master.md');
  const testWritePath = path.join(FIXTURES_DIR, 'm6_write_target.md');
  const testWriteBakPath = path.join(FIXTURES_DIR, 'm6_write_target.md.bak.1');
  const testNonExistent = path.join(FIXTURES_DIR, 'm6_does_not_exist.md');

  // Clean up any leftovers before test
  [
    testCreatePath,
    testWritePath,
    testWriteBakPath,
    path.join(FIXTURES_DIR, 'm6_write_target.md.bak'),
    path.join(FIXTURES_DIR, 'm6_write_target.md.bak.2'),
    path.join(FIXTURES_DIR, 'm6_write_target.md.bak.3')
  ].forEach(p => {
    if (fs.existsSync(p)) fs.unlinkSync(p);
  });

  const session = createHostSession();

  try {
    // --- 1. TEST SECTION ASSEMBLER ---
    console.log('[TEST 1] Testing Deterministic Section Assembler (applyProposalsToMaster)...');
    const baseText = `# Project Master\n\n## 2. Requirements\n- Requirement 1: Original.\n- Requirement 2: Old API sync.\n\n## 3. Constraints\n- Must run locally.\n`;
    const proposals = [
      {
        targetSection: '## 2. Requirements',
        operation: 'MODIFY',
        currentContent: '- Requirement 2: Old API sync.',
        proposedContent: '- Requirement 2: Native host read.',
        reviewState: 'accepted'
      },
      {
        targetSection: '## 3. Constraints',
        operation: 'ADD',
        proposedContent: '- File cap strictly 1MB.',
        reviewState: 'accepted'
      },
      {
        targetSection: '## 5. Accepted Decisions',
        operation: 'ADD',
        proposedContent: '- 2026-08-25: Locked native messaging.',
        reviewState: 'accepted'
      }
    ];

    const assembleRes = applyProposalsToMaster(baseText, proposals);
    console.log('[RESULT 1] Assembled Text Preview:\n' + assembleRes.assembledText);
    assert.strictEqual(assembleRes.success, true);
    assert.strictEqual(assembleRes.proposalCount, 3);
    assert.ok(assembleRes.assembledText.includes('Requirement 2: Native host read.'));
    assert.ok(!assembleRes.assembledText.includes('Old API sync'));
    assert.ok(assembleRes.assembledText.includes('File cap strictly 1MB.'));
    assert.ok(assembleRes.assembledText.includes('## 5. Accepted Decisions'));
    console.log('[PASS 1] Section assembler verified successfully!\n');

    // --- 2. TEST MASTER.CREATE (SUCCESS) ---
    console.log('[TEST 2] Testing master.create on non-existent file...');
    const createRes = await session.send({
      action: 'master.create',
      path: testCreatePath
    });

    console.log('[RESULT 2] Create Response:', JSON.stringify(createRes, null, 2));
    assert.strictEqual(createRes.status, 'ok');
    assert.strictEqual(createRes.action, 'master.create');
    assert.ok(fs.existsSync(testCreatePath), 'Target file must exist on disk after master.create');
    const createdContent = fs.readFileSync(testCreatePath, 'utf8');
    assert.ok(createdContent.includes('## 1. Executive Summary'));
    assert.ok(createdContent.includes('## 8. History'));
    console.log('[PASS 2] master.create on new path verified!\n');

    // --- 3. TEST MASTER.CREATE (FAILURE: FILE_ALREADY_EXISTS) ---
    console.log('[TEST 3] Testing master.create failure on existing file (Never Overwrite)...');
    const createExistsRes = await session.send({
      action: 'master.create',
      path: testCreatePath
    });

    console.log('[RESULT 3] Duplicate Create Response:', JSON.stringify(createExistsRes, null, 2));
    assert.strictEqual(createExistsRes.status, 'error');
    assert.strictEqual(createExistsRes.code, 'FILE_ALREADY_EXISTS');
    console.log('[PASS 3] master.create FILE_ALREADY_EXISTS protection verified!\n');

    // --- 4. TEST MASTER.CREATE (FAILURE: INVALID_TARGET) ---
    console.log('[TEST 4] Testing master.create failure on non-markdown file...');
    const createInvalidRes = await session.send({
      action: 'master.create',
      path: path.join(FIXTURES_DIR, 'invalid.txt')
    });

    console.log('[RESULT 4] Invalid Target Response:', JSON.stringify(createInvalidRes, null, 2));
    assert.strictEqual(createInvalidRes.status, 'error');
    assert.strictEqual(createInvalidRes.code, 'INVALID_TARGET');
    console.log('[PASS 4] master.create INVALID_TARGET protection verified!\n');

    // --- 5. TEST MASTER.WRITE (SUCCESS & ATOMIC BACKUP) ---
    console.log('[TEST 5] Testing master.write success, 1-generation backup, and atomic replacement...');
    // Initialize initial test write file
    const initialContent = `# Initial Master V1\n\n## 1. Executive Summary\nVersion 1 content.\n`;
    fs.writeFileSync(testWritePath, initialContent, 'utf8');
    const initialHash = computeNormalizedHash(initialContent);

    const updatedContent = `# Updated Master V2\n\n## 1. Executive Summary\nVersion 2 content updated safely.\n`;
    const writeRes = await session.send({
      action: 'master.write',
      path: testWritePath,
      content: updatedContent,
      baseMasterHash: initialHash
    });

    console.log('[RESULT 5] Write Response:', JSON.stringify(writeRes, null, 2));
    assert.strictEqual(writeRes.status, 'ok');
    assert.strictEqual(writeRes.action, 'master.write');
    assert.ok(fs.existsSync(testWritePath));
    assert.ok(fs.existsSync(testWriteBakPath), '1-generation .bak.1 backup file MUST exist');

    const diskCurrent = fs.readFileSync(testWritePath, 'utf8');
    const diskBackup = fs.readFileSync(testWriteBakPath, 'utf8');

    assert.strictEqual(diskCurrent, updatedContent, 'Target file must contain updated content');
    assert.strictEqual(diskBackup, initialContent, 'Backup file must contain immediately previous content');
    console.log('[PASS 5] master.write atomic replacement and .bak backup verified!\n');

    // --- 6. TEST MASTER.WRITE (FAILURE: STALE_MASTER_ERROR) ---
    console.log('[TEST 6] Testing master.write failure on stale hash (External Modification)...');
    const staleAttemptRes = await session.send({
      action: 'master.write',
      path: testWritePath,
      content: '# Attempting Stale Overwrite\n',
      baseMasterHash: 'outdated_hash_1234567890abcdef'
    });

    console.log('[RESULT 6] Stale Write Response:', JSON.stringify(staleAttemptRes, null, 2));
    assert.strictEqual(staleAttemptRes.status, 'error');
    assert.strictEqual(staleAttemptRes.code, 'STALE_MASTER_ERROR');
    // Verify file on disk remained completely untouched
    const untouchedContent = fs.readFileSync(testWritePath, 'utf8');
    assert.strictEqual(untouchedContent, updatedContent, 'Target file MUST remain unchanged after failed stale write');
    console.log('[PASS 6] master.write STALE_MASTER_ERROR protection verified!\n');

    // --- 7. TEST MASTER.WRITE (FAILURE: FILE_NOT_FOUND) ---
    console.log('[TEST 7] Testing master.write failure on missing target file...');
    const writeMissingRes = await session.send({
      action: 'master.write',
      path: testNonExistent,
      content: '# Content\n',
      baseMasterHash: ''
    });

    console.log('[RESULT 7] Missing Target Response:', JSON.stringify(writeMissingRes, null, 2));
    assert.strictEqual(writeMissingRes.status, 'error');
    assert.strictEqual(writeMissingRes.code, 'FILE_NOT_FOUND');
    console.log('[PASS 7] master.write FILE_NOT_FOUND protection verified!\n');

    // --- 8. TEST MASTER.WRITE (FAILURE: FILE_TOO_LARGE) ---
    console.log('[TEST 8] Testing master.write failure on oversized content (>1MB)...');
    const oversizedContent = 'A'.repeat(1024 * 1024 + 100);
    const oversizedRes = await session.send({
      action: 'master.write',
      path: testWritePath,
      content: oversizedContent,
      baseMasterHash: computeNormalizedHash(updatedContent)
    });

    console.log('[RESULT 8] Oversized Write Response:', JSON.stringify(oversizedRes, null, 2));
    assert.strictEqual(oversizedRes.status, 'error');
    assert.strictEqual(oversizedRes.code, 'FILE_TOO_LARGE');
    console.log('[PASS 8] master.write FILE_TOO_LARGE protection verified!\n');

    // --- 9. TEST MASTER.WRITE (EXISTING .BAK ROTATION) ---
    console.log('[TEST 9] Testing sequential master.write with existing .bak rotation...');
    const v3Content = `# Master V3\n\n## 1. Executive Summary\nVersion 3 content.\n`;
    const writeV3Res = await session.send({
      action: 'master.write',
      path: testWritePath,
      content: v3Content,
      baseMasterHash: computeNormalizedHash(updatedContent)
    });

    assert.strictEqual(writeV3Res.status, 'ok');
    const diskV3 = fs.readFileSync(testWritePath, 'utf8');
    const diskV3Bak = fs.readFileSync(testWriteBakPath, 'utf8');

    assert.strictEqual(diskV3, v3Content);
    assert.strictEqual(diskV3Bak, updatedContent, 'Backup must now hold Version 2 content');
    console.log('[PASS 9] Existing .bak rotation verified!\n');

    // --- 10. TEST DIRECTORY_NOT_FOUND ON CREATE ---
    console.log('[TEST 10] Testing master.create failure on non-existent directory...');
    const nonExistentDirFile = path.join(FIXTURES_DIR, 'non_existent_folder_xyz/master.md');
    const dirFailRes = await session.send({
      action: 'master.create',
      path: nonExistentDirFile
    });

    console.log('[RESULT 10] Directory Not Found Response:', JSON.stringify(dirFailRes, null, 2));
    assert.strictEqual(dirFailRes.status, 'error');
    assert.strictEqual(dirFailRes.code, 'DIRECTORY_NOT_FOUND');
    console.log('[PASS 10] master.create DIRECTORY_NOT_FOUND protection verified!\n');

    console.log('====================================================');
    console.log('[PASS] ALL MILESTONE 6 TESTS PASSED (10/10)!');
    console.log('====================================================\n');
  } finally {
    session.close();
    // Clean up test files
    [
      testCreatePath,
      testWritePath,
      testWriteBakPath,
      path.join(FIXTURES_DIR, 'm6_write_target.md.bak'),
      path.join(FIXTURES_DIR, 'm6_write_target.md.bak.2'),
      path.join(FIXTURES_DIR, 'm6_write_target.md.bak.3')
    ].forEach(p => {
      if (fs.existsSync(p)) fs.unlinkSync(p);
    });
  }
}

runMilestone6Tests().catch((err) => {
  console.error('\n[FAIL] Test suite error:', err);
  process.exit(1);
});

