/**
 * Local AI Project Context Manager - Background Script
 * Milestone 1 & R-05: Persistent Control Panel Launch & Coordination
 */

'use strict';

console.log('[Background] AI Chat Context Refiner extension loaded.');

/**
 * Opens or focuses the single persistent Control Panel window.
 */
async function openOrFocusControlPanel() {
  const targetUrl = browser.runtime.getURL('popup/popup.html');

  try {
    const stored = await browser.storage.local.get(['activeControlPanelWindowId']);

    if (stored && stored.activeControlPanelWindowId) {
      try {
        const existingWin = await browser.windows.get(stored.activeControlPanelWindowId, { populate: true });
        if (existingWin) {
          // If window exists, bring it to focus
          if (existingWin.tabs && existingWin.tabs.length > 0) {
            const currentTabUrl = existingWin.tabs[0].url || '';
            if (!currentTabUrl.includes('popup/popup.html') && !currentTabUrl.includes('pages/master-picker.html')) {
              await browser.tabs.update(existingWin.tabs[0].id, { url: targetUrl });
            }
          }
          await browser.windows.update(stored.activeControlPanelWindowId, { focused: true });
          return;
        }
      } catch (e) {
        // Window ID is no longer valid (window closed)
        await browser.storage.local.remove(['activeControlPanelWindowId']);
      }
    }

    // Create a new standalone persistent window
    const newWin = await browser.windows.create({
      url: targetUrl,
      type: 'popup',
      width: 480,
      height: 600
    });

    if (newWin && newWin.id) {
      await browser.storage.local.set({ activeControlPanelWindowId: newWin.id });
    }
  } catch (err) {
    console.error('[Background] Failed to open persistent Control Panel window:', err);
    // Fallback: create tab if window creation fails
    try {
      await browser.tabs.create({ url: targetUrl });
    } catch (tabErr) {
      console.error('[Background] Fallback tab creation failed:', tabErr);
    }
  }
}

// R-05: Toolbar Action Click Listener -> Launch / Focus Persistent Control Panel
if (typeof browser !== 'undefined' && browser.action && browser.action.onClicked) {
  browser.action.onClicked.addListener((tab) => {
    openOrFocusControlPanel();
  });
} else if (typeof browser !== 'undefined' && browser.browserAction && browser.browserAction.onClicked) {
  browser.browserAction.onClicked.addListener((tab) => {
    openOrFocusControlPanel();
  });
}

// Listen for window close to clean up activeControlPanelWindowId
if (typeof browser !== 'undefined' && browser.windows && browser.windows.onRemoved) {
  browser.windows.onRemoved.addListener(async (windowId) => {
    try {
      const stored = await browser.storage.local.get(['activeControlPanelWindowId']);
      if (stored && stored.activeControlPanelWindowId === windowId) {
        await browser.storage.local.remove(['activeControlPanelWindowId']);
      }
    } catch (e) {}
  });
}

// Optional runtime message handler for popup / background coordination
if (typeof browser !== 'undefined' && browser.runtime && browser.runtime.onMessage) {
  browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'open_control_panel') {
      openOrFocusControlPanel().then(() => sendResponse({ success: true }));
      return true;
    }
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
}
