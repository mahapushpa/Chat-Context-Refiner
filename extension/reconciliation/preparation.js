/**
 * Local AI Project Context Manager - Deterministic Preparation Layer
 * Milestone 4: Hybrid Reconciliation Engine
 */

'use strict';

(function () {
  /**
   * System instructions defining the Compress-and-Replace rules,
   * decision boundaries, and structured JSON output format.
   */
  const SYSTEM_RECONCILIATION_PROMPT = `You are the Semantic Reconciliation Engine for the Local AI Project Context Manager.
Your role is to compare the provided current Project Master with the recent AI conversation and identify meaningful project knowledge changes.

Core Principles:
1. The conversation is a messy working space. The Project Master is the authoritative current project state.
2. Only ACCEPTED, EXPLICIT user decisions become project truth.
3. Brainstorming, tentative questions, speculative discussions, and rejected suggestions MUST NOT become proposed changes.
4. If an assistant made a suggestion that the user rejected (e.g. "No, let's not do that", "Let's stick with X"), do NOT propose the rejected suggestion.
5. If new information supersedes older information in the Master, propose a MODIFY or REMOVE operation to keep the Master clean (Compress-and-Replace).
6. If the conversation contains only repeated explanations, chit-chat, or unconfirmed questions, report that no Master update is required.

Output Schema:
Return ONLY a valid JSON object matching this exact structure:
{
  "noChangeRequired": boolean,
  "summary": "Short explanation of findings",
  "proposals": [
    {
      "id": "prop_1",
      "targetSection": "Heading of target section, e.g. '2. Requirements' or '5. Accepted Decisions'",
      "operation": "ADD" | "MODIFY" | "REMOVE",
      "currentContent": "Existing relevant text in Master (empty string if ADD)",
      "proposedContent": "New or updated text to place in Master (empty string if REMOVE)",
      "reason": "Concise rationale explaining why this change is needed",
      "evidence": "Exact or summarized user quote/turn demonstrating the explicit decision"
    }
  ]
}`;

  /**
   * Validates and prepares the deterministic context package for AI semantic reconciliation.
   * 
   * @param {string} masterText - Raw content of the current Markdown Master
   * @param {Array<{role: string, content: string}>} conversationTurns - Extracted conversation turns
   * @param {Object} [options] - Optional configuration (e.g. startIndex offset)
   * @returns {Object} Prepared bounded context package
   */
  function prepareReconciliationContext(masterText, conversationTurns, options = {}) {
    if (typeof masterText !== 'string' || masterText.trim().length === 0) {
      throw new Error('Deterministic preparation error: Master text must be a non-empty string.');
    }

    if (!Array.isArray(conversationTurns) || conversationTurns.length === 0) {
      throw new Error('Deterministic preparation error: Conversation turns must be a non-empty array.');
    }

    const startIndex = typeof options?.startIndex === 'number' ? options.startIndex : 0;

    // 1. Normalize Master text (CRLF -> LF, trim end)
    const normalizedMaster = masterText
      .replace(/\r\n/g, '\n')
      .trim();

    // 2. Normalize and sanitize conversation turns
    const normalizedTurns = conversationTurns.map((turn, index) => {
      const role = (turn.role || 'user').toLowerCase() === 'assistant' ? 'assistant' : 'user';
      const content = typeof turn.content === 'string' ? turn.content.replace(/\r\n/g, '\n').trim() : '';
      return {
        turnIndex: startIndex + index,
        role: role,
        content: content
      };
    }).filter(turn => turn.content.length > 0);

    if (normalizedTurns.length === 0) {
      throw new Error('Deterministic preparation error: No valid message content found in conversation turns.');
    }

    // 3. Format user payload presenting Master and Conversation clearly
    let turnsFormatted = '';
    for (const turn of normalizedTurns) {
      const roleLabel = turn.role === 'user' ? 'USER' : 'ASSISTANT';
      turnsFormatted += `[Turn ${turn.turnIndex} - ${roleLabel}]:\n${turn.content}\n\n`;
    }

    const isIncremental = Boolean(options && options.isIncremental);
    const turnsHeading = isIncremental 
      ? `=== RECENT CONVERSATION TURNS (Incremental from Turn ${startIndex}) ===`
      : `=== RECENT CONVERSATION TURNS ===`;

    const userPayload = `=== CURRENT PROJECT MASTER ===\n${normalizedMaster}\n\n${turnsHeading}\n${turnsFormatted}\n\nAnalyze the conversation against the Master. Determine if any explicit project decisions were made that require updating the Master. Return structured JSON matching the required schema.`;

    return {
      systemPrompt: SYSTEM_RECONCILIATION_PROMPT,
      userPayload: userPayload,
      masterText: normalizedMaster,
      conversationTurns: normalizedTurns,
      isIncremental: isIncremental,
      startIndex: startIndex
    };
  }

  // Export for Node.js and Browser environments
  const exportsObj = {
    SYSTEM_RECONCILIATION_PROMPT,
    prepareReconciliationContext
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exportsObj;
  } else if (typeof window !== 'undefined') {
    window.LocalAIPreparation = exportsObj;
  }
})();

