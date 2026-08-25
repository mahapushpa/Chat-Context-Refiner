/**
 * Local AI Project Context Manager - Popup Controller
 * Milestone 4: Hybrid Reconciliation & In-Memory Proposal Review
 */

'use strict';

const HOST_NAME = 'local_ai_context_manager';

document.addEventListener('DOMContentLoaded', async () => {
  // Milestone 4: Master Reconciliation Elements
  const btnReconcile = document.getElementById('btn-reconcile');
  const reconcileStatusDot = document.getElementById('reconcile-status-dot');
  const reconcileStatusText = document.getElementById('reconcile-status-text');
  const reconcileNoChangeBox = document.getElementById('reconcile-no-change-box');
  const reconcileNoChangeDesc = document.getElementById('reconcile-no-change-desc');
  const reconcileProposalsBox = document.getElementById('reconcile-proposals-box');
  const reconcileSummaryText = document.getElementById('reconcile-summary-text');
  const reconcileProposalsList = document.getElementById('reconcile-proposals-list');
  const reconcileErrorBox = document.getElementById('reconcile-error-box');
  const reconcileErrorText = document.getElementById('reconcile-error-text');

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

  // In-Memory State Cache
  let cachedMasterContent = null;
  let cachedConversationMessages = null;
  let reconciliationEngine = null;

  // Initialize Hybrid Reconciliation Engine with default provider
  if (window.LocalAIReconciler && window.LocalAIProviderBoundary) {
    const defaultProvider = new window.LocalAIProviderBoundary.MockAIProvider();
    reconciliationEngine = new window.LocalAIReconciler.ReconciliationEngine(defaultProvider);
  }

  // Helper: Status Indicator Updaters
  function setReconcileStatus(state, label) {
    reconcileStatusDot.className = 'dot';
    if (state === 'idle') reconcileStatusDot.classList.add('dot-idle');
    else if (state === 'loading') reconcileStatusDot.classList.add('dot-loading');
    else if (state === 'success') reconcileStatusDot.classList.add('dot-success');
    else if (state === 'error') reconcileStatusDot.classList.add('dot-error');
    reconcileStatusText.textContent = label;
  }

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
    cachedMasterContent = null;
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

    if (isActiveChatGPT) {
      userSelectedTabId = activeTab.id;
      chatTabSelectGroup.classList.add('hidden');
      chatTargetTitle.textContent = activeTab.title || 'ChatGPT';
      chatTargetUrl.textContent = activeTab.url;
      chatTargetInfoBox.classList.remove('hidden');
      return { targetTab: activeTab };
    }

    if (chatgptTabs.length === 1) {
      const target = chatgptTabs[0];
      userSelectedTabId = target.id;
      chatTabSelectGroup.classList.add('hidden');
      chatTargetTitle.textContent = target.title || 'ChatGPT';
      chatTargetUrl.textContent = target.url;
      chatTargetInfoBox.classList.remove('hidden');
      return { targetTab: target };
    }

    chatTabSelectGroup.classList.remove('hidden');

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

  chatTabSelect.addEventListener('change', () => {
    const val = parseInt(chatTabSelect.value, 10);
    if (!isNaN(val)) {
      userSelectedTabId = val;
    }
    resolveTargetTab().catch(() => {});
  });

  try {
    await resolveTargetTab();
  } catch (e) {
    console.warn('Initial tab target query failed:', e);
  }

  // --- Helper: Read Master from Native Host ---
  async function loadMasterFile() {
    const targetPath = masterPathInput.value.trim();
    if (!targetPath) {
      throw new Error('Please specify a local Markdown Master file path first.');
    }

    setMasterStatus('loading', 'Reading Master...');
    const startTime = performance.now();

    const response = await browser.runtime.sendNativeMessage(HOST_NAME, {
      action: 'master.read',
      path: targetPath
    });

    const elapsedMs = Math.round(performance.now() - startTime);

    if (response && response.status === 'ok' && response.action === 'master.read') {
      cachedMasterContent = response.content;
      setMasterStatus('success', 'Master Loaded');
      metaFilename.textContent = response.target.name;
      metaFilesize.textContent = `${response.target.sizeBytes} bytes`;
      metaFilemtime.textContent = new Date(response.target.lastModified).toLocaleString();
      metaLatency.textContent = `${elapsedMs} ms`;
      masterMetaBox.classList.remove('hidden');
      masterContentPreview.textContent = response.content;
      masterContentBox.classList.remove('hidden');
      masterErrorBox.classList.add('hidden');
      return response.content;
    } else {
      setMasterStatus('error', response.code || 'Read Error');
      masterErrorBox.classList.remove('hidden');
      masterErrorText.textContent = `[${response.code || 'ERROR'}] ${response.error || 'Failed to read Master file'}`;
      throw new Error(response.error || 'Failed to read Master file');
    }
  }

  // --- Helper: Extract Conversation from ChatGPT Tab ---
  async function extractConversationFromTab() {
    setChatStatus('loading', 'Resolving Tab...');
    const resolution = await resolveTargetTab();

    if (!resolution.targetTab) {
      setChatStatus('error', 'No ChatGPT Tab');
      chatErrorBox.classList.remove('hidden');
      chatErrorText.textContent = resolution.error;
      throw new Error(resolution.error);
    }

    const targetTab = resolution.targetTab;
    setChatStatus('loading', 'Extracting...');

    let response = null;
    try {
      response = await browser.tabs.sendMessage(targetTab.id, {
        action: 'extract_chatgpt_conversation'
      });
    } catch (msgErr) {
      console.warn('Direct tabs.sendMessage failed, executing fallback injection:', msgErr.message);
      try {
        const execResults = await browser.scripting.executeScript({
          target: { tabId: targetTab.id },
          files: ['content/extractor.js']
        });
        if (execResults && execResults[0] && execResults[0].result && execResults[0].result.success) {
          response = execResults[0].result;
        } else {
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
      throw new Error(errMsg);
    }

    statTotal.textContent = response.stats.total;
    statUser.textContent = response.stats.user;
    statAssistant.textContent = response.stats.assistant;
    chatStatsBox.classList.remove('hidden');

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
    cachedConversationMessages = response.messages;
    return response.messages;
  }

  // --- Milestone 4: Master Reconciliation Action ---
  btnReconcile.addEventListener('click', async () => {
    setReconcileStatus('loading', 'Reconciling...');
    btnReconcile.disabled = true;
    reconcileErrorBox.classList.add('hidden');
    reconcileNoChangeBox.classList.add('hidden');
    reconcileProposalsBox.classList.add('hidden');
    reconcileProposalsList.innerHTML = '';

    try {
      // 1. Ensure Master is loaded
      let masterText = cachedMasterContent;
      if (!masterText) {
        masterText = await loadMasterFile();
      }

      // 2. Ensure Conversation is extracted
      let conversationTurns = cachedConversationMessages;
      if (!conversationTurns || conversationTurns.length === 0) {
        conversationTurns = await extractConversationFromTab();
      }

      if (!reconciliationEngine) {
        const defaultProvider = new window.LocalAIProviderBoundary.MockAIProvider();
        reconciliationEngine = new window.LocalAIReconciler.ReconciliationEngine(defaultProvider);
      }

      // 3. Execute Semantic Reconciliation
      const result = await reconciliationEngine.reconcile({
        masterText: masterText,
        conversationTurns: conversationTurns
      });

      // 4. Render Reconciliation Results
      if (result.noChangeRequired || result.proposals.length === 0) {
        setReconcileStatus('success', 'No Update Required');
        reconcileNoChangeBox.classList.remove('hidden');
        if (result.summary) {
          reconcileNoChangeDesc.textContent = result.summary;
        }
      } else {
        setReconcileStatus('success', `${result.proposals.length} Proposed`);
        reconcileSummaryText.textContent = result.summary || `Proposed ${result.proposals.length} change(s):`;
        reconcileProposalsList.innerHTML = '';

        for (const prop of result.proposals) {
          const card = document.createElement('div');
          card.className = 'proposal-card';
          card.dataset.id = prop.id;

          // Header: Target Section & Operation Badge
          const headerEl = document.createElement('div');
          headerEl.className = 'proposal-card-header';

          const sectionTitle = document.createElement('span');
          sectionTitle.className = 'proposal-section-name';
          sectionTitle.textContent = prop.targetSection;

          const opBadge = document.createElement('span');
          const opClass = prop.operation === 'ADD' ? 'badge-op-add' :
                          prop.operation === 'REMOVE' ? 'badge-op-remove' : 'badge-op-modify';
          opBadge.className = `badge-op ${opClass}`;
          opBadge.textContent = prop.operation;

          headerEl.appendChild(sectionTitle);
          headerEl.appendChild(opBadge);
          card.appendChild(headerEl);

          // Diff / Comparison Box
          const diffBox = document.createElement('div');
          diffBox.className = 'diff-box';

          if (prop.currentContent) {
            const currentPane = document.createElement('div');
            currentPane.className = 'diff-pane diff-pane-current';
            const curLabel = document.createElement('span');
            curLabel.className = 'diff-pane-label';
            curLabel.textContent = 'CURRENT';
            const curContent = document.createElement('div');
            curContent.className = 'diff-pane-content';
            curContent.textContent = prop.currentContent;
            currentPane.appendChild(curLabel);
            currentPane.appendChild(curContent);
            diffBox.appendChild(currentPane);
          }

          if (prop.proposedContent) {
            const proposedPane = document.createElement('div');
            proposedPane.className = 'diff-pane diff-pane-proposed';
            const propLabel = document.createElement('span');
            propLabel.className = 'diff-pane-label';
            propLabel.textContent = prop.operation === 'ADD' ? 'PROPOSED ADDITION' : 'PROPOSED';
            const propContent = document.createElement('div');
            propContent.className = 'diff-pane-content';
            propContent.textContent = prop.proposedContent;
            proposedPane.appendChild(propLabel);
            proposedPane.appendChild(propContent);
            diffBox.appendChild(proposedPane);
          }

          card.appendChild(diffBox);

          // Meta: Reason & Evidence
          const metaBox = document.createElement('div');
          metaBox.className = 'proposal-meta';

          if (prop.reason) {
            const reasonEl = document.createElement('div');
            reasonEl.className = 'proposal-reason';
            reasonEl.innerHTML = `<strong>Reason:</strong> ${prop.reason}`;
            metaBox.appendChild(reasonEl);
          }

          if (prop.evidence) {
            const evidenceEl = document.createElement('div');
            evidenceEl.className = 'proposal-evidence';
            evidenceEl.textContent = `Evidence: "${prop.evidence}"`;
            metaBox.appendChild(evidenceEl);
          }

          card.appendChild(metaBox);

          // Action Buttons: In-Memory Accept & Reject
          const actionsBox = document.createElement('div');
          actionsBox.className = 'proposal-actions';

          const btnAccept = document.createElement('button');
          btnAccept.className = 'btn-action btn-accept';
          btnAccept.textContent = 'Accept';

          const btnReject = document.createElement('button');
          btnReject.className = 'btn-action btn-reject';
          btnReject.textContent = 'Reject';

          btnAccept.addEventListener('click', () => {
            reconciliationEngine.setProposalReviewState(prop.id, 'accepted');
            card.classList.remove('state-rejected');
            card.classList.add('state-accepted');
            btnAccept.classList.add('active');
            btnReject.classList.remove('active');
          });

          btnReject.addEventListener('click', () => {
            reconciliationEngine.setProposalReviewState(prop.id, 'rejected');
            card.classList.remove('state-accepted');
            card.classList.add('state-rejected');
            btnReject.classList.add('active');
            btnAccept.classList.remove('active');
          });

          actionsBox.appendChild(btnReject);
          actionsBox.appendChild(btnAccept);
          card.appendChild(actionsBox);

          reconcileProposalsList.appendChild(card);
        }

        reconcileProposalsBox.classList.remove('hidden');
      }
    } catch (err) {
      setReconcileStatus('error', 'Reconciliation Failed');
      reconcileErrorBox.classList.remove('hidden');
      reconcileErrorText.textContent = `Reconciliation error:\n${err.message || err}`;
    } finally {
      btnReconcile.disabled = false;
    }
  });

  // --- Milestone 3: Read Current ChatGPT Conversation Action ---
  btnReadChat.addEventListener('click', async () => {
    btnReadChat.disabled = true;
    chatErrorBox.classList.add('hidden');
    chatStatsBox.classList.add('hidden');
    chatTranscriptBox.classList.add('hidden');
    chatMessagesList.innerHTML = '';

    try {
      await extractConversationFromTab();
    } catch (err) {
      chatErrorBox.classList.remove('hidden');
      chatErrorText.textContent = `Error during conversation extraction:\n${err.message || err}\n\nTip: If you recently reloaded the extension, please refresh (F5) the ChatGPT tab once so the content script can attach.`;
    } finally {
      btnReadChat.disabled = false;
    }
  });

  // --- Milestone 2: Read Project Master Action ---
  btnReadMaster.addEventListener('click', async () => {
    btnReadMaster.disabled = true;
    masterErrorBox.classList.add('hidden');
    masterMetaBox.classList.add('hidden');
    masterContentBox.classList.add('hidden');

    try {
      await loadMasterFile();
    } catch (err) {
      masterErrorBox.classList.remove('hidden');
      masterErrorText.textContent = err.message || 'Failed to read Master file';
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
        payload: { source: 'm4_popup_diagnostic', timestamp: Date.now() }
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
