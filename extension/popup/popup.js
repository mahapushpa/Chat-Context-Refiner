/**
 * Local AI Project Context Manager - Popup Controller
 * Milestone 3: Current Open ChatGPT Conversation Acquisition (Updated)
 */

'use strict';

const HOST_NAME = 'local_ai_context_manager';

document.addEventListener('DOMContentLoaded', async () => {
  // Milestone 3: Conversation Acquisition Elements
  const btnReadChat = document.getElementById('btn-read-chat');
  const chatStatusDot = document.getElementById('chat-status-dot');
  const chatStatusText = document.getElementById('chat-status-text');
  const chatTabSelectGroup = document.getElementById('chat-tab-select-group');
  const chatTabSelect = document.getElementById('chat-tab-select');
  const chatTargetInfoBox = document.getElementById('chat-target-info-box');
  const chatTargetTitle = document.getElementById('chat-target-title');
  const chatTargetUrl = document.getElementById('chat-target-url');
  const chatStatsBox = document.getElementById('chat-stats-box');
  const statTotal = document.getElementById('stat-total');
  const statUser = document.getElementById('stat-user');
  const statAssistant = document.getElementById('stat-assistant');
  const chatTranscriptBox = document.getElementById('chat-transcript-box');
  const chatMessagesList = document.getElementById('chat-messages-list');
  const chatErrorBox = document.getElementById('chat-error-box');
  const chatErrorText = document.getElementById('chat-error-text');

  // Milestone 2: Master Selection Elements
  const masterPathInput = document.getElementById('master-path-input');
  const btnReadMaster = document.getElementById('btn-read-master');
  const masterStatusDot = document.getElementById('master-status-dot');
  const masterStatusText = document.getElementById('master-status-text');
  const masterMetaBox = document.getElementById('master-meta-box');
  const metaFilename = document.getElementById('meta-filename');
  const metaFilesize = document.getElementById('meta-filesize');
  const metaFilemtime = document.getElementById('meta-filemtime');
  const metaLatency = document.getElementById('meta-latency');
  const masterContentBox = document.getElementById('master-content-box');
  const masterContentPreview = document.getElementById('master-content-preview');
  const masterErrorBox = document.getElementById('master-error-box');
  const masterErrorText = document.getElementById('master-error-text');

  // Milestone 1: Diagnostic Ping Elements
  const btnPing = document.getElementById('btn-ping');
  const pingStatusDot = document.getElementById('ping-status-dot');
  const pingStatusText = document.getElementById('ping-status-text');
  const pingResultsBox = document.getElementById('ping-results-box');
  const pingResLog = document.getElementById('ping-res-log');

  // Helper: Status Indicator Updaters
  function setChatStatus(state, label) {
    chatStatusDot.className = 'dot';
    if (state === 'idle') chatStatusDot.classList.add('dot-idle');
    else if (state === 'loading') chatStatusDot.classList.add('dot-loading');
    else if (state === 'success') chatStatusDot.classList.add('dot-success');
    else if (state === 'error') chatStatusDot.classList.add('dot-error');
    chatStatusText.textContent = label;
  }

  function setMasterStatus(state, label) {
    masterStatusDot.className = 'dot';
    if (state === 'idle') masterStatusDot.classList.add('dot-idle');
    else if (state === 'loading') masterStatusDot.classList.add('dot-loading');
    else if (state === 'success') masterStatusDot.classList.add('dot-success');
    else if (state === 'error') masterStatusDot.classList.add('dot-error');
    masterStatusText.textContent = label;
  }

  function setPingStatus(state, label) {
    pingStatusDot.className = 'dot';
    if (state === 'idle') pingStatusDot.classList.add('dot-idle');
    else if (state === 'loading') pingStatusDot.classList.add('dot-loading');
    else if (state === 'success') pingStatusDot.classList.add('dot-success');
    else if (state === 'error') pingStatusDot.classList.add('dot-error');
    pingStatusText.textContent = label;
  }

  // Restore saved Master path from storage
  try {
    const stored = await browser.storage.local.get(['selectedMasterPath']);
    if (stored && stored.selectedMasterPath) {
      masterPathInput.value = stored.selectedMasterPath;
      setMasterStatus('idle', 'Path Saved');
    }
  } catch (err) {
    console.warn('Could not restore saved path from storage:', err);
  }

  masterPathInput.addEventListener('input', () => {
    const currentPath = masterPathInput.value.trim();
    browser.storage.local.set({ selectedMasterPath: currentPath }).catch(() => {});
    if (currentPath === '') {
      setMasterStatus('idle', 'No Master Selected');
    } else {
      setMasterStatus('idle', 'Path Ready');
    }
  });

  let userSelectedTabId = null;

  async function queryCurrentTabs() {
    let tabs = await browser.tabs.query({ lastFocusedWindow: true });
    if (!tabs || tabs.length === 0) {
      tabs = await browser.tabs.query({ currentWindow: true });
    }
    return tabs || [];
  }

  /**
   * Safe Multi-ChatGPT-Tab Target Resolution Rule:
   * 1. 1 ChatGPT tab + active non-ChatGPT -> use the single ChatGPT tab directly
   * 2. 2+ ChatGPT tabs + active ChatGPT -> use active ChatGPT tab directly
   * 3. 2+ ChatGPT tabs + active non-ChatGPT -> show selection UI and require user choice
   * 4. 0 ChatGPT tabs -> NO_CHATGPT_TAB
   */
  async function resolveTargetTab() {
    const allTabs = await queryCurrentTabs();
    const activeTab = allTabs.find(t => t.active) || null;

    const chatgptTabs = allTabs.filter(t => 
      t.url && (t.url.startsWith('https://chatgpt.com') || t.url.startsWith('https://chat.openai.com'))
    );

    // Scenario A: 0 ChatGPT tabs open
    if (chatgptTabs.length === 0) {
      userSelectedTabId = null;
      const activeUrl = activeTab?.url || 'unknown';
      chatTargetTitle.textContent = activeTab?.title || 'Non-ChatGPT Tab';
      chatTargetUrl.textContent = activeUrl;
      chatTargetInfoBox.classList.remove('hidden');
      chatTabSelectGroup.classList.add('hidden');

      return {
        targetTab: null,
        error: `[NO_CHATGPT_TAB] No open ChatGPT tab found in current window.\n\nActive Tab URL: ${activeUrl}\nPlease open a conversation on chatgpt.com or chat.openai.com.`
      };
    }

    const isActiveChatGPT = activeTab && (
      activeTab.url.startsWith('https://chatgpt.com') || 
      activeTab.url.startsWith('https://chat.openai.com')
    );

    // Scenario B: Active tab is a supported ChatGPT tab -> use active tab directly
    if (isActiveChatGPT) {
      userSelectedTabId = activeTab.id;
      chatTabSelectGroup.classList.add('hidden');
      chatTargetTitle.textContent = activeTab.title || 'ChatGPT';
      chatTargetUrl.textContent = activeTab.url;
      chatTargetInfoBox.classList.remove('hidden');
      return { targetTab: activeTab };
    }

    // Scenario C: Active tab is not ChatGPT, but exactly 1 ChatGPT tab exists -> use it directly
    if (chatgptTabs.length === 1) {
      const target = chatgptTabs[0];
      userSelectedTabId = target.id;
      chatTabSelectGroup.classList.add('hidden');
      chatTargetTitle.textContent = target.title || 'ChatGPT';
      chatTargetUrl.textContent = target.url;
      chatTargetInfoBox.classList.remove('hidden');
      return { targetTab: target };
    }

    // Scenario D: Active tab is not ChatGPT, and 2+ ChatGPT tabs exist -> show selection UI
    chatTabSelectGroup.classList.remove('hidden');

    // Populate dropdown options preserving user selection
    const existingOptions = Array.from(chatTabSelect.options).map(o => parseInt(o.value, 10));
    const currentTabIds = chatgptTabs.map(t => t.id);
    const optionsMatch = existingOptions.length === currentTabIds.length && 
                         existingOptions.every((id, idx) => id === currentTabIds[idx]);

    if (!optionsMatch) {
      chatTabSelect.innerHTML = '';
      for (const tab of chatgptTabs) {
        const opt = document.createElement('option');
        opt.value = tab.id;
        let pathSnippet = '';
        try {
          pathSnippet = new URL(tab.url).pathname;
        } catch (e) {
          pathSnippet = tab.url;
        }
        opt.textContent = `${tab.title || 'ChatGPT'} (${pathSnippet})`;
        if (userSelectedTabId === tab.id) {
          opt.selected = true;
        }
        chatTabSelect.appendChild(opt);
      }
    }

    // Determine currently selected tab ID
    const selectVal = parseInt(chatTabSelect.value, 10);
    if (!isNaN(selectVal)) {
      userSelectedTabId = selectVal;
    }

    const selectedTab = chatgptTabs.find(t => t.id === userSelectedTabId) || chatgptTabs[0];
    userSelectedTabId = selectedTab.id;

    chatTargetTitle.textContent = selectedTab.title || 'ChatGPT';
    chatTargetUrl.textContent = selectedTab.url;
    chatTargetInfoBox.classList.remove('hidden');

    return { targetTab: selectedTab };
  }

  // Update target display when user switches dropdown selection
  chatTabSelect.addEventListener('change', () => {
    const val = parseInt(chatTabSelect.value, 10);
    if (!isNaN(val)) {
      userSelectedTabId = val;
    }
    resolveTargetTab().catch(() => {});
  });

  // Check and report initial tab target state on popup load
  try {
    await resolveTargetTab();
  } catch (e) {
    console.warn('Initial tab target query failed:', e);
  }

  // --- Milestone 3: Read Current ChatGPT Conversation Action ---
  btnReadChat.addEventListener('click', async () => {
    setChatStatus('loading', 'Resolving Tab...');
    btnReadChat.disabled = true;
    chatErrorBox.classList.add('hidden');
    chatStatsBox.classList.add('hidden');
    chatTranscriptBox.classList.add('hidden');
    chatMessagesList.innerHTML = '';

    try {
      // 1. Resolve explicit target tab according to Multi-Tab Selection Rule
      const resolution = await resolveTargetTab();

      if (!resolution.targetTab) {
        setChatStatus('error', 'No ChatGPT Tab');
        chatErrorBox.classList.remove('hidden');
        chatErrorText.textContent = resolution.error;
        return;
      }

      const targetTab = resolution.targetTab;
      setChatStatus('loading', 'Extracting...');

      // 2. Direct Messaging with Content Script + Injection Fallback
      let response = null;
      try {
        response = await browser.tabs.sendMessage(targetTab.id, {
          action: 'extract_chatgpt_conversation'
        });
      } catch (msgErr) {
        // Fallback: If tab was opened before extension was loaded/reloaded, inject content script once
        console.warn('Direct tabs.sendMessage failed, executing fallback injection:', msgErr.message);
        try {
          const execResults = await browser.scripting.executeScript({
            target: { tabId: targetTab.id },
            files: ['content/extractor.js']
          });
          if (execResults && execResults[0] && execResults[0].result && execResults[0].result.success) {
            response = execResults[0].result;
          } else {
            // Retry messaging after injection
            response = await browser.tabs.sendMessage(targetTab.id, {
              action: 'extract_chatgpt_conversation'
            });
          }
        } catch (injectErr) {
          throw new Error(`Content script communication failed: ${injectErr.message || injectErr}`);
        }
      }

      if (!response || !response.success) {
        const errCode = response ? response.code : 'EXTRACTION_FAILED';
        const errMsg = response ? response.error : 'No response from content extractor';
        setChatStatus('error', errCode);
        chatErrorBox.classList.remove('hidden');
        chatErrorText.textContent = `[${errCode}] ${errMsg}\n\nTarget URL: ${targetTab.url}`;
        return;
      }

      // 3. Render Extraction Stats
      statTotal.textContent = response.stats.total;
      statUser.textContent = response.stats.user;
      statAssistant.textContent = response.stats.assistant;
      chatStatsBox.classList.remove('hidden');

      // 4. Render Chronological Transcript
      chatMessagesList.innerHTML = '';
      for (const msg of response.messages) {
        const itemEl = document.createElement('div');
        itemEl.className = `message-item message-${msg.role}`;

        const roleHeader = document.createElement('div');
        roleHeader.className = 'message-role';
        roleHeader.textContent = msg.role === 'user' ? 'USER' : 'ASSISTANT';

        const contentEl = document.createElement('div');
        contentEl.className = 'message-text';
        contentEl.textContent = msg.content;

        itemEl.appendChild(roleHeader);
        itemEl.appendChild(contentEl);
        chatMessagesList.appendChild(itemEl);
      }

      chatTranscriptBox.classList.remove('hidden');
      setChatStatus('success', `Extracted (${response.stats.total} msgs)`);
    } catch (err) {
      setChatStatus('error', 'Extraction Failed');
      chatErrorBox.classList.remove('hidden');
      chatErrorText.textContent = `Error during conversation extraction:\n${err.message || err}\n\nTip: If you recently reloaded the extension, please refresh (F5) the ChatGPT tab once so the content script can attach.`;
    } finally {
      btnReadChat.disabled = false;
    }
  });

  // --- Milestone 2: Read Project Master Action ---
  btnReadMaster.addEventListener('click', async () => {
    const targetPath = masterPathInput.value.trim();

    if (!targetPath) {
      setMasterStatus('error', 'Path Missing');
      masterErrorBox.classList.remove('hidden');
      masterErrorText.textContent = 'Please enter a local file path to a Markdown (.md) Master file.';
      masterMetaBox.classList.add('hidden');
      masterContentBox.classList.add('hidden');
      return;
    }

    setMasterStatus('loading', 'Reading Master...');
    btnReadMaster.disabled = true;
    masterErrorBox.classList.add('hidden');
    masterMetaBox.classList.add('hidden');
    masterContentBox.classList.add('hidden');

    const startTime = performance.now();

    try {
      const response = await browser.runtime.sendNativeMessage(HOST_NAME, {
        action: 'master.read',
        path: targetPath
      });

      const elapsedMs = Math.round(performance.now() - startTime);

      if (response && response.status === 'ok' && response.action === 'master.read') {
        setMasterStatus('success', 'Master Loaded');
        metaFilename.textContent = response.target.name;
        metaFilesize.textContent = `${response.target.sizeBytes} bytes`;
        metaFilemtime.textContent = new Date(response.target.lastModified).toLocaleString();
        metaLatency.textContent = `${elapsedMs} ms`;
        masterMetaBox.classList.remove('hidden');

        masterContentPreview.textContent = response.content;
        masterContentBox.classList.remove('hidden');
      } else {
        setMasterStatus('error', response.code || 'Read Error');
        masterErrorBox.classList.remove('hidden');
        masterErrorText.textContent = `[${response.code || 'ERROR'}] ${response.error || 'Failed to read Master file'}`;
      }
    } catch (err) {
      const elapsedMs = Math.round(performance.now() - startTime);
      setMasterStatus('error', 'Host Error');
      masterErrorBox.classList.remove('hidden');
      masterErrorText.textContent = `Failed to communicate with native host "${HOST_NAME}" (${elapsedMs} ms):\n${err.message || err}`;
    } finally {
      btnReadMaster.disabled = false;
    }
  });

  // --- Milestone 1: Diagnostic Ping Action ---
  btnPing.addEventListener('click', async () => {
    setPingStatus('loading', 'Connecting...');
    btnPing.disabled = true;
    pingResultsBox.classList.remove('hidden');
    pingResLog.textContent = 'Sending ping request...';

    const startTime = performance.now();

    try {
      const response = await browser.runtime.sendNativeMessage(HOST_NAME, {
        action: 'ping',
        payload: { source: 'm3_popup_diagnostic', timestamp: Date.now() }
      });
      const elapsedMs = Math.round(performance.now() - startTime);

      pingResLog.textContent = JSON.stringify(response, null, 2);
      if (response && response.status === 'ok') {
        setPingStatus('success', `Pong (${elapsedMs} ms)`);
      } else {
        setPingStatus('error', 'Invalid Response');
      }
    } catch (err) {
      pingResLog.textContent = `Error: ${err.message || err}`;
      setPingStatus('error', 'Failed');
    } finally {
      btnPing.disabled = false;
    }
  });
});
