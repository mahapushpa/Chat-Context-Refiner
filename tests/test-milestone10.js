'use strict';

/**
 * Milestone 10 Automated Test Suite:
 * Multi-Generation Master Backup Rotation & Recovery Safety
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const crypto = require('crypto');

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

async function runMilestone10Tests() {
  console.log('====================================================');
  console.log('Milestone 10 Automated Test Suite: Multi-Generation Backup');
  console.log('====================================================\n');

  const testMasterPath = path.join(FIXTURES_DIR, 'm10_master.md');
  const bak1Path = `${testMasterPath}.bak.1`;
  const bak2Path = `${testMasterPath}.bak.2`;
  const bak3Path = `${testMasterPath}.bak.3`;
  const bak4Path = `${testMasterPath}.bak.4`;
  const legacyBakPath = `${testMasterPath}.bak`;

  const legacyMasterPath = path.join(FIXTURES_DIR, 'm10_legacy_master.md');
  const legacyTestBakPath = `${legacyMasterPath}.bak`;
  const legacyBak1Path = `${legacyMasterPath}.bak.1`;
  const legacyBak2Path = `${legacyMasterPath}.bak.2`;

  // Cleanup fixtures before test
  [
    testMasterPath, bak1Path, bak2Path, bak3Path, bak4Path, legacyBakPath,
    legacyMasterPath, legacyTestBakPath, legacyBak1Path, legacyBak2Path
  ].forEach(p => {
    if (fs.existsSync(p)) fs.unlinkSync(p);
  });

  const session = createHostSession();

  try {
    // --- 1. INITIAL WRITE (1st Generation Creation) ---
    console.log('[TEST 1] Testing Initial Write (1st Generation .bak.1 Creation)...');
    const v1Content = `# Project Master\n\n## 1. Executive Summary\nVersion 1 initial baseline.\n`;
    fs.writeFileSync(testMasterPath, v1Content, 'utf8');
    const v1Hash = computeNormalizedHash(v1Content);

    const v2Content = `# Project Master\n\n## 1. Executive Summary\nVersion 2 updated content.\n`;
    const res1 = await session.send({
      action: 'master.write',
      path: testMasterPath,
      content: v2Content,
      baseMasterHash: v1Hash
    });

    assert.strictEqual(res1.status, 'ok');
    assert.strictEqual(res1.action, 'master.write');
    assert.ok(fs.existsSync(testMasterPath));
    assert.ok(fs.existsSync(bak1Path), '.bak.1 MUST exist after first update');
    assert.ok(!fs.existsSync(bak2Path), '.bak.2 MUST NOT exist after first update');

    assert.strictEqual(fs.readFileSync(testMasterPath, 'utf8'), v2Content);
    assert.strictEqual(fs.readFileSync(bak1Path, 'utf8'), v1Content);
    assert.strictEqual(res1.target.backupGenerations.length, 1);
    assert.strictEqual(res1.target.backupGenerations[0].generation, 1);
    console.log('[PASS 1] First write created .bak.1 containing V1 content!');

    // --- 2. SECOND SEQUENTIAL WRITE (2nd Generation Rotation) ---
    console.log('\n[TEST 2] Testing Second Write (.bak.1 -> .bak.2 Rotation)...');
    const v2Hash = computeNormalizedHash(v2Content);
    const v3Content = `# Project Master\n\n## 1. Executive Summary\nVersion 3 updated content.\n`;

    const res2 = await session.send({
      action: 'master.write',
      path: testMasterPath,
      content: v3Content,
      baseMasterHash: v2Hash
    });

    assert.strictEqual(res2.status, 'ok');
    assert.ok(fs.existsSync(bak1Path), '.bak.1 must exist');
    assert.ok(fs.existsSync(bak2Path), '.bak.2 must exist');
    assert.ok(!fs.existsSync(bak3Path), '.bak.3 must not exist yet');

    assert.strictEqual(fs.readFileSync(testMasterPath, 'utf8'), v3Content);
    assert.strictEqual(fs.readFileSync(bak1Path, 'utf8'), v2Content, '.bak.1 must hold V2');
    assert.strictEqual(fs.readFileSync(bak2Path, 'utf8'), v1Content, '.bak.2 must hold V1');
    assert.strictEqual(res2.target.backupGenerations.length, 2);
    console.log('[PASS 2] Second write rotated .bak.1 -> .bak.2 and saved V2 in .bak.1!');

    // --- 3. THIRD SEQUENTIAL WRITE (3rd Generation Rotation) ---
    console.log('\n[TEST 3] Testing Third Write (.bak.2 -> .bak.3, .bak.1 -> .bak.2)...');
    const v3Hash = computeNormalizedHash(v3Content);
    const v4Content = `# Project Master\n\n## 1. Executive Summary\nVersion 4 updated content.\n`;

    const res3 = await session.send({
      action: 'master.write',
      path: testMasterPath,
      content: v4Content,
      baseMasterHash: v3Hash
    });

    assert.strictEqual(res3.status, 'ok');
    assert.ok(fs.existsSync(bak1Path));
    assert.ok(fs.existsSync(bak2Path));
    assert.ok(fs.existsSync(bak3Path));

    assert.strictEqual(fs.readFileSync(testMasterPath, 'utf8'), v4Content);
    assert.strictEqual(fs.readFileSync(bak1Path, 'utf8'), v3Content, '.bak.1 must hold V3');
    assert.strictEqual(fs.readFileSync(bak2Path, 'utf8'), v2Content, '.bak.2 must hold V2');
    assert.strictEqual(fs.readFileSync(bak3Path, 'utf8'), v1Content, '.bak.3 must hold V1');
    assert.strictEqual(res3.target.backupGenerations.length, 3);
    console.log('[PASS 3] Third write established full 3-generation depth (.bak.1=V3, .bak.2=V2, .bak.3=V1)!');

    // --- 4. FOURTH SEQUENTIAL WRITE (Bounded Ring Eviction) ---
    console.log('\n[TEST 4] Testing Fourth Write (Bounded Ring Eviction of Oldest V1)...');
    const v4Hash = computeNormalizedHash(v4Content);
    const v5Content = `# Project Master\n\n## 1. Executive Summary\nVersion 5 updated content.\n`;

    const res4 = await session.send({
      action: 'master.write',
      path: testMasterPath,
      content: v5Content,
      baseMasterHash: v4Hash
    });

    assert.strictEqual(res4.status, 'ok');
    assert.ok(!fs.existsSync(bak4Path), '.bak.4 MUST NEVER exist; ring is strictly capped at 3');
    assert.strictEqual(fs.readFileSync(testMasterPath, 'utf8'), v5Content);
    assert.strictEqual(fs.readFileSync(bak1Path, 'utf8'), v4Content, '.bak.1 must hold V4');
    assert.strictEqual(fs.readFileSync(bak2Path, 'utf8'), v3Content, '.bak.2 must hold V3');
    assert.strictEqual(fs.readFileSync(bak3Path, 'utf8'), v2Content, '.bak.3 must hold V2');
    assert.strictEqual(res4.target.backupGenerations.length, 3);
    console.log('[PASS 4] Fourth write evicted oldest V1, maintaining exact 3-generation cap!');

    // --- 5. EXACT BYTE-FOR-BYTE GENERATION VERIFICATION ---
    console.log('\n[TEST 5] Testing Exact Byte-for-Byte Generation Integrity...');
    assert.strictEqual(computeNormalizedHash(fs.readFileSync(bak1Path, 'utf8')), v4Hash);
    assert.strictEqual(computeNormalizedHash(fs.readFileSync(bak2Path, 'utf8')), v3Hash);
    assert.strictEqual(computeNormalizedHash(fs.readFileSync(bak3Path, 'utf8')), v2Hash);
    console.log('[PASS 5] All 3 generations verified byte-for-byte identical to historical states!');

    // --- 6. GRACEFUL HANDLING OF MISSING INTERMEDIATE GENERATIONS ---
    console.log('\n[TEST 6] Testing Graceful Handling of Missing Intermediate Generations...');
    // Manually delete .bak.2
    fs.unlinkSync(bak2Path);
    assert.ok(!fs.existsSync(bak2Path));

    const v5Hash = computeNormalizedHash(v5Content);
    const v6Content = `# Project Master\n\n## 1. Executive Summary\nVersion 6 updated content.\n`;

    const res6 = await session.send({
      action: 'master.write',
      path: testMasterPath,
      content: v6Content,
      baseMasterHash: v5Hash
    });

    assert.strictEqual(res6.status, 'ok');
    assert.strictEqual(fs.readFileSync(testMasterPath, 'utf8'), v6Content);
    assert.strictEqual(fs.readFileSync(bak1Path, 'utf8'), v5Content);
    assert.strictEqual(fs.readFileSync(bak2Path, 'utf8'), v4Content);
    console.log('[PASS 6] Missing intermediate file handled cleanly without failure!');

    // --- 7. LEGACY .BAK MIGRATION ---
    console.log('\n[TEST 7] Testing Legacy .bak Migration...');
    const legV1Content = `# Legacy Master V1\n`;
    const legV2Content = `# Legacy Master V2\n`;
    fs.writeFileSync(legacyMasterPath, legV2Content, 'utf8');
    fs.writeFileSync(legacyTestBakPath, legV1Content, 'utf8'); // Unnumbered legacy .bak

    const legV3Content = `# Legacy Master V3\n`;
    const res7 = await session.send({
      action: 'master.write',
      path: legacyMasterPath,
      content: legV3Content,
      baseMasterHash: computeNormalizedHash(legV2Content)
    });

    assert.strictEqual(res7.status, 'ok');
    assert.ok(!fs.existsSync(legacyTestBakPath), 'Legacy .bak MUST be removed after migration');
    assert.ok(fs.existsSync(legacyBak1Path), 'New .bak.1 must exist');
    assert.ok(fs.existsSync(legacyBak2Path), 'Migrated legacy content must be in .bak.2');
    assert.strictEqual(fs.readFileSync(legacyBak1Path, 'utf8'), legV2Content);
    assert.strictEqual(fs.readFileSync(legacyBak2Path, 'utf8'), legV1Content);
    console.log('[PASS 7] Legacy .bak cleanly migrated to .bak.2 and removed!');

    // --- 8. PRE-WRITE STALE PROTECTION INVARIANT (NO GHOST ROTATION) ---
    console.log('\n[TEST 8] Testing Pre-Write Stale Protection Invariant (No Ghost Rotations)...');
    const bak1Before = fs.readFileSync(bak1Path, 'utf8');
    const bak2Before = fs.readFileSync(bak2Path, 'utf8');

    const staleRes = await session.send({
      action: 'master.write',
      path: testMasterPath,
      content: '# Malicious / Stale Overwrite\n',
      baseMasterHash: 'outdated_hash_12345'
    });

    assert.strictEqual(staleRes.status, 'error');
    assert.strictEqual(staleRes.code, 'STALE_MASTER_ERROR');
    // Ensure backups were NOT rotated during failed attempt
    assert.strictEqual(fs.readFileSync(bak1Path, 'utf8'), bak1Before);
    assert.strictEqual(fs.readFileSync(bak2Path, 'utf8'), bak2Before);
    console.log('[PASS 8] Failed stale write did NOT trigger ghost backup rotations!');

    // --- 9. PRE-WRITE FILE_TOO_LARGE INVARIANT ---
    console.log('\n[TEST 9] Testing Pre-Write FILE_TOO_LARGE Invariant...');
    const oversizedContent = 'X'.repeat(1024 * 1024 + 100);
    const oversizeRes = await session.send({
      action: 'master.write',
      path: testMasterPath,
      content: oversizedContent,
      baseMasterHash: computeNormalizedHash(v6Content)
    });

    assert.strictEqual(oversizeRes.status, 'error');
    assert.strictEqual(oversizeRes.code, 'FILE_TOO_LARGE');
    assert.strictEqual(fs.readFileSync(bak1Path, 'utf8'), bak1Before);
    console.log('[PASS 9] Oversized content write rejected without backup mutation!');

    // --- 10. ATOMIC WRITE INVARIANT & TEMP CLEANUP ---
    console.log('\n[TEST 10] Testing Atomic Write Invariant & Temp File Cleanup...');
    const files = fs.readdirSync(FIXTURES_DIR);
    const tmpFiles = files.filter(f => f.endsWith('.tmp'));
    assert.strictEqual(tmpFiles.length, 0, 'No orphaned .tmp files should exist in fixtures directory');
    console.log('[PASS 10] No orphaned temporary files detected!');

    // --- 11. RESPONSE SCHEMA VERIFICATION ---
    console.log('\n[TEST 11] Testing Native Host master.write Response Schema...');
    assert.ok(res1.target.backupPath);
    assert.ok(res1.target.backupSizeBytes >= 0);
    assert.ok(Array.isArray(res1.target.backupGenerations));
    res3.target.backupGenerations.forEach((g, idx) => {
      assert.strictEqual(g.generation, idx + 1);
      assert.ok(g.path.includes(`.bak.${idx + 1}`));
      assert.ok(g.sizeBytes > 0);
      assert.ok(g.lastModified);
    });
    console.log('[PASS 11] Native host backup response schema verified!');

    console.log('\n====================================================');
    console.log('[PASS] ALL MILESTONE 10 TESTS PASSED (11/11)!');
    console.log('====================================================\n');
  } finally {
    session.close();
    // Cleanup fixtures
    [
      testMasterPath, bak1Path, bak2Path, bak3Path, bak4Path, legacyBakPath,
      legacyMasterPath, legacyTestBakPath, legacyBak1Path, legacyBak2Path
    ].forEach(p => {
      if (fs.existsSync(p)) fs.unlinkSync(p);
    });
  }
}

// Run test suite
runMilestone10Tests().catch((err) => {
  console.error('\n[FAIL] Milestone 10 Test Suite Error:', err);
  process.exit(1);
});

