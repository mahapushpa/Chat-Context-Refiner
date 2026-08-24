'use strict';

/**
 * Automated framing and protocol verification test for Native Messaging Host.
 */

const { spawn } = require('child_process');
const path = require('path');
const assert = require('assert');

const hostScript = path.resolve(__dirname, '../host/index.js');

function encodeMessage(msg) {
  const jsonStr = JSON.stringify(msg);
  const byteLen = Buffer.byteLength(jsonStr, 'utf8');
  const buf = Buffer.alloc(4 + byteLen);
  buf.writeUInt32LE(byteLen, 0);
  buf.write(jsonStr, 4, byteLen, 'utf8');
  return buf;
}

function runHostTest() {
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
      if (code !== 0) {
        reject(new Error(`Host exited with code ${code}`));
      } else {
        resolve(receivedMessages);
      }
    });

    // Test 1: Standard Ping
    console.log('[TEST] Sending Test 1: Standard Ping');
    const ping1 = { action: 'ping', payload: { testId: 1, text: 'Hello Native Host' } };
    proc.stdin.write(encodeMessage(ping1));

    // Test 2: Chunked Stdin Delivery (split header and body)
    console.log('[TEST] Sending Test 2: Chunked / Split Stdin Delivery');
    const ping2 = { action: 'ping', payload: { testId: 2, note: 'chunked stream test' } };
    const ping2Buf = encodeMessage(ping2);
    const splitPoint = 2; // Split within 4-byte header
    proc.stdin.write(ping2Buf.subarray(0, splitPoint));
    setTimeout(() => {
      proc.stdin.write(ping2Buf.subarray(splitPoint));
    }, 20);

    // Test 3: Unknown Action
    setTimeout(() => {
      console.log('[TEST] Sending Test 3: Unknown Action Error Handling');
      const badMsg = { action: 'non_existent_action' };
      proc.stdin.write(encodeMessage(badMsg));

      // End stdin to trigger host shutdown
      setTimeout(() => {
        proc.stdin.end();
      }, 50);
    }, 50);
  });
}

async function main() {
  try {
    const messages = await runHostTest();
    console.log(`[TEST] Received ${messages.length} messages from host.`);

    assert.strictEqual(messages.length, 3, 'Expected 3 response messages');

    // Verify Message 1 (Standard Ping)
    console.log('[TEST] Verifying Response 1 (Ping)...', JSON.stringify(messages[0]));
    assert.strictEqual(messages[0].status, 'ok');
    assert.strictEqual(messages[0].action, 'pong');
    assert.strictEqual(messages[0].host, 'local_ai_context_manager');
    assert.strictEqual(messages[0].received.testId, 1);
    assert.ok(messages[0].serverTime, 'Expected serverTime in response');

    // Verify Message 2 (Chunked Stream Ping)
    console.log('[TEST] Verifying Response 2 (Chunked Ping)...', JSON.stringify(messages[1]));
    assert.strictEqual(messages[1].status, 'ok');
    assert.strictEqual(messages[1].action, 'pong');
    assert.strictEqual(messages[1].received.testId, 2);

    // Verify Message 3 (Unknown Action Error)
    console.log('[TEST] Verifying Response 3 (Unknown Action)...', JSON.stringify(messages[2]));
    assert.strictEqual(messages[2].status, 'error');
    assert.ok(messages[2].error.includes('Unknown action'));

    console.log('\n[PASS] All Native Messaging Host framing and protocol tests passed successfully!\n');
  } catch (err) {
    console.error('\n[FAIL] Test failed:', err);
    process.exit(1);
  }
}

main();

