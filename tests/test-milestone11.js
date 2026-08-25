'use strict';

/**
 * Milestone 11 Automated Test Suite:
 * ChatGPT UI / DOM Resilience, Streaming Protection & Extractor Hardening
 */

const assert = require('assert');
const { extractConversation, domToMarkdown, cleanMarkdown } = require('../extension/content/extractor.js');
const { computeTurnHash, createTurnSignature } = require('../extension/reconciliation/checkpoint-manager.js');

// Lightweight Mock DOM for Offline Multi-Scenario Testing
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
    if (this.nodeType === 3) return this._text || '';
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

      if (sel.includes(',')) {
        return sel.split(',').some(part => matchNode(node, part.trim()));
      }

      // Attribute selector with optional tag prefix and optional ' i' flag
      const attrMatch = sel.match(/^([a-zA-Z0-9_-]*)\[([a-zA-Z0-9_-]+)([\^$*]?=)?["']?([^"']*)?["']?(?:\s+[isIS])?\]$/);
      if (attrMatch) {
        const expectedTag = attrMatch[1] ? attrMatch[1].toUpperCase() : null;
        if (expectedTag && node.tagName !== expectedTag) return false;

        const attrName = attrMatch[2].toLowerCase();
        const op = attrMatch[3];
        const val = attrMatch[4];
        if (!node.hasAttribute(attrName)) return false;
        if (!op) return true;
        const actual = node.getAttribute(attrName);
        if (op === '=') return actual.toLowerCase() === val.toLowerCase();
        if (op === '^=') return actual.toLowerCase().startsWith(val.toLowerCase());
        if (op === '$=') return actual.toLowerCase().endsWith(val.toLowerCase());
        if (op === '*=') return actual.toLowerCase().includes(val.toLowerCase());
      }

      // Class selector
      if (sel.startsWith('.')) {
        const cls = sel.slice(1);
        return node.classList.contains(cls);
      }

      // Tag selector
      if (/^[a-zA-Z0-9_-]+$/.test(sel)) {
        return node.tagName === sel.toUpperCase();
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
    const [full, isClosing, tagName, attrString, textContent] = match;

    if (full.startsWith('<!--')) continue;

    if (textContent && textContent.trim()) {
      const textNode = new MockDOMNode(3, '', textContent);
      textNode.parentNode = current;
      current.childNodes.push(textNode);
      continue;
    }

    if (tagName) {
      const upperTag = tagName.toUpperCase();
      if (isClosing) {
        if (current.parentNode) {
          current = current.parentNode;
        }
      } else {
        const elem = new MockDOMNode(1, upperTag);
        if (attrString) {
          const attrRegex = /([a-zA-Z0-9_-]+)(?:=["']([^"']*)["'])?/g;
          let attrMatch;
          while ((attrMatch = attrRegex.exec(attrString)) !== null) {
            elem.attributes[attrMatch[1].toLowerCase()] = attrMatch[2] !== undefined ? attrMatch[2] : '';
          }
        }
        elem.parentNode = current;
        current.childNodes.push(elem);

        const selfClosing = ['BR', 'HR', 'IMG', 'INPUT', 'META', 'LINK'].includes(upperTag) || attrString.endsWith('/');
        if (!selfClosing) {
          current = elem;
        }
      }
    }
  }

  return root;
}

