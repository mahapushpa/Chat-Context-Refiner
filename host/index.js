#!/usr/bin/env node
'use strict';

/**
 * Local AI Project Context Manager - Native Messaging Host
 * Milestone 6: Safe Master Creation, Read, Atomic Write, & Native Dialogs
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { exec } = require('child_process');

const HOST_NAME = 'local_ai_context_manager';
const HOST_VERSION = '0.6.0';
const MAX_MASTER_SIZE = 1024 * 1024; // 1 MB Master file limit
const MAX_STREAM_MSG_SIZE = 2 * 1024 * 1024; // 2 MB Native Messaging stream limit

const STANDARD_TECHNICAL_TEMPLATE = `# Project Master

## 1. Executive Summary
Brief project summary, core objective, and current status.

## 2. Requirements
- Requirement 1: User explicitly selects and manages the project master file.

## 3. Constraints
- Constraint 1: Must operate locally on the user machine.

## 4. Current Technical Specifications
- Specification 1: Stdio transport with 32-bit LE binary framing.

## 5. Accepted Decisions
- Initial standard technical project master created.

## 6. Open Items
- None currently.

## 7. Implementation References
- None currently.

## 8. History
- Project initialized with standard 8-section technical baseline.
`;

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

// Helper: compute normalized SHA-256 hash matching extension hasher
function computeNormalizedHash(text) {
  if (typeof text !== 'string') return '';
  const normalized = text.replace(/\r\n/g, '\n').trim();
  return crypto.createHash('sha256').update(normalized, 'utf8').digest('hex');
}

// Helper: launch native Windows OpenFileDialog for .md files
function pickFileDialog() {
  return new Promise((resolve) => {
    const psScript = `
      Add-Type -AssemblyName System.Windows.Forms
      $dialog = New-Object System.Windows.Forms.OpenFileDialog
      $dialog.Filter = 'Markdown Files (*.md)|*.md|All Files (*.*)|*.*'
      $dialog.Title = 'Select Local Project Master File (.md)'
      $dialog.CheckFileExists = $true
      $res = $dialog.ShowDialog()
      if ($res -eq [System.Windows.Forms.DialogResult]::OK) {
        Write-Output $dialog.FileName
      }
    `;
    const encoded = Buffer.from(psScript, 'utf16le').toString('base64');
    exec(`powershell -NoProfile -NonInteractive -EncodedCommand ${encoded}`, { windowsHide: true }, (err, stdout) => {
      if (err) {
        resolve({ cancelled: true, error: err.message });
      } else {
        const picked = stdout.trim();
        if (picked) {
          resolve({ cancelled: false, path: picked });
        } else {
          resolve({ cancelled: true });
        }
      }
    });
  });
}

// Helper: launch native Windows SaveFileDialog for new .md files
function saveFileDialog() {
  return new Promise((resolve) => {
    const psScript = `
      Add-Type -AssemblyName System.Windows.Forms
      $dialog = New-Object System.Windows.Forms.SaveFileDialog
      $dialog.Filter = 'Markdown Files (*.md)|*.md'
      $dialog.DefaultExt = 'md'
      $dialog.FileName = 'project_master.md'
      $dialog.Title = 'Create New Local Project Master File (.md)'
      $dialog.OverwritePrompt = $true
      $res = $dialog.ShowDialog()
      if ($res -eq [System.Windows.Forms.DialogResult]::OK) {
        Write-Output $dialog.FileName
      }
    `;
    const encoded = Buffer.from(psScript, 'utf16le').toString('base64');
    exec(`powershell -NoProfile -NonInteractive -EncodedCommand ${encoded}`, { windowsHide: true }, (err, stdout) => {
      if (err) {
        resolve({ cancelled: true, error: err.message });
      } else {
        const picked = stdout.trim();
        if (picked) {
          resolve({ cancelled: false, path: picked });
        } else {
          resolve({ cancelled: true });
        }
      }
    });
  });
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

  // Validation 5: Read file content and compute hash
  try {
    const content = await fs.promises.readFile(resolvedPath, 'utf8');
    const hash = computeNormalizedHash(content);
    sendMessage({
      status: 'ok',
      action: 'master.read',
      host: HOST_NAME,
      version: HOST_VERSION,
      target: {
        path: resolvedPath,
        name: path.basename(resolvedPath),
        sizeBytes: stats.size,
        lastModified: stats.mtime.toISOString(),
        hash: hash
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

// Controlled handler for creating initial standard master file
async function handleMasterCreate(msg) {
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

  // Validation 1: Must be .md extension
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

  // Validation 2: Target file must NOT already exist (prevent overwrite)
  if (fs.existsSync(resolvedPath)) {
    sendMessage({
      status: 'error',
      code: 'FILE_ALREADY_EXISTS',
      error: `Cannot create Master: file already exists at ${resolvedPath}`,
      targetPath: resolvedPath,
      host: HOST_NAME,
      version: HOST_VERSION
    });
    return;
  }

  // Validation 3: Parent directory must exist
  const parentDir = path.dirname(resolvedPath);
  if (!fs.existsSync(parentDir)) {
    sendMessage({
      status: 'error',
      code: 'DIRECTORY_NOT_FOUND',
      error: `Parent directory does not exist: ${parentDir}`,
      targetPath: resolvedPath,
      host: HOST_NAME,
      version: HOST_VERSION
    });
    return;
  }

  const content = typeof msg.templateContent === 'string' && msg.templateContent.trim().length > 0
    ? msg.templateContent
    : STANDARD_TECHNICAL_TEMPLATE;

  const contentBytes = Buffer.byteLength(content, 'utf8');
  if (contentBytes > MAX_MASTER_SIZE) {
    sendMessage({
      status: 'error',
      code: 'FILE_TOO_LARGE',
      error: `Template content exceeds maximum allowed size of 1MB (${contentBytes} bytes)`,
      targetPath: resolvedPath,
      host: HOST_NAME,
      version: HOST_VERSION
    });
    return;
  }

  try {
    await fs.promises.writeFile(resolvedPath, content, 'utf8');
    const stats = await fs.promises.stat(resolvedPath);
    const hash = computeNormalizedHash(content);

    sendMessage({
      status: 'ok',
      action: 'master.create',
      host: HOST_NAME,
      version: HOST_VERSION,
      target: {
        path: resolvedPath,
        name: path.basename(resolvedPath),
        sizeBytes: stats.size,
        lastModified: stats.mtime.toISOString(),
        hash: hash
      },
      content: content
    });
  } catch (err) {
    sendMessage({
      status: 'error',
      code: 'CREATE_FAILED',
      error: `Failed to create master file: ${err.message}`,
      targetPath: resolvedPath,
      host: HOST_NAME,
      version: HOST_VERSION
    });
  }
}

const MAX_BACKUP_GENERATIONS = 3;

/**
 * Executes a safe, descending multi-generation backup rotation.
 * Maintains exactly .bak.1, .bak.2, .bak.3.
 * Legacy unnumbered .bak is migration input only and is removed after migrating.
 * 
 * Uses copyFile so that a rotation failure cannot destroy existing backups.
 * 
 * @param {string} resolvedPath - Absolute path to the live Master file
 * @param {number} maxGenerations - Maximum generations to retain (default 3)
 * @returns {Promise<Array<{generation: number, path: string, sizeBytes: number, lastModified: string}>>}
 */
