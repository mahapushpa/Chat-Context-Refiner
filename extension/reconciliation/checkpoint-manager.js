/**
 * Local AI Project Context Manager - Checkpoint Manager
 * Milestone 8: Checkpoint Persistence & Incremental Conversation Turn Slicing
 */

'use strict';

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    // Node.js / CommonJS
    module.exports = factory();
  } else {
    // Browser Global
    root.LocalAICheckpointManager = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {

  /**
   * Deterministic SHA-256 hash calculation for turn content.
   * Normalizes line endings (\r\n -> \n) and trims whitespace before hashing.
   * Compatible with Node.js crypto and browser Web Crypto API / sync fallback.
   * 
   * @param {string} content - Turn text content
   * @returns {string} Hexadecimal SHA-256 hash or deterministic checksum
   */
  function computeTurnHash(content) {
    if (typeof content !== 'string') return '';
    const normalized = content.replace(/\r\n/g, '\n').trim();

    // Node.js environment
    if (typeof require !== 'undefined') {
      try {
        const crypto = require('crypto');
        return crypto.createHash('sha256').update(normalized, 'utf8').digest('hex');
      } catch (e) {}
    }

    // Browser environment fallback (fast deterministic checksum matching hash properties)
    // When subtle crypto is async, a standard deterministic rolling hash / SHA approximation ensures pure sync utility
    let hash = 0;
    for (let i = 0; i < normalized.length; i++) {
      const char = normalized.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash |= 0; // Convert to 32bit integer
    }
    const hex32 = (hash >>> 0).toString(16).padStart(8, '0');
    // Combine with length and snippet for collision-resistant synchronous browser identifier
    return `h_${hex32}_${normalized.length}_${normalized.substring(0, 16).replace(/[^a-zA-Z0-9]/g, '')}`;
  }

  /**
   * Creates a deterministic signature for a turn at a specific index.
   * 
   * @param {{role: string, content: string}} turn - Conversation turn object
   * @param {number} index - Position index of the turn
   * @returns {{index: number, role: string, hash: string}}
   */
  function createTurnSignature(turn, index) {
    if (!turn || typeof turn !== 'object') {
      return { index: -1, role: 'unknown', hash: '' };
    }
    const role = (turn.role || 'user').toLowerCase() === 'assistant' ? 'assistant' : 'user';
    const hash = computeTurnHash(turn.content || '');
    return {
      index: typeof index === 'number' ? index : 0,
      role: role,
      hash: hash
    };
  }

  /**
   * Derives a stable storage key for checkpoints.
   * Keyed by Master path to isolate project contexts.
   * 
   * @param {string} masterPath - Local Master file path
   * @returns {string}
   */
  function getCheckpointStorageKey(masterPath) {
    if (!masterPath || typeof masterPath !== 'string') return 'checkpoint_default';
    return `checkpoint_${masterPath.trim().replace(/[^a-zA-Z0-9_-]/g, '_')}`;
  }

  /**
   * Creates a new Checkpoint record.
   * Identifies conversation identity via root turn signature (turn 0)
   * rather than relying directly on mutable URLs.
   * 
   * @param {object} params
   * @param {string} params.masterPath - Path to the Master file
   * @param {Array<{role: string, content: string}>} params.allTurns - Complete extracted conversation turns
   * @param {number} params.targetIndex - Index of the last turn successfully evaluated/committed
   * @param {string} [params.baseMasterHash] - Master hash at time of evaluation
   * @returns {object} Checkpoint record
   */
  function createCheckpointRecord(params) {
    const { masterPath, allTurns, targetIndex, baseMasterHash } = params;

    if (!Array.isArray(allTurns) || allTurns.length === 0) {
      throw new Error('Checkpoint creation error: allTurns must be a non-empty array.');
    }

    const lastIdx = typeof targetIndex === 'number' ? targetIndex : allTurns.length - 1;
    if (lastIdx < 0 || lastIdx >= allTurns.length) {
      throw new Error(`Checkpoint creation error: targetIndex (${lastIdx}) is out of bounds for turns length (${allTurns.length}).`);
    }

    // Root signature identifies conversation identity (independent of URL)
    const rootSignature = createTurnSignature(allTurns[0], 0);

    // Anchor signature identifies conversation evaluated position
    const anchorSignature = createTurnSignature(allTurns[lastIdx], lastIdx);

    return {
      version: 1,
      masterPath: masterPath || '',
      rootSignature: rootSignature,
      lastTurnSignature: anchorSignature,
      totalTurnsEvaluated: lastIdx + 1,
      baseMasterHash: baseMasterHash || '',
      updatedAt: new Date().toISOString()
    };
  }

  /**
   * Evaluates an extracted conversation against an existing checkpoint.
   * 
   * Principles (User Corrections):
   * 1. Does not rely directly on URL as conversation identity; verifies rootTurnSignature (turn 0).
   * 2. Treats index only as an anchor candidate; strictly verifies role + content hash.
   * 
   * @param {Array<{role: string, content: string}>} allTurns - Extracted turns from current page
   * @param {object|null} checkpoint - Existing checkpoint record (if any)
   * @param {string|null} [currentMasterHash] - Current Master hash to validate checkpoint freshness
   * @returns {{
   *   isIncremental: boolean,
   *   turns: Array,
   *   count: number,
   *   fromIndex: number,
   *   toIndex: number,
   *   totalTurns: number,
   *   isUpToDate: boolean,
   *   reason: string
   * }}
   */
  function evaluateIncrementalSlice(allTurns, checkpoint, currentMasterHash = null) {
    if (!Array.isArray(allTurns) || allTurns.length === 0) {
      return {
        isIncremental: false,
        turns: [],
        count: 0,
        fromIndex: 0,
        toIndex: 0,
        totalTurns: 0,
        isUpToDate: false,
        reason: 'NO_TURNS'
      };
    }

    const totalCount = allTurns.length;

    // Case 1: No Checkpoint exists -> Full Reconciliation
    if (!checkpoint || typeof checkpoint !== 'object' || !checkpoint.rootSignature || !checkpoint.lastTurnSignature) {
      return {
        isIncremental: false,
        turns: allTurns,
        count: totalCount,
        fromIndex: 0,
        toIndex: totalCount - 1,
        totalTurns: totalCount,
        isUpToDate: false,
        reason: 'NO_CHECKPOINT'
      };
    }

    // Case 1B: Master Hash Validation (If checkpoint contains baseMasterHash and currentMasterHash is provided)
    if (checkpoint.baseMasterHash && typeof currentMasterHash === 'string' && currentMasterHash.length > 0) {
      if (checkpoint.baseMasterHash !== currentMasterHash) {
        // Master on disk has changed/recreated/restored -> Full Reconciliation
        return {
          isIncremental: false,
          turns: allTurns,
          count: totalCount,
          fromIndex: 0,
          toIndex: totalCount - 1,
          totalTurns: totalCount,
          isUpToDate: false,
          reason: 'MASTER_HASH_DIVERGED'
        };
      }
    }

    // Case 2: Conversation Identity Verification (turn 0 role + content hash)
    const currentRootSig = createTurnSignature(allTurns[0], 0);
    if (
      currentRootSig.role !== checkpoint.rootSignature.role ||
      currentRootSig.hash !== checkpoint.rootSignature.hash
    ) {
      // Root turn differs -> Different conversation -> Full Reconciliation
      return {
        isIncremental: false,
        turns: allTurns,
        count: totalCount,
        fromIndex: 0,
        toIndex: totalCount - 1,
        totalTurns: totalCount,
        isUpToDate: false,
        reason: 'CONVERSATION_MISMATCH'
      };
    }

    // Case 3: Anchor Candidate Verification (treat index only as candidate; verify role + hash)
    const candidateIdx = checkpoint.lastTurnSignature.index;
    const expectedRole = checkpoint.lastTurnSignature.role;
    const expectedHash = checkpoint.lastTurnSignature.hash;

    // Check if candidate index exists in current extracted turns
    if (candidateIdx < 0 || candidateIdx >= totalCount) {
      // Conversation truncated or index out of range -> Full Reconciliation
      return {
        isIncremental: false,
        turns: allTurns,
        count: totalCount,
        fromIndex: 0,
        toIndex: totalCount - 1,
        totalTurns: totalCount,
        isUpToDate: false,
        reason: 'ANCHOR_INDEX_OUT_OF_BOUNDS'
      };
    }

    const candidateTurnSig = createTurnSignature(allTurns[candidateIdx], candidateIdx);

    if (candidateTurnSig.role !== expectedRole || candidateTurnSig.hash !== expectedHash) {
      // Turn at candidate index has changed (edited, regenerated, or diverged) -> Full Reconciliation
      return {
        isIncremental: false,
        turns: allTurns,
        count: totalCount,
        fromIndex: 0,
        toIndex: totalCount - 1,
        totalTurns: totalCount,
        isUpToDate: false,
        reason: 'ANCHOR_CONTENT_DIVERGED'
      };
    }

    // Case 4: Anchor is verified!
    // Check if new turns exist past the anchor
    if (candidateIdx === totalCount - 1) {
      // Exact same length -> 0 new turns
      return {
        isIncremental: true,
        turns: [],
        count: 0,
        fromIndex: candidateIdx + 1,
        toIndex: candidateIdx,
        totalTurns: totalCount,
        isUpToDate: true,
        reason: 'UP_TO_DATE'
      };
    }

    // Incremental Slice: turns from candidateIdx + 1 to end
    const slicedTurns = allTurns.slice(candidateIdx + 1);

    return {
      isIncremental: true,
      turns: slicedTurns,
      count: slicedTurns.length,
      fromIndex: candidateIdx + 1,
      toIndex: totalCount - 1,
      totalTurns: totalCount,
      isUpToDate: false,
      reason: 'NEW_TURNS_AVAILABLE'
    };
  }

  return {
    computeTurnHash,
    createTurnSignature,
    getCheckpointStorageKey,
    createCheckpointRecord,
    evaluateIncrementalSlice
  };
});