function runMilestone11Tests() {
  console.log('====================================================');
  console.log('Milestone 11 Automated Test Suite: Extractor Resilience');
  console.log('====================================================\n');

  // --- 1. STANDARD EXTRACTION CONTRACT ---
  console.log('[TEST 1] Testing Standard Turn Extraction & {role, content} Contract...');
  const stdHtml = `
    <article data-message-author-role="user">
      <div class="whitespace-pre-wrap">Update the documentation to reflect Phase 1 baseline.</div>
    </article>
    <article data-message-author-role="assistant">
      <div class="markdown"><p>The Phase 1 documentation has been updated.</p></div>
    </article>
  `;
  const docStd = parseHTML(stdHtml);
  const resStd = extractConversation(docStd);

  assert.strictEqual(resStd.success, true);
  assert.strictEqual(resStd.stats.total, 2);
  assert.strictEqual(resStd.stats.user, 1);
  assert.strictEqual(resStd.stats.assistant, 1);
  assert.strictEqual(resStd.messages[0].role, 'user');
  assert.strictEqual(resStd.messages[0].content, 'Update the documentation to reflect Phase 1 baseline.');
  assert.strictEqual(resStd.messages[1].role, 'assistant');
  assert.strictEqual(resStd.messages[1].content, 'The Phase 1 documentation has been updated.');
  console.log('[PASS 1] Standard extraction contract verified!');

  // --- 2. MULTI-SIGNAL STREAMING PROTECTION ---
  console.log('\n[TEST 2] Testing Multi-Signal Active Streaming Protection...');
  
  // Signal 2A: .result-streaming
  const streamHtml1 = `
    <div class="result-streaming"></div>
    <article data-message-author-role="assistant"><div class="markdown"><p>Partial text...</p></div></article>
  `;
  const resStream1 = extractConversation(parseHTML(streamHtml1));
  assert.strictEqual(resStream1.success, false);
  assert.strictEqual(resStream1.code, 'STREAMING_IN_PROGRESS');

  // Signal 2B: [data-testid="stop-button"]
  const streamHtml2 = `
    <button data-testid="stop-button">Stop</button>
    <article data-message-author-role="assistant"><div class="markdown"><p>Partial text...</p></div></article>
  `;
  const resStream2 = extractConversation(parseHTML(streamHtml2));
  assert.strictEqual(resStream2.success, false);
  assert.strictEqual(resStream2.code, 'STREAMING_IN_PROGRESS');

  // Signal 2C: button[aria-label*="Stop generating"]
  const streamHtml3 = `
    <button aria-label="Stop generating response">Stop</button>
    <article data-message-author-role="assistant"><div class="markdown"><p>Partial text...</p></div></article>
  `;
  const resStream3 = extractConversation(parseHTML(streamHtml3));
  assert.strictEqual(resStream3.success, false);
  assert.strictEqual(resStream3.code, 'STREAMING_IN_PROGRESS');

  // Signal 2D: [data-testid="streaming-cursor"]
  const streamHtml4 = `
    <span data-testid="streaming-cursor"></span>
    <article data-message-author-role="assistant"><div class="markdown"><p>Partial text...</p></div></article>
  `;
  const resStream4 = extractConversation(parseHTML(streamHtml4));
  assert.strictEqual(resStream4.success, false);
  assert.strictEqual(resStream4.code, 'STREAMING_IN_PROGRESS');

  console.log('[PASS 2] All 4 active streaming signals correctly abort extraction with STREAMING_IN_PROGRESS!');

  // --- 3. NARROW THOUGHT/REASONING BLOCK FILTERING ---
  console.log('\n[TEST 3] Testing Narrow Evidence-Based Thought Block Filtering...');
  const thoughtHtml = `
    <article data-message-author-role="assistant">
      <div class="markdown">
        <div data-testid="thought-block">
          Internal reasoning: thinking through the file path resolution logic...
        </div>
        <div class="thought-content">
          Extra scratchpad details that should not be extracted into project master context.
        </div>
        <p>This is the actual user-facing assistant response.</p>
      </div>
    </article>
  `;
  const resThought = extractConversation(parseHTML(thoughtHtml));
  assert.strictEqual(resThought.success, true);
  assert.strictEqual(resThought.messages.length, 1);
  assert.ok(!resThought.messages[0].content.includes('Internal reasoning'));
  assert.ok(!resThought.messages[0].content.includes('Extra scratchpad'));
  assert.strictEqual(resThought.messages[0].content, 'This is the actual user-facing assistant response.');
  console.log('[PASS 3] Thought blocks cleanly stripped without discarding user-facing response content!');

  // --- 4. MULTI-TIER SELECTOR FALLBACK HIERARCHY ---
  console.log('\n[TEST 4] Testing Multi-Tier Selector Fallbacks...');

  // Tier 2 Fallback: No <article> or data-testid="conversation-turn", but has [data-message-author-role]
  const tier2Html = `
    <div class="custom-wrapper" data-message-author-role="user">
      <div class="whitespace-pre-wrap">Tier 2 User prompt</div>
    </div>
    <div class="custom-wrapper" data-message-author-role="assistant">
      <div class="markdown"><p>Tier 2 Assistant response</p></div>
    </div>
  `;
  const resTier2 = extractConversation(parseHTML(tier2Html));
  assert.strictEqual(resTier2.success, true);
  assert.strictEqual(resTier2.stats.total, 2);
  assert.strictEqual(resTier2.messages[0].content, 'Tier 2 User prompt');
  assert.strictEqual(resTier2.messages[1].content, 'Tier 2 Assistant response');

  // Tier 3 Fallback: Semantic class containers (.user-turn / .agent-turn)
  const tier3Html = `
    <div class="user-turn">
      <p>Tier 3 User prompt</p>
    </div>
    <div class="agent-turn">
      <p>Tier 3 Assistant response</p>
    </div>
  `;
  const resTier3 = extractConversation(parseHTML(tier3Html));
  assert.strictEqual(resTier3.success, true);
  assert.strictEqual(resTier3.stats.total, 2);
  assert.strictEqual(resTier3.messages[0].role, 'user');
  assert.strictEqual(resTier3.messages[1].role, 'assistant');
  console.log('[PASS 4] Multi-tier selector fallbacks (Tier 1, Tier 2, Tier 3) verified!');

  // --- 5. SEQUENTIAL TURN PRESERVATION (NO ARBITRARY DEDUPLICATION) ---
  console.log('\n[TEST 5] Testing Sequential Turn Preservation (No Consecutive Deduplication)...');
  const seqHtml = `
    <article data-message-author-role="user"><div class="whitespace-pre-wrap">Next</div></article>
    <article data-message-author-role="user"><div class="whitespace-pre-wrap">Next</div></article>
    <article data-message-author-role="user"><div class="whitespace-pre-wrap">Next</div></article>
    <article data-message-author-role="assistant"><div class="markdown"><p>Understood.</p></div></article>
  `;
  const resSeq = extractConversation(parseHTML(seqHtml));
  assert.strictEqual(resSeq.stats.total, 4);
  assert.strictEqual(resSeq.stats.user, 3);
  assert.strictEqual(resSeq.stats.assistant, 1);
  assert.strictEqual(resSeq.messages[0].content, 'Next');
  assert.strictEqual(resSeq.messages[1].content, 'Next');
  assert.strictEqual(resSeq.messages[2].content, 'Next');
  console.log('[PASS 5] All identical sequential turns preserved in document order!');

  // --- 6. UI NOISE & ACTION BAR STRIPPING ---
  console.log('\n[TEST 6] Testing UI Noise & Action Bar Stripping...');
  const noiseHtml = `
    <article data-message-author-role="assistant">
      <div class="markdown">
        <p>Valid content here.</p>
        <button aria-label="Copy to clipboard">Copy</button>
        <button aria-label="Regenerate response">Regenerate</button>
        <button aria-label="Read aloud">Listen</button>
        <div data-testid="conversation-turn-action-bar">
          <button data-testid="copy-turn-action-button">Copy</button>
        </div>
        <span class="sr-only">Screen reader noise</span>
      </div>
    </article>
  `;
  const resNoise = extractConversation(parseHTML(noiseHtml));
  assert.strictEqual(resNoise.messages[0].content, 'Valid content here.');
  console.log('[PASS 6] UI noise, action bars, buttons, and screen-reader elements cleanly stripped!');

  // --- 7. EMPTY / MISSING DOCUMENT REJECTION ---
  console.log('\n[TEST 7] Testing Empty / Missing Document Rejection...');
  const resNoDoc = extractConversation(null);
  assert.strictEqual(resNoDoc.success, false);
  assert.strictEqual(resNoDoc.code, 'NO_DOCUMENT');

  const resEmpty = extractConversation(parseHTML('<div></div>'));
  assert.strictEqual(resEmpty.success, false);
  assert.strictEqual(resEmpty.code, 'NO_MESSAGES_FOUND');
  console.log('[PASS 7] Controlled errors returned for empty or missing documents!');

  // --- 8. M8 CHECKPOINT SIGNATURE STABILITY ---
  console.log('\n[TEST 8] Testing M8 Root & Anchor Signature Determinism...');
  const turn1Hash = computeTurnHash(resStd.messages[0].content);
  const turn2Hash = computeTurnHash(resStd.messages[1].content);

  const rootSig = createTurnSignature(resStd.messages[0], 0);
  const anchorSig = createTurnSignature(resStd.messages[1], 1);

  assert.strictEqual(rootSig.index, 0);
  assert.strictEqual(rootSig.role, 'user');
  assert.strictEqual(rootSig.hash, turn1Hash);

  assert.strictEqual(anchorSig.index, 1);
  assert.strictEqual(anchorSig.role, 'assistant');
  assert.strictEqual(anchorSig.hash, turn2Hash);
  console.log('[PASS 8] Extracted turns produce deterministic M8 root and anchor signatures!');

  console.log('\n====================================================');
  console.log('[PASS] ALL MILESTONE 11 TESTS PASSED (8/8)!');
  console.log('====================================================\n');
}

runMilestone11Tests();