async function rotateBackupGenerations(resolvedPath, maxGenerations = MAX_BACKUP_GENERATIONS) {
  const legacyBakPath = `${resolvedPath}.bak`;
  const bak1Path = `${resolvedPath}.bak.1`;
  const bak2Path = `${resolvedPath}.bak.2`;

  // Step 1: Migrate legacy unnumbered .bak if it exists
  if (fs.existsSync(legacyBakPath)) {
    try {
      if (!fs.existsSync(bak1Path)) {
        await fs.promises.copyFile(legacyBakPath, bak1Path);
      } else if (!fs.existsSync(bak2Path)) {
        await fs.promises.copyFile(legacyBakPath, bak2Path);
      }
      // Remove legacy .bak so only .bak.1, .bak.2, .bak.3 are maintained
      await fs.promises.unlink(legacyBakPath);
    } catch (e) {
      console.error('Legacy .bak migration note:', e.message);
    }
  }

  // Step 2: Descending shift: rotate from oldest to newest (e.g. 2 -> 3, 1 -> 2)
  for (let i = maxGenerations; i >= 2; i--) {
    const srcPath = `${resolvedPath}.bak.${i - 1}`;
    const destPath = `${resolvedPath}.bak.${i}`;
    if (fs.existsSync(srcPath)) {
      await fs.promises.copyFile(srcPath, destPath);
    }
  }

  // Step 3: Copy current live Master to .bak.1
  await fs.promises.copyFile(resolvedPath, bak1Path);

  // Step 4: Collect metadata for all existing active generations
  const generations = [];
  for (let i = 1; i <= maxGenerations; i++) {
    const genPath = `${resolvedPath}.bak.${i}`;
    if (fs.existsSync(genPath)) {
      try {
        const stats = await fs.promises.stat(genPath);
        generations.push({
          generation: i,
          path: genPath,
          sizeBytes: stats.size,
          lastModified: stats.mtime.toISOString()
        });
      } catch (e) {}
    }
  }

  return generations;
}

