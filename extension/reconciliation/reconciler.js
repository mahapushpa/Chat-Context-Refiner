/**
 * Local AI Project Context Manager - Hybrid Reconciliation Engine
 * Milestone 4: Semantic Reconciliation Coordinator & Safety Boundary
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
     * 1. Deterministic preparation & validation
     * 2. AI semantic reconciliation via provider
     * 3. Schema validation & safety boundary enforcement
     * 4. In-memory proposal packaging
     * 
     * @param {Object} input - { masterText: string, conversationTurns: Array }
     * @returns {Promise<Object>} Validated reconciliation result
     */
    async reconcile(input) {
      if (!input || typeof input !== 'object') {
        throw new Error('ReconciliationEngine error: Input must be an object with masterText and conversationTurns.');
      }

      // Step 1: Deterministic Preparation
      const preparedContext = prepareReconciliationContext(input.masterText, input.conversationTurns);

      // Step 2: AI Semantic Analysis
      let aiResult;
      try {
        aiResult = await this.provider.reconcile(preparedContext);
      } catch (err) {
        throw new Error(`AI Provider execution failed: ${err.message || err}`);
      }

      // Step 3: Schema Validation & Safety Boundary Enforcement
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
            reviewState: 'pending' // In-memory state: 'pending' | 'accepted' | 'rejected'
          });
        }
      }

      // Step 4: Package In-Memory State
      const result = {
        success: true,
        noChangeRequired: noChangeRequired || validatedProposals.length === 0,
        summary: summary || (validatedProposals.length === 0 ? 'No Master Update Required.' : `Proposed ${validatedProposals.length} change(s).`),
        proposals: validatedProposals,
        timestamp: new Date().toISOString()
      };

      this.currentProposals = validatedProposals;
      this.lastResult = result;

      return result;
    }

    /**
     * Updates in-memory review state for a specific proposal.
     * Note: Master file remains strictly read-only.
     * 
     * @param {string} proposalId 
     * @param {'accepted'|'rejected'|'pending'} newState 
     */
    setProposalReviewState(proposalId, newState) {
      if (!['accepted', 'rejected', 'pending'].includes(newState)) {
        throw new Error(`Invalid review state: "${newState}". Must be 'accepted', 'rejected', or 'pending'.`);
      }

      const proposal = this.currentProposals.find(p => p.id === proposalId);
      if (!proposal) {
        throw new Error(`Proposal with ID "${proposalId}" not found in current proposals.`);
      }

      proposal.reviewState = newState;
      return proposal;
    }

    /**
     * Retrieves all current in-memory proposals.
     */
    getProposals() {
      return this.currentProposals;
    }
  }

  // Export for Node.js and Browser environments
  const exportsObj = {
    ReconciliationEngine
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exportsObj;
  } else if (typeof window !== 'undefined') {
    window.LocalAIReconciler = exportsObj;
  }
})();

