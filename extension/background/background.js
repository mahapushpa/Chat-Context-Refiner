/**
 * Local AI Project Context Manager - Background Script
 * Milestone 1: Minimal lifecycle & native messaging support
 */

'use strict';

console.log('[Background] Local AI Project Context Manager extension loaded.');

// Optional runtime message handler for popup / background coordination
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'ping_host_via_background') {
    browser.runtime.sendNativeMessage('local_ai_context_manager', message.payload || { action: 'ping' })
      .then((response) => {
        sendResponse({ success: true, data: response });
      })
      .catch((err) => {
        sendResponse({ success: false, error: err.message });
      });
    return true; // Keep message channel open for async response
  }
});

