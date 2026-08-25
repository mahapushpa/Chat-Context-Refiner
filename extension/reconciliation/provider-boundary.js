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
                              !/we decided|let's lock|let's make|accepted|confirm|replace|new requirement/i.test(userText);

      if (isTentativeOnly) {
        return {
          noChangeRequired: true,
          summary: 'Conversation contains only exploratory questions or tentative discussions. No explicit project decisions were accepted.',
          proposals: []
        };
      }

      // 2. Detect Explicit Requirement / Decision Updates
      // Scenario A: Modified Requirement / Replaced Specification (A -> B)
      if (/replace|lock.*as the requirement|make.*requirement|native host.*read/i.test(userText) && !hasRejection) {
        if (/native host.*read/i.test(userText) && masterText.includes('Old API sync mechanism')) {
          proposals.push({
            id: `prop_${proposals.length + 1}`,
            targetSection: '## 2. Requirements',
            operation: 'MODIFY',
            currentContent: '- Requirement 2: Old API sync mechanism.',
            proposedContent: '- Requirement 2: Native host securely validates and reads the selected markdown file.',
            reason: 'User explicitly replaced the old API sync mechanism with Native Messaging Host read requirement.',
            evidence: userTurns.find(t => /native host|requirement/i.test(t.content))?.content || 'User locked Native Host requirement.'
          });
        }
      }

      // Scenario B: New Explicit Constraint or Requirement (ADD)
      if (/new constraint|must cap.*1mb|limit.*1mb|strict file size/i.test(userText)) {
        if (!masterText.includes('1MB') && !masterText.includes('1,048,576 bytes')) {
          proposals.push({
            id: `prop_${proposals.length + 1}`,
            targetSection: '## 3. Constraints',
            operation: 'ADD',
            currentContent: '',
            proposedContent: '- Master file size is strictly capped at 1MB (1,048,576 bytes).',
            reason: 'Explicit new project constraint established during discussion.',
            evidence: userTurns.find(t => /1mb|constraint/i.test(t.content))?.content || 'User established 1MB constraint.'
          });
        }
      }

      // Scenario C: Explicit Decision / Specification (ADD / MODIFY)
      if (/decided to use|locked decision|accepted decision|we agreed on|let's make.*specification/i.test(userText)) {
        const decisionMatch = userText.match(/(?:decided to use|locked decision|accepted decision|we agreed on|let's make)\s+([^.\n]+)/i);
        const rawDecision = decisionMatch ? decisionMatch[1].trim() : 'New architecture approach accepted.';
        const cleanDecision = rawDecision.replace(/\s+the selected specification$/i, '');

        if (!hasRejection || !userText.toLowerCase().includes(`reject ${cleanDecision.toLowerCase()}`)) {
          proposals.push({
            id: `prop_${proposals.length + 1}`,
            targetSection: '## 5. Accepted Decisions',
            operation: 'ADD',
            currentContent: '',
            proposedContent: `- ${new Date().toISOString().split('T')[0]}: ${cleanDecision}.`,
            reason: 'Explicit architecture decision recorded by user.',
            evidence: userTurns.find(t => /decided|locked|accepted|agreed|make/i.test(t.content))?.content || 'User decision.'
          });
        }
      }

      // Scenario D: Superseded / Obsolete item removal (REMOVE)
      if (/remove.*from active master|obsolete.*remove|superseded/i.test(userText)) {
        if (masterText.includes('Temporary debug logging')) {
          proposals.push({
            id: `prop_${proposals.length + 1}`,
            targetSection: '## 4. Current Technical Specifications',
            operation: 'REMOVE',
            currentContent: '- Temporary debug logging enabled on all ports.',
            proposedContent: '',
            reason: 'Temporary debugging specification is obsolete and explicitly removed to keep active Master clean.',
            evidence: userTurns.find(t => /remove|obsolete/i.test(t.content))?.content || 'User requested removal.'
          });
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
