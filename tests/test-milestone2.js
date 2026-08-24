'use strict';

/**
 * Milestone 2 Automated Test Suite:
 * User-Selected Master Location & Controlled Native-Host Access
 */

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const assert = require('assert');

const hostScript = path.resolve(__dirname, '../host/index.js');
const validFixture = path.resolve(__dirname, 'fixtures/sample_master.md');
const nonMarkdownFixture = path.resolve(__dirname, '../host/host.bat');
const missingFixture = path.resolve(__dirname, 'fixtures/does_not_exist.md');
const oversizedFixture = path.resolve(__dirname, 'fixtures/oversized_test.md');

function encodeMessage(msg) {
  const jsonStr = JSON.stringify(msg);
  const byteLen = Buffer.byteLength(jsonStr, 'utf8');
  const buf = Buffer.alloc(4 + byteLen);
  buf.writeUInt32LE(byteLen, 0);
  buf.write(jsonStr, 4, byteLen, 'utf8');
  return buf;
}

function sendRequest(proc, msg) {
  proc.stdin.write(encodeMessage(msg));
}

async function runMilestone2Tests() {
  // Create 1.1 MB oversized fixture for Test 6
  console.log('[SETUP] Creating temporary oversized markdown file (>1MB)...');
  const buffer1MBPlus = Buffer.alloc(1.1 * 1024 * 1024, '# Oversized Master Test Content\n');
  fs.writeFileSync(oversizedFixture, buffer1MBPlus);

  return new Promise((resolve, reject) => {
    console.log(`[TEST] Spawning host process: node "${hostScript}"`);
    const proc = spawn(process.execPath, [hostScript], {
      stdio: ['pipe', 'pipe', 'inherit']
    });

    let stdoutBuffer = Buffer.alloc(0);
    const receivedMessages = [];

    proc.stdout.on('data', (chunk) => {
      stdoutBuffer = Buffer.concat([stdoutBuffer, chunk]);

      while (stdoutBuffer.length >= 4) {
        const msgLen = stdoutBuffer.readUInt32LE(0);
        if (stdoutBuffer.length < 4 + msgLen) {
          break;
        }

        const msgBytes = stdoutBuffer.subarray(4, 4 + msgLen);
        stdoutBuffer = stdoutBuffer.subarray(4 + msgLen);

        const msg = JSON.parse(msgBytes.toString('utf8'));
        receivedMessages.push(msg);
      }
    });

    proc.on('error', (err) => {
      reject(new Error(`Host process error: ${err.message}`));
    });

    proc.on('exit', (code) => {
      // Clean up temporary oversized fixture
      try {
        if (fs.existsSync(oversizedFixture)) {
          fs.unlinkSync(oversizedFixture);
        }
      } catch (e) {
        console.warn('Failed to clean up oversized test fixture:', e.message);
      }

      if (code !== 0) {
        reject(new Error(`Host exited with code ${code}`));
      } else {
        resolve(receivedMessages);
      }
    });

    // Test 1: Regression - Ping / Pong
    console.log('[TEST 1] Testing Ping / Pong regression...');
    sendRequest(proc, { action: 'ping', payload: { test: 'm2_regression' } });

    // Test 2: Valid Master read
    setTimeout(() => {
      console.log('[TEST 2] Testing master.read with valid markdown file...');
      sendRequest(proc, { action: 'master.read', path: validFixture });
    }, 40);

    // Test 3: Missing Master target
    setTimeout(() => {
      console.log('[TEST 3] Testing master.read with non-existent target...');
      sendRequest(proc, { action: 'master.read', path: missingFixture });
    }, 80);

    // Test 4: Invalid target (non-markdown file)
    setTimeout(() => {
      console.log('[TEST 4] Testing master.read with non-markdown file...');
      sendRequest(proc, { action: 'master.read', path: nonMarkdownFixture });
    }, 120);

    // Test 5: Empty / invalid path
    setTimeout(() => {
      console.log('[TEST 5] Testing master.read with empty path...');
      sendRequest(proc, { action: 'master.read', path: '   ' });
    }, 160);

    // Test 6: Oversized Master (>1MB)
    setTimeout(() => {
      console.log('[TEST 6] Testing master.read with oversized master file (>1MB)...');
      sendRequest(proc, { action: 'master.read', path: oversizedFixture });
    }, 200);

    // Terminate stdin
    setTimeout(() => {
      proc.stdin.end();
    }, 260);
  });
}

async function main() {
  try {
    const messages = await runMilestone2Tests();
    console.log(`\n[RESULTS] Received ${messages.length} messages from host.`);

    assert.strictEqual(messages.length, 6, 'Expected 6 response messages');

    // Verify Test 1 (Ping)
    console.log('[VERIFY 1] Ping Response:', JSON.stringify(messages[0]));
    assert.strictEqual(messages[0].status, 'ok');
    assert.strictEqual(messages[0].action, 'pong');
    assert.strictEqual(messages[0].received.test, 'm2_regression');

    // Verify Test 2 (Valid Master Read)
    console.log('[VERIFY 2] Valid Master Read:', JSON.stringify(messages[1].target));
    assert.strictEqual(messages[1].status, 'ok');
    assert.strictEqual(messages[1].action, 'master.read');
    assert.strictEqual(messages[1].target.name, 'sample_master.md');
    assert.ok(messages[1].content.includes('Sample Project Master'));
    assert.ok(messages[1].target.sizeBytes > 0);

    // Verify Test 3 (File Not Found)
    console.log('[VERIFY 3] Missing File Response:', JSON.stringify(messages[2]));
    assert.strictEqual(messages[2].status, 'error');
    assert.strictEqual(messages[2].code, 'FILE_NOT_FOUND');

    // Verify Test 4 (Non-markdown target)
    console.log('[VERIFY 4] Non-markdown Response:', JSON.stringify(messages[3]));
    assert.strictEqual(messages[3].status, 'error');
    assert.strictEqual(messages[3].code, 'INVALID_TARGET');

    // Verify Test 5 (Empty path)
    console.log('[VERIFY 5] Empty Path Response:', JSON.stringify(messages[4]));
    assert.strictEqual(messages[4].status, 'error');
    assert.strictEqual(messages[4].code, 'INVALID_TARGET');

    // Verify Test 6 (Oversized File)
    console.log('[VERIFY 6] Oversized File Response:', JSON.stringify(messages[5]));
    assert.strictEqual(messages[5].status, 'error');
    assert.strictEqual(messages[5].code, 'FILE_TOO_LARGE');

    console.log('\n[PASS] All Milestone 2 tests passed successfully!\n');
  } catch (err) {
    console.error('\n[FAIL] Test suite failed:', err);
    process.exit(1);
  }
}

main();

