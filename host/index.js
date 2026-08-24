#!/usr/bin/env node
'use strict';

/**
 * Local AI Project Context Manager - Native Messaging Host
 * Milestone 2: User-Selected Master Location & Controlled Native-Host Access
 */

const fs = require('fs');
const path = require('path');

const HOST_NAME = 'local_ai_context_manager';
const HOST_VERSION = '0.2.0';
const MAX_MASTER_SIZE = 1024 * 1024; // 1 MB WebExtension safety limit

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
    console.error(`[${HOST_NAME}] Failed to send message:`, err);
  }
}

// Controlled handler for reading selected master file
async function handleMasterRead(msg) {
  const targetPath = msg.path;

  if (!targetPath || typeof targetPath !== 'string' || targetPath.trim() === '') {
    sendMessage({
      status: 'error',
      code: 'INVALID_TARGET',
      error: 'Target path must be a non-empty string',
      host: HOST_NAME,
      version: HOST_VERSION
    });
    return;
  }

  const resolvedPath = path.resolve(targetPath.trim());

  // Validation 1: Only .md markdown files allowed
  const ext = path.extname(resolvedPath).toLowerCase();
  if (ext !== '.md') {
    sendMessage({
      status: 'error',
      code: 'INVALID_TARGET',
      error: `Target file must be a Markdown (.md) file, received extension "${ext || 'none'}"`,
      targetPath: resolvedPath,
      host: HOST_NAME,
      version: HOST_VERSION
    });
    return;
  }

  // Validation 2: Check file existence and stats
  let stats;
  try {
    stats = await fs.promises.stat(resolvedPath);
  } catch (err) {
    if (err.code === 'ENOENT') {
      sendMessage({
        status: 'error',
        code: 'FILE_NOT_FOUND',
        error: `Master file not found: ${resolvedPath}`,
        targetPath: resolvedPath,
        host: HOST_NAME,
        version: HOST_VERSION
      });
    } else {
      sendMessage({
        status: 'error',
        code: 'READ_ERROR',
        error: `Filesystem access error: ${err.message}`,
        targetPath: resolvedPath,
        host: HOST_NAME,
        version: HOST_VERSION
      });
    }
    return;
  }

  // Validation 3: Must be a regular file
  if (!stats.isFile()) {
    sendMessage({
      status: 'error',
      code: 'NOT_A_FILE',
      error: `Target path is not a regular file: ${resolvedPath}`,
      targetPath: resolvedPath,
      host: HOST_NAME,
      version: HOST_VERSION
    });
    return;
  }

  // Validation 4: Must respect maximum file size limit (1MB)
  if (stats.size > MAX_MASTER_SIZE) {
    sendMessage({
      status: 'error',
      code: 'FILE_TOO_LARGE',
      error: `Master file exceeds maximum allowed size of 1MB (${stats.size} bytes)`,
      targetPath: resolvedPath,
      sizeBytes: stats.size,
      host: HOST_NAME,
      version: HOST_VERSION
    });
    return;
  }

  // Validation 5: Read file content
  try {
    const content = await fs.promises.readFile(resolvedPath, 'utf8');
    sendMessage({
      status: 'ok',
      action: 'master.read',
      host: HOST_NAME,
      version: HOST_VERSION,
      target: {
        path: resolvedPath,
        name: path.basename(resolvedPath),
        sizeBytes: stats.size,
        lastModified: stats.mtime.toISOString()
      },
      content: content
    });
  } catch (err) {
    sendMessage({
      status: 'error',
      code: 'READ_ERROR',
      error: `Failed to read file content: ${err.message}`,
      targetPath: resolvedPath,
      host: HOST_NAME,
      version: HOST_VERSION
    });
  }
}

// Process single decoded message
function handleMessage(msg) {
  if (!msg || typeof msg !== 'object') {
    sendMessage({
      status: 'error',
      error: 'Invalid message: payload must be a JSON object',
      host: HOST_NAME,
      version: HOST_VERSION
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

    case 'master.read':
      handleMasterRead(msg);
      break;

    default:
      sendMessage({
        status: 'error',
        code: 'UNKNOWN_ACTION',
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
    if (msgLen > MAX_MASTER_SIZE) {
      sendMessage({
        status: 'error',
        error: `Message size exceeds 1MB limit (${msgLen} bytes)`,
        host: HOST_NAME,
        version: HOST_VERSION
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
        error: `JSON parse error: ${err.message}`,
        host: HOST_NAME,
        version: HOST_VERSION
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
