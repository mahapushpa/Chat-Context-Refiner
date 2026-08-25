/**
 * Local AI Project Context Manager - Content Extractor
 * Milestone 3: Current Open ChatGPT Conversation Acquisition
 */

'use strict';

(function () {
  /**
   * Converts a DOM node into clean, structured Markdown text.
   * Strips UI noise, buttons, SVGs, and preserves code blocks, lists, headings, and paragraphs.
   */
  function domToMarkdown(node) {
    if (!node) return '';

    // Element node
    if (node.nodeType === 1) {
      const tag = node.tagName.toLowerCase();

      // 1. Filter out interactive UI controls and non-content tags
      if (['button', 'svg', 'form', 'script', 'style', 'noscript', 'canvas', 'video', 'audio'].includes(tag)) {
        return '';
      }

      // Filter out copy/action controls and feedback toolbars by attributes/classes
      if (node.hasAttribute('aria-label')) {
        const aria = node.getAttribute('aria-label');
        if (/copy|regenerate|read aloud|thumbs|more actions|edit prompt/i.test(aria)) {
          return '';
        }
      }

      if (node.classList && (
        node.classList.contains('sr-only') ||
        node.getAttribute('data-testid') === 'conversation-turn-action-bar' ||
        node.getAttribute('data-testid')?.endsWith('-button')
      )) {
        return '';
      }

      // Filter narrow evidence-based internal thought blocks
      if (
        node.getAttribute('data-testid') === 'thought-block' ||
        (node.classList && (node.classList.contains('thought-content') || node.classList.contains('thought-container')))
      ) {
        return '';
      }

      // 2. Handle Code Blocks (<pre>)
      if (tag === 'pre') {
        const codeEl = node.querySelector('code');
        let lang = '';
        if (codeEl && codeEl.className) {
          const match = codeEl.className.match(/language-([a-zA-Z0-9_-]+)/);
          if (match) lang = match[1];
        }
        // Extract raw code text directly from <code> or <pre>
        const rawCode = (codeEl ? codeEl.textContent : node.textContent) || '';
        return `\n\`\`\`${lang}\n${rawCode.trim()}\n\`\`\`\n\n`;
      }

      // 3. Handle Inline Code (<code> outside <pre>)
      if (tag === 'code' && !node.closest('pre')) {
        const inlineText = node.textContent || '';
        return `\`${inlineText}\``;
      }

      // 4. Handle Headings (<h1> - <h6>)
      if (/^h[1-6]$/.test(tag)) {
        const level = parseInt(tag[1], 10);
        const prefix = '#'.repeat(level);
        const headingText = childrenToMarkdown(node).trim();
        return headingText ? `\n\n${prefix} ${headingText}\n\n` : '';
      }

      // 5. Handle Blockquotes
      if (tag === 'blockquote') {
        const quoteText = childrenToMarkdown(node).trim();
        if (!quoteText) return '';
        const quotedLines = quoteText.split('\n').map(l => `> ${l}`).join('\n');
        return `\n\n${quotedLines}\n\n`;
      }

      // 6. Handle Paragraphs
      if (tag === 'p') {
        const pText = childrenToMarkdown(node).trim();
        return pText ? `\n\n${pText}\n\n` : '';
      }

      // 7. Handle Line Breaks
      if (tag === 'br') {
        return '\n';
      }

      // 8. Handle Lists (<ul> and <ol>)
      if (tag === 'ul' || tag === 'ol') {
        const isOrdered = tag === 'ol';
        let listOutput = '\n';
        let itemIndex = 1;

        for (const child of node.children) {
          if (child.tagName && child.tagName.toLowerCase() === 'li') {
            const itemText = childrenToMarkdown(child).trim();
            if (itemText) {
              const prefix = isOrdered ? `${itemIndex}. ` : '- ';
              listOutput += `${prefix}${itemText}\n`;
              itemIndex++;
            }
          }
        }
        return listOutput + '\n';
      }

      // Handle direct list items if encountered outside ul/ol
      if (tag === 'li') {
        const liText = childrenToMarkdown(node).trim();
        return liText ? `\n- ${liText}` : '';
      }

      // 9. Handle Strong / Bold
      if (tag === 'strong' || tag === 'b') {
        const text = childrenToMarkdown(node).trim();
        return text ? `**${text}**` : '';
      }

      // 10. Handle Emphasis / Italics
      if (tag === 'em' || tag === 'i') {
        const text = childrenToMarkdown(node).trim();
        return text ? `*${text}*` : '';
      }

      // 11. Handle Links
      if (tag === 'a') {
        const linkText = childrenToMarkdown(node).trim();
        const href = node.getAttribute('href');
        if (linkText && href && !href.startsWith('javascript:')) {
          return `[${linkText}](${href})`;
        }
        return linkText;
      }

      // Generic container elements: traverse children
      return childrenToMarkdown(node);
    }

    // Text node
    if (node.nodeType === 3) {
      return node.textContent || '';
    }

    return '';
  }

  function childrenToMarkdown(parent) {
    let result = '';
    for (const child of parent.childNodes) {
      result += domToMarkdown(child);
    }
    return result;
  }

  function cleanMarkdown(text) {
    if (!text) return '';
    return text
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map(line => line.trimEnd())
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  /**
   * Main extractor function.
   * Inspects document and returns ordered, normalized conversation messages.
   */
  function extractConversation(docRoot = document) {
    if (!docRoot) {
      return {
        success: false,
        code: 'NO_DOCUMENT',
        error: 'No document root provided for extraction.'
      };
    }

    // Streaming Protection: Check multi-signal streaming indicators before extraction
    const isStreaming = Boolean(
      docRoot.querySelector('.result-streaming') ||
      docRoot.querySelector('[data-testid="stop-button"]') ||
      docRoot.querySelector('button[aria-label*="Stop generating" i]') ||
      docRoot.querySelector('button[aria-label*="Stop" i]') ||
      docRoot.querySelector('.streaming') ||
      docRoot.querySelector('[data-testid="streaming-cursor"]')
    );

    if (isStreaming) {
      return {
        success: false,
        code: 'STREAMING_IN_PROGRESS',
        error: 'ChatGPT is currently generating a response. Please wait until generation completes before extracting.'
      };
    }

    const messages = [];

    // Strategy 1: Find turn containers via article or data-testid="conversation-turn-..."
    let turns = Array.from(docRoot.querySelectorAll('article, [data-testid^="conversation-turn-"]'));

    if (turns.length === 0) {
      // Strategy 2: Fallback to querying [data-message-author-role] elements directly
      const roleElements = Array.from(docRoot.querySelectorAll('[data-message-author-role]'));
      if (roleElements.length > 0) {
        turns = roleElements;
      }
    }

    if (turns.length === 0) {
      // Strategy 3: Fallback to semantic message turn classes or generic message containers
      const semanticTurns = Array.from(docRoot.querySelectorAll('.agent-turn, .user-turn, [data-testid="message"]'));
      if (semanticTurns.length > 0) {
        turns = semanticTurns;
      }
    }

    if (turns.length === 0) {
      return {
        success: false,
        code: 'NO_MESSAGES_FOUND',
        error: 'No conversation messages or turns found in current page.'
      };
    }

    for (const turn of turns) {
      let role = null;
      let contentRoot = null;

      // 1. Identify Author Role
      const authorRoleAttr = turn.getAttribute('data-message-author-role') || 
                             turn.querySelector('[data-message-author-role]')?.getAttribute('data-message-author-role');

      if (authorRoleAttr) {
        role = authorRoleAttr.toLowerCase() === 'user' ? 'user' : 'assistant';
      } else {
        // Semantic fallback: presence of markdown/prose vs user message container
        if (turn.querySelector('.markdown, .prose') || turn.classList.contains('markdown') || turn.classList.contains('prose') || turn.classList.contains('agent-turn')) {
          role = 'assistant';
        } else if (turn.querySelector('[data-message-id]') || turn.querySelector('.whitespace-pre-wrap') || turn.classList.contains('user-turn')) {
          role = 'user';
        } else {
          // Default based on turn position / structure if unknown
          role = 'user';
        }
      }

      // 2. Identify Content Root Container
      if (role === 'assistant') {
        contentRoot = turn.querySelector('.markdown, .prose') || 
                      turn.querySelector('[data-message-author-role="assistant"]') || 
                      turn;
      } else {
        contentRoot = turn.querySelector('.whitespace-pre-wrap, [data-message-id]') || 
                      turn.querySelector('[data-message-author-role="user"]') || 
                      turn;
      }

      // 3. Extract and Clean Content
      const rawMarkdown = domToMarkdown(contentRoot);
      const cleanContent = cleanMarkdown(rawMarkdown);

      if (cleanContent.length > 0) {
        // Extract every valid turn as-is (no automatic consecutive deduplication)
        messages.push({
          role: role,
          content: cleanContent
        });
      }
    }

    if (messages.length === 0) {
      return {
        success: false,
        code: 'NO_MESSAGES_FOUND',
        error: 'No message content could be extracted from the detected conversation turns.'
      };
    }

    const userCount = messages.filter(m => m.role === 'user').length;
    const assistantCount = messages.filter(m => m.role === 'assistant').length;

    return {
      success: true,
      stats: {
        total: messages.length,
        user: userCount,
        assistant: assistantCount
      },
      messages: messages
    };
  }

  // Direct messaging listener for WebExtension runtime (returns Promise for Firefox WebExtension API)
  if (typeof browser !== 'undefined' && browser.runtime && browser.runtime.onMessage) {
    browser.runtime.onMessage.addListener((request, sender) => {
      if (request && request.action === 'extract_chatgpt_conversation') {
        const result = extractConversation(document);
        return Promise.resolve(result);
      }
    });
  }

  // Export for Node.js test environment
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      extractConversation,
      domToMarkdown,
      cleanMarkdown
    };
  } else if (typeof document !== 'undefined') {
    // Return direct result for scripting.executeScript callers
    return extractConversation(document);
  }
})();
