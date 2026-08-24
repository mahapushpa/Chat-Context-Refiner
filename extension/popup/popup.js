/**
 * Local AI Project Context Manager - Popup Controller
 * Milestone 3: Current Open ChatGPT Conversation Acquisition
 */

'use strict';

const HOST_NAME = 'local_ai_context_manager';

document.addEventListener('DOMContentLoaded', async () => {
  // Milestone 3: Conversation Acquisition Elements
  const btnReadChat = document.getElementById('btn-read-chat');
  const chatStatusDot = document.getElementById('chat-status-dot');
  const chatStatusText = document.getElementById('chat-status-text');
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

  // Status indicator helpers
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

  // --- Milestone 3: Read Current ChatGPT Conversation ---
  btnReadChat.addEventListener('click', async () => {
    setChatStatus('loading', 'Extracting...');
    btnReadChat.disabled = true;
    chatErrorBox.classList.add('hidden');
    chatStatsBox.classList.add('hidden');
    chatTranscriptBox.classList.add('hidden');
    chatMessagesList.innerHTML = '';

    try {
      // 1. Query the currently active tab in the current window
      const tabs = await browser.tabs.query({ active: true, currentWindow: true });
      if (!tabs || tabs.length === 0) {
        throw new Error('No active browser tab found.');
      }

      const activeTab = tabs[0];
      const url = activeTab.url || '';

      // 2. Validate that active tab is a supported ChatGPT page
      const isChatGPT = url.startsWith('https://chatgpt.com') || 
                        url.startsWith('https://chat.openai.com');

      if (!isChatGPT) {
        setChatStatus('error', 'Not ChatGPT Page');
        chatErrorBox.classList.remove('hidden');
        chatErrorText.textContent = `[NOT_CHATGPT_PAGE] Active tab (${url.substring(0, 40)}...) is not a supported ChatGPT page. Please open a conversation on chatgpt.com or chat.openai.com.`;
        return;
      }

      // 3. Inject and execute the content extractor script
      await browser.scripting.executeScript({
        target: { tabId: activeTab.id },
        files: ['content/extractor.js']
      });

      const execResults = await browser.scripting.executeScript({
        target: { tabId: activeTab.id },
        func: () => {
          if (window.LocalAIContextExtractor) {
            return window.LocalAIContextExtractor.extract(document);
          }
          return { success: false, code: 'EXTRACTOR_NOT_LOADED', error: 'Extractor script not found on page.' };
        }
      });

      const result = execResults && execResults[0] ? execResults[0].result : null;

      if (!result || !result.success) {
        const errCode = result ? result.code : 'EXTRACTION_FAILED';
        const errMsg = result ? result.error : 'Unknown extraction failure';
        setChatStatus('error', errCode);
        chatErrorBox.classList.remove('hidden');
        chatErrorText.textContent = `[${errCode}] ${errMsg}`;
        return;
      }

      // 4. Render extracted statistics
      statTotal.textContent = result.stats.total;
      statUser.textContent = result.stats.user;
      statAssistant.textContent = result.stats.assistant;
      chatStatsBox.classList.remove('hidden');

      // 5. Render chronological messages transcript
      chatMessagesList.innerHTML = '';
      for (const msg of result.messages) {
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
      setChatStatus('success', `Extracted (${result.stats.total} msgs)`);
    } catch (err) {
      setChatStatus('error', 'Extraction Failed');
      chatErrorBox.classList.remove('hidden');
      chatErrorText.textContent = `Error during conversation extraction:\n${err.message || err}`;
    } finally {
      btnReadChat.disabled = false;
    }
  });

  // --- Milestone 2: Read Project Master ---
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

  // --- Milestone 1: Diagnostic Ping ---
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