// Controlled handler for safe atomic master write with multi-generation backup
async function handleMasterWrite(msg) {
  const targetPath = msg.path;
  const newContent = msg.content;
  const expectedBaseHash = msg.baseMasterHash;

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

  if (typeof newContent !== 'string') {
    sendMessage({
      status: 'error',
      code: 'INVALID_CONTENT',
      error: 'Write content must be a string',
      host: HOST_NAME,
      version: HOST_VERSION
    });
    return;
  }

  const resolvedPath = path.resolve(targetPath.trim());

  // Validation 1: Only .md extension allowed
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

  // Validation 2: Target file must exist
  if (!fs.existsSync(resolvedPath)) {
    sendMessage({
      status: 'error',
      code: 'FILE_NOT_FOUND',
      error: `Cannot write to Master: target file not found at ${resolvedPath}`,
      targetPath: resolvedPath,
      host: HOST_NAME,
      version: HOST_VERSION
    });
    return;
  }

  // Validation 3: Verify content size limit (1MB)
  const newSizeBytes = Buffer.byteLength(newContent, 'utf8');
  if (newSizeBytes > MAX_MASTER_SIZE) {
    sendMessage({
      status: 'error',
      code: 'FILE_TOO_LARGE',
      error: `New Master content exceeds maximum allowed size of 1MB (${newSizeBytes} bytes)`,
      targetPath: resolvedPath,
      sizeBytes: newSizeBytes,
      host: HOST_NAME,
      version: HOST_VERSION
    });
    return;
  }

  // Validation 4: Stale Hash Verification (Cryptographic safety check)
  let currentDiskContent;
  try {
    currentDiskContent = await fs.promises.readFile(resolvedPath, 'utf8');
  } catch (err) {
    sendMessage({
      status: 'error',
      code: 'READ_ERROR',
      error: `Failed to read existing master before writing: ${err.message}`,
      targetPath: resolvedPath,
      host: HOST_NAME,
      version: HOST_VERSION
    });
    return;
  }

  const currentDiskHash = computeNormalizedHash(currentDiskContent);

  if (expectedBaseHash && typeof expectedBaseHash === 'string') {
    if (currentDiskHash !== expectedBaseHash) {
      sendMessage({
        status: 'error',
        code: 'STALE_MASTER_ERROR',
        error: `Cannot write to Master: File has been modified externally. Expected hash "${expectedBaseHash.substring(0, 10)}...", but current disk hash is "${currentDiskHash.substring(0, 10)}...". Please reconcile again before applying.`,
        targetPath: resolvedPath,
        expectedHash: expectedBaseHash,
        currentHash: currentDiskHash,
        host: HOST_NAME,
        version: HOST_VERSION
      });
      return;
    }
  }

  // Controlled Atomic Write Sequence with Multi-Generation Rotation (Milestone 10)
  const tempPath = `${resolvedPath}.${Date.now()}.tmp`;

  try {
    // Step 1: Rotate multi-generation backups (.bak.1, .bak.2, .bak.3)
    const backupGenerations = await rotateBackupGenerations(resolvedPath, MAX_BACKUP_GENERATIONS);
    const primaryBackup = backupGenerations.find(g => g.generation === 1) || {
      path: `${resolvedPath}.bak.1`,
      sizeBytes: 0,
      lastModified: new Date().toISOString()
    };

    // Step 2: Write new content to temporary file
    await fs.promises.writeFile(tempPath, newContent, 'utf8');

    // Step 3: Atomic rename temp file over target file
    await fs.promises.rename(tempPath, resolvedPath);

    // Step 4: Verify resulting target after replacement
    const newStats = await fs.promises.stat(resolvedPath);
    const newHash = computeNormalizedHash(newContent);

    sendMessage({
      status: 'ok',
      action: 'master.write',
      host: HOST_NAME,
      version: HOST_VERSION,
      target: {
        path: resolvedPath,
        name: path.basename(resolvedPath),
        sizeBytes: newStats.size,
        lastModified: newStats.mtime.toISOString(),
        hash: newHash,
        backupPath: primaryBackup.path,
        backupSizeBytes: primaryBackup.sizeBytes,
        backupLastModified: primaryBackup.lastModified,
        backupGenerations: backupGenerations
      }
    });
  } catch (err) {
    // Clean up temporary file if left behind
    if (fs.existsSync(tempPath)) {
      try { await fs.promises.unlink(tempPath); } catch (e) {}
    }

    sendMessage({
      status: 'error',
      code: 'WRITE_FAILED',
      error: `Failed to safely write master file: ${err.message}`,
      targetPath: resolvedPath,
      host: HOST_NAME,
      version: HOST_VERSION
    });
  }
}

