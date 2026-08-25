/**
 * Local AI Project Context Manager - Hybrid Reconciliation Engine
 * Milestone 5: Proposal Persistence, SHA-256 Hashing, & Stale Protection
 */

'use strict';

(function () {
  const preparationModule = typeof module !== 'undefined' && module.exports
    ? require('./preparation.js')
    : (typeof window !== 'undefined' ? window.LocalAIPreparation : null);

  const providerModule = typeof module !== 'undefined' && module.exports
    ? require('./provider-boundary.js')
    : (typeof window !== 'undefined' ? window.LocalAIProviderBoundary : null);

  const { prepareReconciliationContext } = preparationModule;
  const { MockAIProvider, AIProvider } = providerModule;

  /**
   * Deterministic SHA-256 hash of normalized Master content.
   * Normalizes line endings (\r\n -> \n) and trailing whitespace before hashing.
   * Compatible with Web Crypto API (browser) and Node.js crypto module.
   * 
   * @param {string} masterText - Raw Master text
   * @returns {Promise<string>} Hexadecimal SHA-256 hash string
   */
  async function computeMasterHash(masterText) {
    if (typeof masterText !== 'string') {
      return '';
    }

    const normalized = masterText.replace(/\r\n/g, '\n').trim();

    // Environment 1: Web Crypto API (Browser or modern Node.js)
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      try {
        const encoder = new TextEncoder();
        const data = encoder.encode(normalized);
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      } catch (err) {
        // Fallback to node crypto if subtle fails
      }
    }

    // Environment 2: Node.js crypto module (Test environment)
    if (typeof require !== 'undefined') {
      try {
        const nodeCrypto = require('crypto');
        return nodeCrypto.createHash('sha256').update(normalized, 'utf8').digest('hex');
      } catch (err) {
        console.error('Failed to compute hash with Node.js crypto:', err);
      }
    }

    throw new Error('No supported cryptographic SHA-256 implementation found.');
  }

  /**
   * Evaluates whether a proposal is stale by comparing its baseMasterHash
   * against the current Master content hash.
   * 
   * @param {string} proposalBaseHash - Hash recorded at proposal generation
   * @param {string} currentMasterText - Current content of the Master file
   * @returns {Promise<{ isStale: boolean, baseHash: string, currentHash: string }>}
   */
  async function validateProposalStaleness(proposalBaseHash, currentMasterText) {
    const currentHash = await computeMasterHash(currentMasterText);
    const isStale = !proposalBaseHash || !currentHash || (proposalBaseHash !== currentHash);
    return {
      isStale: isStale,
      baseHash: proposalBaseHash || '',
      currentHash: currentHash
    };
  }

  /**
   * Main Hybrid Reconciliation Coordinator.
   */
  class ReconciliationEngine {
    /**
     * @param {AIProvider} provider - Concrete AIProvider instance (defaults to MockAIProvider)
     */
    constructor(provider = null) {
      this.provider = provider || new MockAIProvider();
      this.currentProposals = [];
      this.lastResult = null;
    }

    /**
     * Sets or switches the active AI provider adapter.
     * @param {AIProvider} provider 
     */
    setProvider(provider) {
      if (!provider || !(provider instanceof AIProvider)) {
        throw new Error('ReconciliationEngine error: Provider must be an instance of AIProvider.');
      }
      this.provider = provider;
    }

    /**
     * Executes the hybrid reconciliation workflow:
     * 1. Computes deterministic baseMasterHash from normalized Master text
     * 2. Deterministic preparation & validation
     * 3. AI semantic reconciliation via provider
     * 4. Schema validation & safety boundary enforcement
     * 5. Packages proposal payload with baseMasterHash for persistence
     * 
     * @param {Object} input - { masterText: string, conversationTurns: Array, masterPath?: string }
     * @returns {Promise<Object>} Validated reconciliation result with baseMasterHash
     */
    async reconcile(input) {
      if (!input || typeof input !== 'object') {
        throw new Error('ReconciliationEngine error: Input must be an object with masterText and conversationTurns.');
      }

      // Step 1: Compute deterministic baseMasterHash
      const baseMasterHash = await computeMasterHash(input.masterText);
      const masterPath = typeof input.masterPath === 'string' ? input.masterPath : '';
      const sliceInfo = input.sliceInfo || {};
      const fromIndex = typeof sliceInfo.fromIndex === 'number' ? sliceInfo.fromIndex : 0;
      const toIndex = typeof sliceInfo.toIndex === 'number' ? sliceInfo.toIndex : (input.conversationTurns.length - 1);
      const totalTurns = typeof sliceInfo.totalTurns === 'number' ? sliceInfo.totalTurns : input.conversationTurns.length;
      const isIncremental = Boolean(sliceInfo.isIncremental);

      // Step 2: Deterministic Preparation with optional offset
      const preparedContext = prepareReconciliationContext(input.masterText, input.conversationTurns, {
        startIndex: fromIndex,
        isIncremental: isIncremental
      });

      // Step 3: AI Semantic Analysis
      let aiResult;
      try {
        aiResult = await this.provider.reconcile(preparedContext);
      } catch (err) {
        throw new Error(`AI Provider execution failed: ${err.message || err}`);
      }

      // Step 4: Schema Validation & Safety Boundary Enforcement
      if (!aiResult || typeof aiResult !== 'object') {
        throw new Error('ReconciliationEngine error: AI Provider returned an invalid non-object payload.');
      }

      const noChangeRequired = Boolean(aiResult.noChangeRequired);
      const rawProposals = Array.isArray(aiResult.proposals) ? aiResult.proposals : [];
      const summary = typeof aiResult.summary === 'string' ? aiResult.summary : '';

      const validatedProposals = [];

      if (!noChangeRequired) {
        for (let i = 0; i < rawProposals.length; i++) {
          const raw = rawProposals[i];
          if (!raw || typeof raw !== 'object') continue;

          const op = (raw.operation || 'MODIFY').toUpperCase();
          if (!['ADD', 'MODIFY', 'REMOVE'].includes(op)) {
            continue;
          }

          const targetSection = typeof raw.targetSection === 'string' && raw.targetSection.trim()
            ? raw.targetSection.trim()
            : '## General';

          const currentContent = typeof raw.currentContent === 'string' ? raw.currentContent.trim() : '';
          const proposedContent = typeof raw.proposedContent === 'string' ? raw.proposedContent.trim() : '';
          const reason = typeof raw.reason === 'string' && raw.reason.trim()
            ? raw.reason.trim()
            : 'Identified during semantic conversation reconciliation.';
          const evidence = typeof raw.evidence === 'string' ? raw.evidence.trim() : '';

          validatedProposals.push({
            id: raw.id || `prop_${i + 1}`,
            targetSection: targetSection,
            operation: op,
            currentContent: currentContent,
            proposedContent: proposedContent,
            reason: reason,
            evidence: evidence,
            reviewState: 'pending' // 'pending' | 'accepted' | 'rejected'
          });
        }
      }

      // Step 5: Package Proposal Result with baseMasterHash & evaluatedRange
      const result = {
        proposalId: `prop_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
        createdAt: new Date().toISOString(),
        baseMasterHash: baseMasterHash,
        masterPath: masterPath,
        success: true,
        noChangeRequired: noChangeRequired || validatedProposals.length === 0,
        summary: summary || (validatedProposals.length === 0 ? 'No Master Update Required.' : `Proposed ${validatedProposals.length} change(s).`),
        proposals: validatedProposals,
        evaluatedRange: {
          fromIndex: fromIndex,
          toIndex: toIndex,
          totalTurns: totalTurns,
          isIncremental: isIncremental,
          evaluatedFully: true // Indicates range was completely and successfully evaluated
        }
      };

      this.currentProposals = validatedProposals;
      this.lastResult = result;

      return result;
    }

    /**
     * Updates in-memory review state for a specific proposal.
     * Enforces Stale Proposal Protection if currentMasterText is supplied.
     * Note: Master file remains strictly read-only.
     * 
     * @param {string} proposalId 
     * @param {'accepted'|'rejected'|'pending'} newState 
     * @param {string} [currentMasterText] - Current content of Master to check staleness
     */
    async setProposalReviewState(proposalId, newState, currentMasterText = null) {
      if (!['accepted', 'rejected', 'pending'].includes(newState)) {
        throw new Error(`Invalid review state: "${newState}". Must be 'accepted', 'rejected', or 'pending'.`);
      }

      const proposal = this.currentProposals.find(p => p.id === proposalId);
      if (!proposal) {
        throw new Error(`Proposal with ID "${proposalId}" not found in current proposals.`);
      }

      // Stale Protection: If currentMasterText is provided and user is attempting to Accept
      if (currentMasterText !== null && typeof currentMasterText === 'string') {
        const baseHash = this.lastResult?.baseMasterHash || '';
        const staleness = await validateProposalStaleness(baseHash, currentMasterText);
        if (staleness.isStale && newState === 'accepted') {
          throw new Error('Cannot accept stale proposal: Master has been modified since proposal generation. Please reconcile again.');
        }
      }

      proposal.reviewState = newState;
      return proposal;
    }

    /**
     * Serializes active proposal state for browser local storage persistence.
     * @returns {Object|null}
     */
    serializeProposalData() {
      if (!this.lastResult) return null;
      return {
        proposalId: this.lastResult.proposalId,
        createdAt: this.lastResult.createdAt,
        baseMasterHash: this.lastResult.baseMasterHash,
        masterPath: this.lastResult.masterPath,
        noChangeRequired: this.lastResult.noChangeRequired,
        summary: this.lastResult.summary,
        proposals: this.currentProposals,
        evaluatedRange: this.lastResult.evaluatedRange || null
      };
    }

    /**
     * Deserializes and restores proposal state from browser local storage.
     * @param {Object} data 
     */
    deserializeProposalData(data) {
      if (!data || typeof data !== 'object') {
        this.currentProposals = [];
        this.lastResult = null;
        return;
      }

      this.currentProposals = Array.isArray(data.proposals) ? data.proposals : [];
      this.lastResult = {
        proposalId: data.proposalId || '',
        createdAt: data.createdAt || '',
        baseMasterHash: data.baseMasterHash || '',
        masterPath: data.masterPath || '',
        noChangeRequired: Boolean(data.noChangeRequired),
        summary: data.summary || '',
        proposals: this.currentProposals,
        evaluatedRange: data.evaluatedRange || null
      };
    }

    /**
     * Retrieves all current in-memory proposals.
     */
    getProposals() {
      return this.currentProposals;
    }

    /**
     * Retrieves last result object.
     */
    getLastResult() {
      return this.lastResult;
    }
  }

  // Export for Node.js and Browser environments
  const exportsObj = {
    ReconciliationEngine,
    computeMasterHash,
    validateProposalStaleness
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exportsObj;
  } else if (typeof window !== 'undefined') {
    window.LocalAIReconciler = exportsObj;
  }
})();
