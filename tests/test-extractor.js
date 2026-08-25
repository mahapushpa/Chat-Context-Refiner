'use strict';

/**
 * Milestone 3 Automated Test Suite:
 * Current Open ChatGPT Conversation Acquisition & Content Normalization
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { extractConversation, domToMarkdown, cleanMarkdown } = require('../extension/content/extractor.js');

// --- Lightweight HTML to DOM Tree Parser for Offline Testing ---

class MockDOMNode {
  constructor(nodeType, tagName = '', textContent = '') {
    this.nodeType = nodeType; // 1 = Element, 3 = Text
    this.tagName = tagName.toUpperCase();
    this._text = textContent;
    this.attributes = {};
    this.childNodes = [];
    this.parentNode = null;
  }

  get textContent() {
    if (this.nodeType === 3) {
      return this._text || '';
    }
    return this.childNodes.map(c => c.textContent).join('');
  }

  set textContent(val) {
    if (this.nodeType === 3) {
      this._text = val;
    } else {
      this.childNodes = [new MockDOMNode(3, '', val)];
    }
  }

  get children() {
    return this.childNodes.filter(n => n.nodeType === 1);
  }

  getAttribute(name) {
    return this.attributes[name.toLowerCase()] || null;
  }

  hasAttribute(name) {
    return Object.prototype.hasOwnProperty.call(this.attributes, name.toLowerCase());
  }

  get className() {
    return this.getAttribute('class') || '';
  }

  get classList() {
    const classes = (this.getAttribute('class') || '').split(/\s+/).filter(Boolean);
    return {
      contains: (cls) => classes.includes(cls)
    };
  }

  closest(selector) {
    let curr = this.parentNode;
    const tag = selector.toUpperCase();
    while (curr) {
      if (curr.tagName === tag) return curr;
      curr = curr.parentNode;
    }
    return null;
  }

  querySelector(selector) {
    const results = this.querySelectorAll(selector);
    return results.length > 0 ? results[0] : null;
  }

  querySelectorAll(selector) {
    const results = [];
    
    function matchNode(node, sel) {
      if (node.nodeType !== 1) return false;

      // Handle simple compound selector or comma list
      if (sel.includes(',')) {
        return sel.split(',').some(part => matchNode(node, part.trim()));
      }

      // Attribute selector: [attr] or [attr="val"] or [attr^="val"]
      const attrMatch = sel.match(/^\[([a-zA-Z0-9_-]+)([\^$*]?=)?["']?([^"']*)?["']?\]$/);
      if (attrMatch) {
        const attrName = attrMatch[1].toLowerCase();
        const op = attrMatch[2];
        const val = attrMatch[3];
        if (!node.hasAttribute(attrName)) return false;
        if (!op) return true;
        const actual = node.getAttribute(attrName);
        if (op === '=') return actual === val;
        if (op === '^=') return actual.startsWith(val);
        if (op === '$=') return actual.endsWith(val);
        if (op === '*=') return actual.includes(val);
      }

      // Class selector: .cls
      if (sel.startsWith('.')) {
        const cls = sel.slice(1);
        if (cls.includes('.')) {
          return cls.split('.').every(c => node.classList.contains(c));
        }
        return node.classList.contains(cls);
      }

      // Tag selector: e.g. article, pre, code, p, button, svg
      if (/^[a-zA-Z0-9_-]+$/.test(sel)) {
        return node.tagName === sel.toUpperCase();
      }

      // Tag with class: e.g. div.prose or div.markdown
      const tagClsMatch = sel.match(/^([a-zA-Z0-9_-]+)\.([a-zA-Z0-9_.-]+)$/);
      if (tagClsMatch) {
        const tag = tagClsMatch[1].toUpperCase();
        const classes = tagClsMatch[2].split('.');
        return node.tagName === tag && classes.every(c => node.classList.contains(c));
      }

      return false;
    }

    function traverse(current) {
      for (const child of current.childNodes) {
        if (child.nodeType === 1) {
          if (matchNode(child, selector)) {
            results.push(child);
          }
          traverse(child);
        }
      }
    }

    traverse(this);
    return results;
  }
}

function parseHTML(html) {
  const root = new MockDOMNode(1, 'DOCUMENT');
  let current = root;
  const tagRegex = /<!--[\s\S]*?-->|<(\/)?([a-zA-Z0-9_-]+)([^>]*)>|([^<]+)/g;
  let match;

  while ((match = tagRegex.exec(html)) !== null) {
    const isComment = match[0].startsWith('<!--');
    const isClosing = match[1] === '/';
    const tagName = match[2];
    const rawAttrs = match[3];
    const textContent = match[4];

    if (isComment) continue;

    if (textContent) {
      const textNode = new MockDOMNode(3, '', textContent);
      textNode.parentNode = current;
      current.childNodes.push(textNode);
    } else if (tagName) {
      if (isClosing) {
        if (current.parentNode) {
          current = current.parentNode;
        }
      } else {
        const elem = new MockDOMNode(1, tagName);
        elem.parentNode = current;

        // Parse attributes
        if (rawAttrs) {
          const attrRegex = /([a-zA-Z0-9_-]+)(?:=["']([^"']*)["'])?/g;
          let attrMatch;
          while ((attrMatch = attrRegex.exec(rawAttrs)) !== null) {
            elem.attributes[attrMatch[1].toLowerCase()] = attrMatch[2] !== undefined ? attrMatch[2] : '';
          }
        }

        current.childNodes.push(elem);

        // Self-closing void tags
        const isVoid = ['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'].includes(tagName.toLowerCase());
        if (!isVoid && !rawAttrs.trim().endsWith('/')) {
          current = elem;
        }
      }
    }
  }

  return root;
}

// --- Test Suite Execution ---

function runTests() {
  console.log('====================================================');
  console.log('Milestone 3 Automated Test Suite: Conversation Acquisition');
  console.log('====================================================\n');

  // Test 1: Short Conversation Acquisition
  console.log('[TEST 1] Testing Short Conversation Extraction (chatgpt_short.html)...');
  const shortHtml = fs.readFileSync(path.resolve(__dirname, 'fixtures/chatgpt_short.html'), 'utf8');
  const docShort = parseHTML(shortHtml);
  const resultShort = extractConversation(docShort);

  console.log('[RESULT 1]', JSON.stringify(resultShort.stats));
  assert.strictEqual(resultShort.success, true, 'Expected extraction to succeed');
  assert.strictEqual(resultShort.stats.total, 2, 'Expected 2 total messages');
  assert.strictEqual(resultShort.stats.user, 1, 'Expected 1 user message');
  assert.strictEqual(resultShort.stats.assistant, 1, 'Expected 1 assistant message');
  assert.strictEqual(resultShort.messages[0].role, 'user');
  assert.strictEqual(resultShort.messages[0].content, 'I want to change the Master architecture.');
  assert.strictEqual(resultShort.messages[1].role, 'assistant');
  assert.ok(resultShort.messages[1].content.includes('The safest approach is to separate'));
  // Verify UI copy button text was excluded
  assert.ok(!resultShort.messages[1].content.includes('Copy'), 'UI button text must not leak into message');
  console.log('[PASS 1] Short conversation verified successfully!\n');

  // Test 2: Structured Technical Content & Formatting Preservation
  console.log('[TEST 2] Testing Structured Content & Formatting Preservation (chatgpt_structured.html)...');
  const structHtml = fs.readFileSync(path.resolve(__dirname, 'fixtures/chatgpt_structured.html'), 'utf8');
  const docStruct = parseHTML(structHtml);
  const resultStruct = extractConversation(docStruct);

  console.log('[RESULT 2]', JSON.stringify(resultStruct.stats));
  assert.strictEqual(resultStruct.success, true);
  assert.strictEqual(resultStruct.stats.total, 4, 'Expected 4 total messages');
  assert.strictEqual(resultStruct.stats.user, 2);
  assert.strictEqual(resultStruct.stats.assistant, 2);

  // Verify chronological order: USER -> ASSISTANT -> USER -> ASSISTANT
  assert.strictEqual(resultStruct.messages[0].role, 'user');
  assert.strictEqual(resultStruct.messages[1].role, 'assistant');
  assert.strictEqual(resultStruct.messages[2].role, 'user');
  assert.strictEqual(resultStruct.messages[3].role, 'assistant');

  const assistant1 = resultStruct.messages[1].content;
  console.log('--- Extracted Assistant 1 Structure ---\n' + assistant1 + '\n---------------------------------------');

  // Verify Heading preserved
  assert.ok(assistant1.includes('## Initialization Plan'), 'Heading ## must be preserved');
  // Verify Bold formatting
  assert.ok(assistant1.includes('**required**'), 'Bold **required** must be preserved');
  // Verify Ordered List
  assert.ok(assistant1.includes('1. Verify the `local_ai_context_manager` native host registration.'), 'Ordered list 1. must be preserved');
  assert.ok(assistant1.includes('2. Select the local Markdown Master file.'), 'Ordered list 2. must be preserved');
  assert.ok(assistant1.includes('3. Execute `master.read` to confirm access.'), 'Ordered list 3. must be preserved');
  // Verify Code Block with language
  assert.ok(assistant1.includes('```javascript'), 'Fenced code block ```javascript must be preserved');
  assert.ok(assistant1.includes('const host = \'local_ai_context_manager\';'), 'Code content must be intact');
  assert.ok(assistant1.includes('```'), 'Code block closing fence must exist');
  // Verify Blockquote
  assert.ok(assistant1.includes('> Ensure that the native host batch script has @echo off enabled.'), 'Blockquote > must be preserved');
  // Verify No UI leak
  assert.ok(!assistant1.includes('Good response'), 'Action bar button text must not leak');
  assert.ok(!assistant1.includes('Copy code'), 'Copy code button text must not leak');
  console.log('[PASS 2] Structured formatting preservation verified successfully!\n');

  // Test 3: Empty Document Handling (Controlled Error)
  console.log('[TEST 3] Testing Empty / Non-Conversation Document...');
  const emptyDoc = parseHTML('<div class="empty-page"><h1>Welcome</h1></div>');
  const resultEmpty = extractConversation(emptyDoc);

  console.log('[RESULT 3]', JSON.stringify(resultEmpty));
  assert.strictEqual(resultEmpty.success, false);
  assert.strictEqual(resultEmpty.code, 'NO_MESSAGES_FOUND');
  console.log('[PASS 3] Empty document controlled error verified!\n');

  // Test 4: Preservation of Consecutive Turns (No Automatic Deduplication)
  console.log('[TEST 4] Testing Sequential Turn Preservation (No Arbitrary Deduplication)...');
  const dupHtml = `
    <article data-message-author-role="user">
      <div class="whitespace-pre-wrap">Repeated message</div>
    </article>
    <article data-message-author-role="user">
      <div class="whitespace-pre-wrap">Repeated message</div>
    </article>
    <article data-message-author-role="assistant">
      <div class="markdown"><p>Answer</p></div>
    </article>
  `;
  const docDup = parseHTML(dupHtml);
  const resultDup = extractConversation(docDup);

  console.log('[RESULT 4]', JSON.stringify(resultDup.stats));
  assert.strictEqual(resultDup.stats.total, 3, 'All valid turns must be preserved without artificial deduplication');
  assert.strictEqual(resultDup.messages[0].role, 'user');
  assert.strictEqual(resultDup.messages[1].role, 'user');
  assert.strictEqual(resultDup.messages[2].role, 'assistant');
  console.log('[PASS 4] Sequential turn preservation verified!\n');

  console.log('====================================================');
  console.log('[PASS] ALL MILESTONE 3 EXTRACTION TESTS PASSED (4/4)!');
  console.log('====================================================\n');
}

runTests();