// Process single decoded message
async function handleMessage(msg) {
  if (!msg || typeof msg !== 'object') {
    sendMessage({
      status: 'error',
      code: 'INVALID_PAYLOAD',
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

    case 'dialog.pickFile': {
      const res = await pickFileDialog();
      sendMessage({
        status: res.cancelled ? 'cancelled' : 'ok',
        action: 'dialog.pickFile',
        path: res.path || null,
        error: res.error || null,
        host: HOST_NAME,
        version: HOST_VERSION
      });
      break;
    }

    case 'dialog.saveFile': {
      const res = await saveFileDialog();
      sendMessage({
        status: res.cancelled ? 'cancelled' : 'ok',
        action: 'dialog.saveFile',
        path: res.path || null,
        error: res.error || null,
        host: HOST_NAME,
        version: HOST_VERSION
      });
      break;
    }

    case 'master.read':
      handleMasterRead(msg);
      break;

    case 'master.create':
      handleMasterCreate(msg);
      break;

    case 'master.write':
      handleMasterWrite(msg);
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

    // Guard against unreasonably large message
    if (msgLen > MAX_STREAM_MSG_SIZE) {
      sendMessage({
        status: 'error',
        code: 'MESSAGE_TOO_LARGE',
        error: `Message size exceeds stream limit (${msgLen} bytes)`,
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
        code: 'JSON_PARSE_ERROR',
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
