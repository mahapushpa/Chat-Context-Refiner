/**
 * Local AI Project Context Manager - AI Provider Abstraction Boundary
 * Milestone 4: Hybrid Reconciliation Engine
 */

'use strict';

(function () {
  /**
   * Abstract Base Class for AI Providers.
   * Isolates semantic AI execution from the core reconciliation workflow.
   */
  class AIProvider {
    constructor(name = 'AbstractProvider') {
      this.name = name;
    }

    /**
     * Executes semantic reconciliation against the prepared context package.
     * 
     * @param {Object} context - { systemPrompt, userPayload, masterText, conversationTurns }
     * @returns {Promise<{ noChangeRequired: boolean, summary: string, proposals: Array<Object> }>}
     */
    async reconcile(context) {
      throw new Error(`AIProvider [${this.name}] must implement reconcile(context)`);
    }
  }

  /**
   * Helper: Extract clean sentence following a trigger pattern without truncating on decimal numbers (e.g. 1.3, 3.45).
   * A period only terminates the sentence if it is not followed by a digit.
   */
  function extractDeclarativeClause(text, triggerPattern) {
    const match = text.match(triggerPattern);
    if (!match) return null;
    const startIndex = match.index + match[0].length;
    const remaining = text.slice(startIndex).trim();

    // Find sentence end: period followed by non-digit or end-of-string, or newline
    const sentenceEndMatch = remaining.match(/(?:\.(?!\d)(?:\s+|$)|[\r\n]|$)/);
    let sentence = sentenceEndMatch ? remaining.slice(0, sentenceEndMatch.index).trim() : remaining.trim();

    sentence = sentence.replace(/[\.\s]+$/, '');
    return sentence;
  }

  /**
   * Helper: Normalize insignificant whitespace for duplicate comparison.
   * Collapses all consecutive whitespace sequences (\r, \n, \t, spaces) to a single space, and trims.
   * Preserves decimal numbers and version strings intact.
   */
  function normalizeWhitespaceForComparison(text) {
    if (typeof text !== 'string') return '';
    return text.replace(/\s+/g, ' ').trim();
  }

  /**
   * Helper: Checks if targetText contains candidateClause, ignoring insignificant whitespace differences.
   */
  function containsClauseNormalized(targetText, candidateClause) {
    if (!targetText || !candidateClause) return false;
    const normTarget = normalizeWhitespaceForComparison(targetText);
    const normCandidate = normalizeWhitespaceForComparison(candidateClause);
    return normTarget.includes(normCandidate);
  }

  /**
   * Mock AI Provider for automated offline testing and predictable semantic evaluation.
   * Performs semantic analysis of user/assistant turns according to Compress-and-Replace rules.
   */
  class MockAIProvider extends AIProvider {
    constructor(options = {}) {
      super('MockAIProvider');
      this.customHandler = options.customHandler || null;
    }

    setCustomHandler(handlerFn) {
      this.customHandler = handlerFn;
    }

    async reconcile(context) {
      if (typeof this.customHandler === 'function') {
        return this.customHandler(context);
      }

      const turns = context.conversationTurns || [];
      const masterText = context.masterText || '';

      const userTurns = turns.filter(t => t.role === 'user');
      const allText = turns.map(t => t.content).join('\n\n');
      const userText = userTurns.map(t => t.content).join('\n\n');

      const proposals = [];

      // 1. Analyze for Explicit Rejections / Discarded Suggestions
      const hasRejection = /no,|don't|do not|reject|stick with|not use/i.test(userText);
      const isTentativeOnly = /what if|maybe|could we|wondering|how about|\?/i.test(userText) && 
                              !/we decided|let's lock|let's make|accepted|confirm|replace|new requirement|let's formally agree|formally agreed|locked decision/i.test(userText);

      if (isTentativeOnly) {
        return {
          noChangeRequired: true,
          summary: 'Conversation contains only exploratory questions or tentative discussions. No explicit project decisions were accepted.',
          proposals: []
        };
      }

      // 2. Iterate through user turns to detect declarative project statements
      for (const turn of userTurns) {
        const turnContent = turn.content;

        // Skip turns that are pure rejections without a replacement or explicit decision
        if (/no,|reject|don't use|not use/i.test(turnContent) && !/replace.*with|we decided|formally agree|let's agree/i.test(turnContent)) {
          continue;
        }

        // --- SECTION 2: Requirements ---
        // Scenario 2A: Replaced / Modified Requirement
        if (/replace.*old sync mechanism|lock native host.*requirement|replace.*old API sync/i.test(turnContent)) {
          if (masterText.includes('Old API sync mechanism')) {
            proposals.push({
              id: `prop_${proposals.length + 1}`,
              targetSection: '## 2. Requirements',
              operation: 'MODIFY',
              currentContent: '- Requirement 2: Old API sync mechanism.',
              proposedContent: '- Requirement 2: Native host securely validates and reads the selected markdown file.',
              reason: 'User explicitly replaced the old API sync mechanism with Native Messaging Host read requirement.',
              evidence: turnContent
            });
            continue;
          }
        }

        // Scenario 2B: Explicit Requirement Declaration
        const reqMatch = turnContent.match(/(?:let's formally agree on|let's agree on|formally agreed on|we agreed on|we decided on|accepted decision|locked decision|new requirement|let's record)?\s*(requirement\s*\d*[:\-]?\s*[^.\n]+(?:\.(?!\d)[^.\n]*)*)/i);
        if (reqMatch && /requirement/i.test(turnContent)) {
          const rawClause = extractDeclarativeClause(turnContent, /(?:let's formally agree on|let's agree on|formally agreed on|we agreed on|we decided on|accepted decision|locked decision|new requirement|let's record)[:\s]*/i) || reqMatch[1];
          let cleanClause = rawClause.trim();
          if (!cleanClause.toLowerCase().startsWith('requirement')) {
            const reqHeader = turnContent.match(/(requirement\s*\d*[:\-]?\s*)/i);
            if (reqHeader) {
              cleanClause = `${reqHeader[1].trim()} ${cleanClause}`;
            }
          }

          const formattedContent = `- ${cleanClause}.`;
          if (!containsClauseNormalized(masterText, cleanClause) && !proposals.some(p => containsClauseNormalized(p.proposedContent, cleanClause))) {
            proposals.push({
              id: `prop_${proposals.length + 1}`,
              targetSection: '## 2. Requirements',
              operation: 'ADD',
              currentContent: '',
              proposedContent: formattedContent,
              reason: 'Explicit project requirement established by user.',
              evidence: turnContent
            });
            continue;
          }
        }

        // --- SECTION 3: Constraints ---
        if (/constraint|must cap.*1mb|limit.*1mb|strict file size/i.test(turnContent)) {
          const rawClause = extractDeclarativeClause(turnContent, /(?:let's also add|we established a|new constraint|constraint\s*\d*[:\-]?|let's agree on|formally agreed on)[:\s]*/i) || 'Master file size is strictly capped at 1MB (1,048,576 bytes)';
          let cleanClause = rawClause.trim();

          let formattedContent = '';
          if (/constraint\s*\d+/i.test(turnContent)) {
            const constrHeader = turnContent.match(/(constraint\s*\d*[:\-]?\s*)/i);
            if (constrHeader && !cleanClause.toLowerCase().startsWith('constraint')) {
              cleanClause = `${constrHeader[1].trim()} ${cleanClause}`;
            }
            formattedContent = `- ${cleanClause}.`;
          } else if (/must cap.*1mb|limit.*1mb|strict file size/i.test(turnContent)) {
            formattedContent = '- Master file size is strictly capped at 1MB (1,048,576 bytes).';
          } else {
            formattedContent = `- ${cleanClause}.`;
          }

          if (!masterText.includes('1MB (1,048,576 bytes)') && !containsClauseNormalized(masterText, cleanClause) && !proposals.some(p => containsClauseNormalized(p.proposedContent, cleanClause))) {
            proposals.push({
              id: `prop_${proposals.length + 1}`,
              targetSection: '## 3. Constraints',
              operation: 'ADD',
              currentContent: '',
              proposedContent: formattedContent,
              reason: 'Explicit new project constraint established during discussion.',
              evidence: turnContent
            });
            continue;
          }
        }

        // --- SECTION 4: Current Technical Specifications ---
        // Scenario 4A: Removal of obsolete item (REMOVE)
        if (/remove.*from active master|obsolete.*remove|superseded/i.test(turnContent)) {
          if (masterText.includes('Temporary debug logging')) {
            proposals.push({
              id: `prop_${proposals.length + 1}`,
              targetSection: '## 4. Current Technical Specifications',
              operation: 'REMOVE',
              currentContent: '- Temporary debug logging enabled on all ports.',
              proposedContent: '',
              reason: 'Temporary debugging specification is obsolete and explicitly removed to keep active Master clean.',
              evidence: turnContent
            });
            continue;
          }
        }

        // Scenario 4B: Explicit Specification Addition
        if (/specification|selected specification|stdio framing/i.test(turnContent) && !/requirement|constraint/i.test(turnContent)) {
          let cleanClause = extractDeclarativeClause(turnContent, /(?:let's make|let's add|new specification|specification\s*\d*[:\-]?|specification)[:\s]*/i) || 'Stdio framing with 32-bit LE length prefix';
          cleanClause = cleanClause.replace(/\s+the selected specification$/i, '').trim();

          let formattedContent = '';
          if (/specification\s*\d+/i.test(turnContent)) {
            const specHeader = turnContent.match(/(specification\s*\d*[:\-]?\s*)/i);
            if (specHeader && !cleanClause.toLowerCase().startsWith('specification')) {
              cleanClause = `${specHeader[1].trim()} ${cleanClause}`;
            }
            formattedContent = `- ${cleanClause}.`;
          } else {
            formattedContent = `- ${cleanClause}.`;
          }

          if (!containsClauseNormalized(masterText, cleanClause) && !proposals.some(p => containsClauseNormalized(p.proposedContent, cleanClause))) {
            proposals.push({
              id: `prop_${proposals.length + 1}`,
              targetSection: '## 4. Current Technical Specifications',
              operation: 'ADD',
              currentContent: '',
              proposedContent: formattedContent,
              reason: 'Explicit technical specification recorded by user.',
              evidence: turnContent
            });
            continue;
          }
        }

        // --- SECTION 6: Open Items ---
        if (/open item/i.test(turnContent)) {
          let cleanClause = extractDeclarativeClause(turnContent, /(?:let's add|new open item|open item\s*\d*[:\-]?|open item)[:\s]*/i) || turnContent;
          const openHeader = turnContent.match(/(open item\s*\d*[:\-]?\s*)/i);
          if (openHeader && !cleanClause.toLowerCase().startsWith('open item')) {
            cleanClause = `${openHeader[1].trim()} ${cleanClause}`;
          }
          const formattedContent = `- ${cleanClause}.`;
          if (!containsClauseNormalized(masterText, cleanClause) && !proposals.some(p => containsClauseNormalized(p.proposedContent, cleanClause))) {
            proposals.push({
              id: `prop_${proposals.length + 1}`,
              targetSection: '## 6. Open Items',
              operation: 'ADD',
              currentContent: '',
              proposedContent: formattedContent,
              reason: 'Explicit open item tracked by user.',
              evidence: turnContent
            });
            continue;
          }
        }

        // --- SECTION 5: Accepted Decisions ---
        if (/decided to use|we decided on|we decided to|locked decision|accepted decision|we agreed on|formally agreed on|let's agree on|decision:/i.test(turnContent)) {
          let cleanClause = extractDeclarativeClause(turnContent, /(?:decided to use|we decided on|we decided to|locked decision|accepted decision|we agreed on|formally agreed on|let's agree on|decision)[:\s]*/i) || 'New architecture decision accepted';
          cleanClause = cleanClause.replace(/\s+the selected specification$/i, '').trim();

          // Check if clause starts with a date like YYYY-MM-DD:
          let formattedContent = '';
          if (/^\d{4}-\d{2}-\d{2}:/i.test(cleanClause)) {
            formattedContent = `- ${cleanClause}.`;
          } else {
            formattedContent = `- ${new Date().toISOString().split('T')[0]}: ${cleanClause}.`;
          }

          // Avoid adding if already rejected or in Master
          const isExcluded = hasRejection && /reject/i.test(turnContent);
          if (!isExcluded && !containsClauseNormalized(masterText, cleanClause) && !proposals.some(p => containsClauseNormalized(p.proposedContent, cleanClause))) {
            proposals.push({
              id: `prop_${proposals.length + 1}`,
              targetSection: '## 5. Accepted Decisions',
              operation: 'ADD',
              currentContent: '',
              proposedContent: formattedContent,
              reason: 'Explicit architecture decision recorded by user.',
              evidence: turnContent
            });
            continue;
          }
        }

        // --- SECTION 7: Implementation References ---
        if (/implementation reference|reference:|repo link|repository reference/i.test(turnContent) && !/requirement|constraint|specification|decision/i.test(turnContent)) {
          let cleanClause = extractDeclarativeClause(turnContent, /(?:let's add|new implementation reference|implementation reference\s*\d*[:\-]?|reference)[:\s]*/i) || turnContent;
          const refHeader = turnContent.match(/(implementation reference\s*\d*[:\-]?\s*)/i);
          if (refHeader && !cleanClause.toLowerCase().startsWith('implementation reference')) {
            cleanClause = `${refHeader[1].trim()} ${cleanClause}`;
          }
          const formattedContent = `- ${cleanClause}.`;
          if (!containsClauseNormalized(masterText, cleanClause) && !proposals.some(p => containsClauseNormalized(p.proposedContent, cleanClause))) {
            proposals.push({
              id: `prop_${proposals.length + 1}`,
              targetSection: '## 7. Implementation References',
              operation: 'ADD',
              currentContent: '',
              proposedContent: formattedContent,
              reason: 'Implementation reference tracked by user.',
              evidence: turnContent
            });
            continue;
          }
        }

        // --- SECTION 9: Uncategorized / Other ---
        if (/uncategorized|general note|project note|miscellaneous|other note|general notice|unclassified/i.test(turnContent) && !/requirement|constraint|specification|decision|open item/i.test(turnContent)) {
          let cleanClause = extractDeclarativeClause(turnContent, /(?:let's record|let's add|new note|general note|project note|uncategorized\s*\d*[:\-]?|note|uncategorized)[:\s]*/i) || turnContent;
          const uncategorizedHeader = turnContent.match(/(uncategorized\s*\d*[:\-]?\s*)/i);
          if (uncategorizedHeader && !cleanClause.toLowerCase().startsWith('uncategorized')) {
            cleanClause = `${uncategorizedHeader[1].trim()} ${cleanClause}`;
          }
          const formattedContent = `- ${cleanClause}.`;
          if (!containsClauseNormalized(masterText, cleanClause) && !proposals.some(p => containsClauseNormalized(p.proposedContent, cleanClause))) {
            proposals.push({
              id: `prop_${proposals.length + 1}`,
              targetSection: '## 9. Uncategorized / Other',
              operation: 'ADD',
              currentContent: '',
              proposedContent: formattedContent,
              reason: 'Meaningful project information that does not fit into standard structured sections.',
              evidence: turnContent
            });
            continue;
          }
        }
      }

      if (proposals.length === 0) {
        return {
          noChangeRequired: true,
          summary: 'No explicit, accepted project changes detected that differ from current Master.',
          proposals: []
        };
      }

      return {
        noChangeRequired: false,
        summary: `Identified ${proposals.length} meaningful project context change(s).`,
        proposals: proposals
      };
    }
  }

  /**
   * Generic OpenAI-compatible API Provider (Fetch-based).
   * Works with OpenAI, OpenRouter, Groq, Ollama, LM Studio, or local servers.
   * Never stores credentials in Master files or project JSON.
   */
  class GenericAPIProvider extends AIProvider {
    constructor(config = {}) {
      super('GenericAPIProvider');
      this.endpoint = config.endpoint || 'https://api.openai.com/v1/chat/completions';
      this.model = config.model || 'gpt-4o-mini';
      this.apiKey = config.apiKey || '';
    }

    async reconcile(context) {
      if (!this.apiKey && !this.endpoint.includes('localhost') && !this.endpoint.includes('127.0.0.1')) {
        throw new Error('GenericAPIProvider error: API key is required for non-local endpoints.');
      }

      const headers = { 'Content-Type': 'application/json' };
      if (this.apiKey) {
        headers['Authorization'] = `Bearer ${this.apiKey}`;
      }

      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({
          model: this.model,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: context.systemPrompt },
            { role: 'user', content: context.userPayload }
          ],
          temperature: 0.1
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Generic API error [${response.status}]: ${errText}`);
      }

      const data = await response.json();
      const rawContent = data.choices?.[0]?.message?.content;
      if (!rawContent) {
        throw new Error('Generic API returned empty response payload.');
      }

      return JSON.parse(rawContent);
    }
  }

  /**
   * Google Gemini API Provider (REST API).
   * Minimal, isolated adapter for Google Gemini models.
   * Never stores credentials in Master files or project JSON.
   */
  class GeminiAPIProvider extends AIProvider {
    constructor(config = {}) {
      super('GeminiAPIProvider');
      this.apiKey = config.apiKey || '';
      this.model = config.model || 'gemini-1.5-flash';
    }

    async reconcile(context) {
      if (!this.apiKey) {
        throw new Error('GeminiAPIProvider error: API key is required.');
      }

      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent?key=${encodeURIComponent(this.apiKey)}`;

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: `${context.systemPrompt}\n\n${context.userPayload}` }]
            }
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.1
          }
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Gemini API error [${response.status}]: ${errText}`);
      }

      const data = await response.json();
      const rawContent = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawContent) {
        throw new Error('Gemini API returned empty response payload.');
      }

      return JSON.parse(rawContent);
    }
  }

  // Export for Node.js and Browser environments
  const exportsObj = {
    AIProvider,
    MockAIProvider,
    GenericAPIProvider,
    GeminiAPIProvider
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exportsObj;
  } else if (typeof window !== 'undefined') {
    window.LocalAIProviderBoundary = exportsObj;
  }
})();
