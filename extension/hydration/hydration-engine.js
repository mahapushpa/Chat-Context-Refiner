/**
 * Local AI Project Context Manager - Context Hydration Engine
 * Milestone 7: Prepare Accepted Master as Usable Context for New AI Sessions
 */

'use strict';

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    // Node.js / CommonJS
    module.exports = factory();
  } else {
    // Browser Global
    root.LocalAIHydrationEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {

  /**
   * Normalizes line endings from CRLF (\r\n) to LF (\n).
   * @param {string} text - Raw text input.
   * @returns {string} Text with normalized line endings.
   */
  function normalizeLineEndings(text) {
    if (typeof text !== 'string') return '';
    return text.replace(/\r\n/g, '\n');
  }

  /**
   * Extracts project title from the first Markdown level 1 heading (# Title).
   * Falls back to provided filename (without .md) or "Project Master".
   * @param {string} masterText - Markdown master content.
   * @param {string} [fallbackFilename] - Optional filename fallback.
   * @returns {string} Extracted or fallback project title.
   */
  function extractProjectTitle(masterText, fallbackFilename) {
    if (typeof masterText === 'string') {
      const match = masterText.match(/^#\s+(.+)$/m);
      if (match && match[1] && match[1].trim()) {
        return match[1].trim();
      }
    }

    if (typeof fallbackFilename === 'string' && fallbackFilename.trim()) {
      const cleanName = fallbackFilename.trim().replace(/\.md$/i, '');
      if (cleanName) return cleanName;
    }

    return 'Project Master';
  }

  /**
   * Computes informational stats (characters, words, lines, estimated tokens).
   * Note: Stats are informational only and do not restrict hydration.
   * @param {string} text - Formatted context text.
   * @returns {{charCount: number, wordCount: number, lineCount: number, estimatedTokens: number}}
   */
  function computeInformationalStats(text) {
    if (typeof text !== 'string' || text.length === 0) {
      return {
        charCount: 0,
        wordCount: 0,
        lineCount: 0,
        estimatedTokens: 0
      };
    }

    const normalized = normalizeLineEndings(text);
    const charCount = normalized.length;
    const lineCount = normalized.split('\n').length;
    
    // Word count via whitespace splitting
    const trimmed = normalized.trim();
    const words = trimmed ? trimmed.split(/\s+/) : [];
    const wordCount = words.length;

    // Standard rule of thumb: ~4 characters per token in English / technical text
    const estimatedTokens = Math.ceil(charCount / 4);

    return {
      charCount,
      wordCount,
      lineCount,
      estimatedTokens
    };
  }

  /**
   * Formats the authoritative Master content into a clean, prompt-safe hydration package.
   * Preserves Master content verbatim (normalizing only line endings).
   * Does NOT include artificial conversational prompt instructions in footer.
   * 
   * @param {string} masterText - Raw Master Markdown content from live disk read.
   * @param {object} [options] - Options containing filename or path.
   * @param {string} [options.filename] - Base filename of the Master file.
   * @param {string} [options.path] - Full path to the Master file.
   * @returns {{formattedContext: string, title: string, stats: object, masterStats: object}}
   */
  function formatHydrationPayload(masterText, options = {}) {
    if (typeof masterText !== 'string') {
      throw new Error('Master content must be a string');
    }

    const normalizedMaster = normalizeLineEndings(masterText);
    const fallbackName = options.filename || (options.path ? options.path.split(/[/\\]/).pop() : null);
    const title = extractProjectTitle(normalizedMaster, fallbackName);

    // Prompt-safe context framing header
    const header = `# Local Project Context: ${title}\n\nThe following is the authoritative local Project Master containing current requirements, constraints, accepted decisions, and specifications for this project:\n\n---\n`;
    const footer = `\n---`;

    const formattedContext = `${header}${normalizedMaster}${footer}`;
    const stats = computeInformationalStats(formattedContext);

    return {
      formattedContext,
      title,
      stats,
      masterStats: computeInformationalStats(normalizedMaster)
    };
  }

  return {
    normalizeLineEndings,
    extractProjectTitle,
    computeInformationalStats,
    formatHydrationPayload
  };
});

