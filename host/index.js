#!/usr/bin/env node
'use strict';

/**
 * Local AI Project Context Manager - Native Messaging Host
 * Milestone 1: Minimal Host for Stdio Framing & Ping-Pong Proof
 */

const HOST_NAME = 'local_ai_context_manager';
const HOST_VERSION = '0.1.0';

let inputBuffer = Buffer.alloc(0);

// Helper: send framed message to stdout
function sendMessage(msg) {
  try {
    const jsonStr = JSON.stringify(msg);
    const byteLen = Buffer.byteLength(jsonStr, 'utf8');
    const header = Buffer.alloc(4);
    header.writeUInt32LE(byteLen, 0);
    
    process.stdout.write(header);
    process.stdout.write(jsonStr, 'utf8');
  } catch (err) {
    // If writing fails, we cannot send error via stdout
    console.error(`[${HOST_NAME}] Failed to send message:`, err);
  }
}

// Process single decoded message
function handleMessage(msg) {
  if (!msg || typeof msg !== 'object') {
    sendMessage({
      status: 'error',
      error: 'Invalid message: payload must be a JSON object'
    });
    return;
  }

  const action = msg.action;

  switch (action) {
    case 'ping':
      sendMessage({
        status: 'ok',
        action: 'pong',
        host: HOST_NAME,
        version: HOST_VERSION,
        received: msg.payload || null,
        serverTime: new Date().toISOString()
      });
      break;

    default:
      sendMessage({
        status: 'error',
        error: `Unknown action: "${action}"`,
        host: HOST_NAME,
        version: HOST_VERSION
      });
      break;
  }
}

// Process incoming stdin chunks
process.stdin.on('data', (chunk) => {
  inputBuffer = Buffer.concat([inputBuffer, chunk]);

  while (inputBuffer.length >= 4) {
    const msgLen = inputBuffer.readUInt32LE(0);

    // Guard against unreasonably large message (standard WebExtension limit is 1MB)
    if (msgLen > 1024 * 1024) {
      sendMessage({
        status: 'error',
        error: `Message size exceeds 1MB limit (${msgLen} bytes)`
      });
      process.exit(1);
    }

    if (inputBuffer.length < 4 + msgLen) {
      // Need more data from stream
      break;
    }

    // Extract message slice
    const msgBytes = inputBuffer.subarray(4, 4 + msgLen);
    inputBuffer = inputBuffer.subarray(4 + msgLen);

    let parsedMsg;
    try {
      const msgStr = msgBytes.toString('utf8');
      parsedMsg = JSON.parse(msgStr);
    } catch (err) {
      sendMessage({
        status: 'error',
        error: `JSON parse error: ${err.message}`
      });
      continue;
    }

    handleMessage(parsedMsg);
  }
});

process.stdin.on('end', () => {
  process.exit(0);
});

process.stdin.on('error', (err) => {
  console.error(`[${HOST_NAME}] stdin error:`, err);
  process.exit(1);
});

