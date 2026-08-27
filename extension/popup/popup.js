/**
 * Local AI Project Context Manager - Popup Controller
 * Milestone 8: Checkpoint Persistence & Incremental Reconciliation
 */

'use strict';

const HOST_NAME = 'local_ai_context_manager';

document.addEventListener('DOMContentLoaded', async () => {
  // Milestone 7: Context Hydration Elements
  const btnHydrate = document.getElementById('btn-hydrate');
  const btnOpenChatGPT = document.getElementById('btn-open-chatgpt');
  const hydrationStatusDot = document.getElementById('hydration-status-dot');
  const hydrationStatusText = document.getElementById('hydration-status-text');
  const hydrationSuccessBox = document.getElementById('hydration-success-box');
  const hydrationSuccessDesc = document.getElementById('hydration-success-desc');
  const hydrationStatChars = document.getElementById('hydration-stat-chars');
  const hydrationStatWords = document.getElementById('hydration-stat-words');
  const hydrationStatTokens = document.getElementById('hydration-stat-tokens');
  const hydrationErrorBox = document.getElementById('hydration-error-box');
  const hydrationErrorText = document.getElementById('hydration-error-text');
  const hydrationPreviewDetails = document.getElementById('hydration-preview-details');
  const hydrationPreviewText = document.getElementById('hydration-preview-text');
  const btnCopyPreview = document.getElementById('btn-copy-preview');

  // Milestone 8 & 6 & 5 & 4: Master Reconciliation, Review & Write Elements
  const btnReconcile = document.getElementById('btn-reconcile');
  const btnReconcileFull = document.getElementById('btn-reconcile-full');
  const reconcileSliceBadge = document.getElementById('reconcile-slice-badge');
  const reconcileStatusDot = document.getElementById('reconcile-status-dot');
  const reconcileStatusText = document.getElementById('reconcile-status-text');
  const reconcileSuccessBox = document.getElementById('reconcile-success-box');
  const reconcileSuccessDesc = document.getElementById('reconcile-success-desc');
  const reconcileBackupMeta = document.getElementById('reconcile-backup-meta');
  const reconcileStaleBanner = document.getElementById('reconcile-stale-banner');
  const reconcileNoChangeBox = document.getElementById('reconcile-no-change-box');
  const reconcileNoChangeDesc = document.getElementById('reconcile-no-change-desc');
  const reconcileProposalsBox = document.getElementById('reconcile-proposals-box');
  const reconcileSummaryText = document.getElementById('reconcile-summary-text');
  const reconcileBaseHash = document.getElementById('reconcile-base-hash');
  const reconcileProposalsList = document.getElementById('reconcile-proposals-list');
  const btnApplyProposals = document.getElementById('btn-apply-proposals');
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

  // Milestone 6 & 2: Master Selection, Dialogs & Creation Elements
  const masterPathInput = document.getElementById('master-path-input');
  const btnBrowseMaster = document.getElementById('btn-browse-master');
  const btnNewMaster = document.getElementById('btn-new-master');
  const btnReadMaster = document.getElementById('btn-read-master');
  const btnCreateMaster = document.getElementById('btn-create-master');
  const masterNotFoundBox = document.getElementById('master-not-found-box');
  const masterStatusDot = document.getElementById('master-status-dot');
  const masterStatusText = document.getElementById('master-status-text');
  const masterMetaBox = document.getElementById('master-meta-box');
  const metaFilename = document.getElementById('meta-filename');
  const metaFilesize = document.getElementById('meta-filesize');
  const metaFilemtime = document.getElementById('meta-filemtime');
  const metaFilehash = document.getElementById('meta-filehash');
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

  // Initialize Hybrid Reconciliation Engine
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
    else if (state === 'stale') reconcileStatusDot.classList.add('dot-stale');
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

  function setHydrationStatus(state, label) {
    hydrationStatusDot.className = 'dot';
    if (state === 'idle') hydrationStatusDot.classList.add('dot-idle');
    else if (state === 'loading') hydrationStatusDot.classList.add('dot-loading');
    else if (state === 'success') hydrationStatusDot.classList.add('dot-success');
    else if (state === 'error') hydrationStatusDot.classList.add('dot-error');
    hydrationStatusText.textContent = label;
  }

  // --- Helper: Read Master from Native Host ---
  async function loadMasterFile() {
    const targetPath = masterPathInput.value.trim();
    if (!targetPath) {
      setMasterStatus('idle', 'No Master Selected');
      setReconcileStatus('idle', 'No Master');
      cachedMasterContent = null;
      if (masterMetaBox) masterMetaBox.classList.add('hidden');
      if (masterContentBox) masterContentBox.classList.add('hidden');
      masterNotFoundBox.classList.add('hidden');
      masterErrorBox.classList.add('hidden');
      reconcileNoChangeBox.classList.add('hidden');
      reconcileProposalsBox.classList.add('hidden');
      reconcileStaleBanner.classList.add('hidden');
      return null;
    }

    setMasterStatus('loading', 'Reading Master...');
    const startTime = performance.now();

    let response;
    try {
      response = await browser.runtime.sendNativeMessage(HOST_NAME, {
        action: 'master.read',
        path: targetPath
      });
    } catch (sendErr) {
      setMasterStatus('error', 'Host Error');
      setReconcileStatus('error', 'Host Unavailable');
      masterErrorBox.classList.remove('hidden');
      masterErrorText.textContent = `Native Host Communication Error: ${sendErr.message || sendErr}`;
      if (masterMetaBox) masterMetaBox.classList.add('hidden');
      if (masterContentBox) masterContentBox.classList.add('hidden');
      masterNotFoundBox.classList.add('hidden');
      reconcileNoChangeBox.classList.add('hidden');
      reconcileProposalsBox.classList.add('hidden');
      reconcileStaleBanner.classList.add('hidden');
      cachedMasterContent = null;
      return null;
    }

    const elapsedMs = Math.round(performance.now() - startTime);

    if (response && response.status === 'ok' && response.action === 'master.read') {
      cachedMasterContent = response.content;
      setMasterStatus('success', 'Master Loaded');
      if (reconcileStatusText.textContent === 'Master Unavailable' || reconcileStatusText.textContent === 'No Master' || reconcileStatusText.textContent === 'Host Unavailable') {
        setReconcileStatus('idle', 'Ready');
      }
      if (metaFilename) metaFilename.textContent = response.target.name;
      if (metaFilesize) metaFilesize.textContent = `${response.target.sizeBytes} bytes`;
      if (metaFilemtime) metaFilemtime.textContent = new Date(response.target.lastModified).toLocaleString();
      if (metaFilehash) {
        metaFilehash.textContent = response.target.hash ? `${response.target.hash.substring(0, 10)}...` : '--';
        metaFilehash.title = response.target.hash || '';
      }
      if (metaLatency) metaLatency.textContent = `${elapsedMs} ms`;
      if (masterMetaBox) masterMetaBox.classList.remove('hidden');
      if (masterContentPreview) masterContentPreview.textContent = response.content;
      if (masterContentBox) masterContentBox.classList.remove('hidden');
      masterErrorBox.classList.add('hidden');
      masterNotFoundBox.classList.add('hidden');
      return response.content;
    } else {
      cachedMasterContent = null;
      if (masterMetaBox) masterMetaBox.classList.add('hidden');
      if (masterContentBox) masterContentBox.classList.add('hidden');
      reconcileNoChangeBox.classList.add('hidden');
      reconcileProposalsBox.classList.add('hidden');
      reconcileStaleBanner.classList.add('hidden');

      const errCode = response?.code || 'READ_ERROR';
      const errMsg = response?.error || 'Failed to read Master file';

      if (errCode === 'FILE_NOT_FOUND') {
        setMasterStatus('error', 'FILE_NOT_FOUND');
        setReconcileStatus('idle', 'Master Unavailable');
        masterNotFoundBox.classList.remove('hidden');
        masterErrorBox.classList.add('hidden');
      } else {
        setMasterStatus('error', errCode);
        setReconcileStatus('idle', 'Master Unavailable');
        masterNotFoundBox.classList.add('hidden');
        masterErrorBox.classList.remove('hidden');
        masterErrorText.textContent = `[${errCode}] ${errMsg}`;
      }
      return null;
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

  // --- Helper: Render Proposal Cards in UI ---
  function renderProposals(result, isStale = false) {
    if (!result) {
      reconcileNoChangeBox.classList.add('hidden');
      reconcileProposalsBox.classList.add('hidden');
      reconcileStaleBanner.classList.add('hidden');
      btnApplyProposals.disabled = true;
      return;
    }

    if (result.noChangeRequired || !result.proposals || result.proposals.length === 0) {
      setReconcileStatus('success', 'No Update Required');
      reconcileNoChangeBox.classList.remove('hidden');
      reconcileProposalsBox.classList.add('hidden');
      reconcileStaleBanner.classList.add('hidden');
      btnApplyProposals.disabled = true;
      if (result && result.summary) {
        reconcileNoChangeDesc.textContent = result.summary;
      }
      return;
    }

    reconcileNoChangeBox.classList.add('hidden');
    reconcileProposalsBox.classList.remove('hidden');

    if (isStale) {
      setReconcileStatus('stale', 'Master Changed (Stale)');
      reconcileStaleBanner.classList.remove('hidden');
    } else {
      setReconcileStatus('success', `${result.proposals.length} Proposed`);
      reconcileStaleBanner.classList.add('hidden');
    }

    reconcileSummaryText.textContent = result.summary || `Proposed ${result.proposals.length} change(s):`;
    if (reconcileBaseHash) {
      if (result.baseMasterHash) {
        reconcileBaseHash.textContent = `Base: ${result.baseMasterHash.substring(0, 10)}...`;
        reconcileBaseHash.title = `SHA-256 Base Hash: ${result.baseMasterHash}`;
      } else {
        reconcileBaseHash.textContent = '';
      }
    }

    reconcileProposalsList.innerHTML = '';
    let acceptedCount = 0;

    for (const prop of result.proposals) {
      if (prop.reviewState === 'accepted') acceptedCount++;

      const card = document.createElement('div');
      card.className = 'proposal-card';
      card.dataset.id = prop.id;

      if (prop.reviewState === 'accepted') card.classList.add('state-accepted');
      else if (prop.reviewState === 'rejected') card.classList.add('state-rejected');
      if (isStale) card.classList.add('state-stale');

      // Header: Target Section & Operation Badge
      const headerEl = document.createElement('div');
      headerEl.className = 'proposal-card-header';

      const sectionTitle = document.createElement('span');
      sectionTitle.className = 'proposal-section-name';
      sectionTitle.textContent = prop.targetSection;

      const badgeGroup = document.createElement('div');
      badgeGroup.style.display = 'flex';
      badgeGroup.style.gap = '4px';
      badgeGroup.style.alignItems = 'center';

      const opBadge = document.createElement('span');
      const opClass = prop.operation === 'ADD' ? 'badge-op-add' :
                      prop.operation === 'REMOVE' ? 'badge-op-remove' : 'badge-op-modify';
      opBadge.className = `badge-op ${opClass}`;
      opBadge.textContent = prop.operation;
      badgeGroup.appendChild(opBadge);

      if (isStale) {
        const staleTag = document.createElement('span');
        staleTag.className = 'badge-op badge-stale';
        staleTag.textContent = 'STALE';
        badgeGroup.appendChild(staleTag);
      }

      headerEl.appendChild(sectionTitle);
      headerEl.appendChild(badgeGroup);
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

      // Meta: Reason & Chat Evidence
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
        const chatStrong = document.createElement('strong');
        chatStrong.textContent = 'Chat: ';
        evidenceEl.appendChild(chatStrong);
        const chatText = document.createElement('span');
        chatText.textContent = `"${prop.evidence}"`;
        evidenceEl.appendChild(chatText);
        metaBox.appendChild(evidenceEl);
      }

      card.appendChild(metaBox);

      // Action Buttons: In-Memory Accept & Reject
      const actionsBox = document.createElement('div');
      actionsBox.className = 'proposal-actions';

      const btnAccept = document.createElement('button');
      btnAccept.className = 'btn-action btn-accept';
      btnAccept.textContent = 'Accept';
      if (prop.reviewState === 'accepted') btnAccept.classList.add('active');

      if (isStale) {
        btnAccept.disabled = true;
        btnAccept.title = 'Master has been modified since proposal generation. Please run Update Master again.';
      }

      const btnReject = document.createElement('button');
      btnReject.className = 'btn-action btn-reject';
      btnReject.textContent = 'Reject';
      if (prop.reviewState === 'rejected') btnReject.classList.add('active');

      btnAccept.addEventListener('click', async () => {
        try {
          // Re-verify staleness against current Master text
          if (cachedMasterContent) {
            const staleness = await window.LocalAIReconciler.validateProposalStaleness(
              reconciliationEngine.getLastResult()?.baseMasterHash,
              cachedMasterContent
            );
            if (staleness.isStale) {
              renderProposals(reconciliationEngine.getLastResult(), true);
              return;
            }
          }

          await reconciliationEngine.setProposalReviewState(prop.id, 'accepted', cachedMasterContent);
          card.classList.remove('state-rejected');
          card.classList.add('state-accepted');
          btnAccept.classList.add('active');
          btnReject.classList.remove('active');

          // Persist updated proposal state
          const serialized = reconciliationEngine.serializeProposalData();
          browser.storage.local.set({ activeProposalData: serialized }).catch(() => {});
          updateApplyButtonState();
        } catch (err) {
          reconcileErrorBox.classList.remove('hidden');
          reconcileErrorText.textContent = err.message || 'Error updating review state';
        }
      });

      btnReject.addEventListener('click', async () => {
        try {
          await reconciliationEngine.setProposalReviewState(prop.id, 'rejected');
          card.classList.remove('state-accepted');
          card.classList.add('state-rejected');
          btnReject.classList.add('active');
          btnAccept.classList.remove('active');

          // Persist updated proposal state
          const serialized = reconciliationEngine.serializeProposalData();
          browser.storage.local.set({ activeProposalData: serialized }).catch(() => {});
          updateApplyButtonState();
        } catch (err) {
          console.warn('Error rejecting proposal:', err);
        }
      });

      actionsBox.appendChild(btnReject);
      actionsBox.appendChild(btnAccept);
      card.appendChild(actionsBox);

      reconcileProposalsList.appendChild(card);
    }

    function updateApplyButtonState() {
      const currentProps = reconciliationEngine ? reconciliationEngine.getProposals() : [];
      const numAccepted = currentProps.filter(p => p.reviewState === 'accepted').length;
      const numRejected = currentProps.filter(p => p.reviewState === 'rejected').length;
      const allRejected = currentProps.length > 0 && numRejected === currentProps.length;

      if (numAccepted > 0 && !isStale) {
        setReconcileStatus('success', `${numAccepted} of ${currentProps.length} Accepted`);
        reconcileSummaryText.textContent = `Proposed Changes (${numAccepted} accepted):`;
        btnApplyProposals.disabled = false;
        btnApplyProposals.querySelector('.btn-text').textContent = `Apply ${numAccepted} Accepted Change(s) to Master`;
      } else if (allRejected) {
        if (currentProps.length === 1) {
          setReconcileStatus('idle', 'Proposal Rejected');
          reconcileSummaryText.textContent = 'No changes will be applied.';
        } else {
          setReconcileStatus('idle', 'All Proposals Rejected');
          reconcileSummaryText.textContent = 'All proposals rejected — No changes will be applied.';
        }
        btnApplyProposals.disabled = true;
        btnApplyProposals.querySelector('.btn-text').textContent = 'Apply Accepted Changes to Master';
      } else {
        if (!isStale) {
          setReconcileStatus('success', `${currentProps.length} Proposed`);
          reconcileSummaryText.textContent = result.summary || `Proposed ${currentProps.length} change(s):`;
        }
        btnApplyProposals.disabled = true;
        btnApplyProposals.querySelector('.btn-text').textContent = 'Apply Accepted Changes to Master';
      }
    }

    updateApplyButtonState();
  }

  // --- Restore Saved State (Master Path & Active Proposals) from Storage ---
  try {
    const stored = await browser.storage.local.get(['selectedMasterPath', 'activeProposalData']);
    if (stored && stored.selectedMasterPath) {
      masterPathInput.value = stored.selectedMasterPath;
      await loadMasterFile();
    }

    if (stored && stored.activeProposalData && reconciliationEngine) {
      reconciliationEngine.deserializeProposalData(stored.activeProposalData);
      const restoredResult = reconciliationEngine.getLastResult();

      if (restoredResult) {
        let isStale = false;
        if (cachedMasterContent) {
          const staleness = await window.LocalAIReconciler.validateProposalStaleness(
            restoredResult.baseMasterHash,
            cachedMasterContent
          );
          isStale = staleness.isStale;
        }
        renderProposals(restoredResult, isStale);
      }
    }
  } catch (err) {
    console.warn('Could not restore state from storage:', err);
  }

  // Listen for storage changes from persistent picker window
  browser.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.selectedMasterPath) {
      const newPath = changes.selectedMasterPath.newValue;
      if (newPath) {
        masterPathInput.value = newPath;
        loadMasterFile();
      }
    }
  });

  // Handle Manual Path Input Typing
  masterPathInput.addEventListener('input', () => {
    const currentPath = masterPathInput.value.trim();
    cachedMasterContent = null;
    masterNotFoundBox.classList.add('hidden');
    masterErrorBox.classList.add('hidden');
    browser.storage.local.set({ selectedMasterPath: currentPath }).catch(() => {});
    if (currentPath === '') {
      setMasterStatus('idle', 'No Master Selected');
    } else {
      setMasterStatus('idle', 'Path Ready');
    }
  });

  // Record current window ID if running in a standalone popup window
  try {
    const currentWin = await browser.windows.getCurrent();
    if (currentWin && currentWin.type === 'popup') {
      browser.storage.local.set({ activeControlPanelWindowId: currentWin.id }).catch(() => {});
    }
  } catch (e) {}

  // Helper: Open or reuse single persistent window for native dialogs
  async function openPersistentPicker(action) {
    const targetUrl = browser.runtime.getURL(`pages/master-picker.html?action=${action}`);

    try {
      const currentWin = await browser.windows.getCurrent();
      const stored = await browser.storage.local.get(['activeControlPanelWindowId']);

      // 1. If currently inside the standalone extension window, navigate in-place!
      if (currentWin && (currentWin.type === 'popup' || (stored && stored.activeControlPanelWindowId === currentWin.id))) {
        await browser.storage.local.set({ activeControlPanelWindowId: currentWin.id });
        window.location.href = targetUrl;
        return;
      }

      // 2. If an existing standalone window is already open, reuse and focus it!
      if (stored && stored.activeControlPanelWindowId) {
        try {
          const existingWin = await browser.windows.get(stored.activeControlPanelWindowId, { populate: true });
          if (existingWin) {
            if (existingWin.tabs && existingWin.tabs.length > 0) {
              await browser.tabs.update(existingWin.tabs[0].id, { url: targetUrl });
            }
            await browser.windows.update(stored.activeControlPanelWindowId, { focused: true });
            return;
          }
        } catch (e) {
          // Stored window ID is no longer open
        }
      }

      // 3. Otherwise create a single new standalone window and record its ID
      const newWin = await browser.windows.create({
        url: targetUrl,
        type: 'popup',
        width: 480,
        height: 600
      });
      await browser.storage.local.set({ activeControlPanelWindowId: newWin.id });
    } catch (err) {
      window.location.href = targetUrl;
    }
  }

  // --- Milestone 6: Browse Existing Master via Persistent Native Dialog Window ---
  btnBrowseMaster.addEventListener('click', async () => {
    await openPersistentPicker('browse');
  });

  // --- Milestone 6: New Master File via Persistent Native Dialog Window ---
  btnNewMaster.addEventListener('click', async () => {
    await openPersistentPicker('new');
  });

  // --- Milestone 6 & 2: Read Master Action ---
  btnReadMaster.addEventListener('click', async () => {
    btnReadMaster.disabled = true;
    reconcileSuccessBox.classList.add('hidden');

    try {
      const masterText = await loadMasterFile();

      // If active proposal exists, check staleness against newly read Master
      if (masterText && reconciliationEngine && reconciliationEngine.getLastResult()) {
        const lastRes = reconciliationEngine.getLastResult();
        const staleness = await window.LocalAIReconciler.validateProposalStaleness(
          lastRes.baseMasterHash,
          masterText
        );
        renderProposals(lastRes, staleness.isStale);
      }
    } catch (err) {
      masterErrorBox.classList.remove('hidden');
      masterErrorText.textContent = err.message || 'Failed to read Master file';
    } finally {
      btnReadMaster.disabled = false;
    }
  });

  // --- Milestone 6: Create Standard Master from Warning Box Prompt ---
  btnCreateMaster.addEventListener('click', async () => {
    const targetPath = masterPathInput.value.trim();
    if (!targetPath) return;

    btnCreateMaster.disabled = true;
    setMasterStatus('loading', 'Creating Master Template...');

    try {
      const response = await browser.runtime.sendNativeMessage(HOST_NAME, {
        action: 'master.create',
        path: targetPath
      });

      if (response && response.status === 'ok') {
        if (window.LocalAICheckpointManager) {
          const storageKey = window.LocalAICheckpointManager.getCheckpointStorageKey(targetPath);
          await browser.storage.local.remove([storageKey]);
        }
        masterNotFoundBox.classList.add('hidden');
        await browser.storage.local.set({ selectedMasterPath: targetPath });
        await loadMasterFile();
      } else {
        setMasterStatus('error', response?.code || 'Create Failed');
        masterErrorBox.classList.remove('hidden');
        masterErrorText.textContent = `[${response?.code || 'ERROR'}] ${response?.error || 'Failed to create Master'}`;
      }
    } catch (err) {
      setMasterStatus('error', 'Create Failed');
      masterErrorBox.classList.remove('hidden');
      masterErrorText.textContent = `[CREATE_FAILED] ${err.message || err}`;
    } finally {
      btnCreateMaster.disabled = false;
    }
  });

  let userSelectedTabId = null;

  async function queryAllBrowserTabs() {
    let allTabs = [];
    try {
      allTabs = await browser.tabs.query({});
    } catch (e) {
      allTabs = [];
    }
    return (allTabs || []).filter(t => t.url && !t.url.startsWith('moz-extension://'));
  }

  async function resolveTargetTab() {
    const browserTabs = await queryAllBrowserTabs();

    // Identify active browsing tab in the normal Firefox window
    let activeBrowsingTab = null;
    try {
      const normalWindows = await browser.windows.getAll({ populate: true, windowTypes: ['normal'] });
      const focusedNormal = normalWindows.find(w => w.focused) || normalWindows[0] || null;
      if (focusedNormal && focusedNormal.tabs) {
        activeBrowsingTab = focusedNormal.tabs.find(t => t.active) || null;
      }
    } catch (e) {
      activeBrowsingTab = browserTabs.find(t => t.active) || null;
    }

    const chatgptTabs = browserTabs.filter(t => 
      t.url && (t.url.startsWith('https://chatgpt.com') || t.url.startsWith('https://chat.openai.com'))
    );

    if (chatgptTabs.length === 0) {
      userSelectedTabId = null;
      const activeUrl = activeBrowsingTab?.url || 'No active web page';
      chatTargetTitle.textContent = activeBrowsingTab?.title || 'Non-ChatGPT Tab';
      chatTargetUrl.textContent = activeUrl;
      chatTargetInfoBox.classList.remove('hidden');
      chatTabSelectGroup.classList.add('hidden');

      return {
        targetTab: null,
        error: `[NO_CHATGPT_TAB] No open ChatGPT tab found in browser.\n\nActive Tab URL: ${activeUrl}\nPlease open a conversation on chatgpt.com or chat.openai.com.`
      };
    }

    const isActiveChatGPT = activeBrowsingTab && (
      activeBrowsingTab.url.startsWith('https://chatgpt.com') || 
      activeBrowsingTab.url.startsWith('https://chat.openai.com')
    );

    if (isActiveChatGPT) {
      userSelectedTabId = activeBrowsingTab.id;
      chatTabSelectGroup.classList.add('hidden');
      chatTargetTitle.textContent = activeBrowsingTab.title || 'ChatGPT';
      chatTargetUrl.textContent = activeBrowsingTab.url;
      chatTargetInfoBox.classList.remove('hidden');
      return { targetTab: activeBrowsingTab };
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

  // --- Milestone 6: Apply Accepted Changes to Master Action ---
  btnApplyProposals.addEventListener('click', async () => {
    btnApplyProposals.disabled = true;
    setReconcileStatus('loading', 'Applying Changes...');
    reconcileSuccessBox.classList.add('hidden');
    reconcileErrorBox.classList.add('hidden');

    try {
      const targetPath = masterPathInput.value.trim();
      if (!targetPath) {
        throw new Error('No Master file path specified.');
      }

      // Step 1: Ensure current Master is loaded
      let masterText = cachedMasterContent;
      if (!masterText) {
        masterText = await loadMasterFile();
      }

      if (!masterText) {
        throw new Error('No valid Master file loaded. Please select or create a Master file first.');
      }

      const lastResult = reconciliationEngine ? reconciliationEngine.getLastResult() : null;
      if (!lastResult || !lastResult.baseMasterHash) {
        throw new Error('No active reconciliation session found. Please reconcile first.');
      }

      // Step 2: Assemble new Master content from accepted proposals
      const currentProposals = reconciliationEngine ? reconciliationEngine.getProposals() : [];
      const numAccepted = currentProposals.filter(p => p.reviewState === 'accepted').length;
      if (numAccepted === 0) {
        throw new Error('No proposals were marked as Accepted.');
      }

      const assembleRes = window.LocalAIAssembler.applyProposalsToMaster(masterText, currentProposals);

      if (!assembleRes.modified) {
        // Safe Idempotent No-Op: Master already contains all accepted proposals
        setReconcileStatus('success', 'Up to Date');
        reconcileNoChangeBox.classList.remove('hidden');
        reconcileNoChangeDesc.textContent = 'Master already contains the accepted information. No disk changes were required.';
        reconcileProposalsBox.classList.add('hidden');
        browser.storage.local.remove(['activeProposalData']).catch(() => {});
        return;
      }

      // Step 3: Send atomic write request to Native Host with baseMasterHash
      const response = await browser.runtime.sendNativeMessage(HOST_NAME, {
        action: 'master.write',
        path: targetPath,
        content: assembleRes.assembledText,
        baseMasterHash: lastResult.baseMasterHash
      });

      if (response && response.status === 'ok' && response.action === 'master.write') {
        // Step 4: Update UI and state
        cachedMasterContent = assembleRes.assembledText;
        setMasterStatus('success', 'Master Updated');
        if (metaFilename) metaFilename.textContent = response.target.name;
        if (metaFilesize) metaFilesize.textContent = `${response.target.sizeBytes} bytes`;
        if (metaFilemtime) metaFilemtime.textContent = new Date(response.target.lastModified).toLocaleString();
        if (metaFilehash) {
          metaFilehash.textContent = response.target.hash ? `${response.target.hash.substring(0, 10)}...` : '--';
          metaFilehash.title = response.target.hash || '';
        }
        if (masterContentPreview) masterContentPreview.textContent = assembleRes.assembledText;
        if (masterMetaBox) masterMetaBox.classList.remove('hidden');
        if (masterContentBox) masterContentBox.classList.remove('hidden');

        // Step 5: Show Success Confirmation Box
        reconcileSuccessBox.classList.remove('hidden');
        reconcileSuccessDesc.textContent = 'Master updated.';
        if (reconcileBackupMeta) {
          reconcileBackupMeta.textContent = '';
        }

        setReconcileStatus('success', 'Master Updated');

        // Milestone 8: Advance Checkpoint upon successful Master commit
        if (lastResult && lastResult.evaluatedRange && lastResult.evaluatedRange.evaluatedFully && cachedConversationMessages) {
          await saveCheckpointRecord(targetPath, cachedConversationMessages, lastResult.evaluatedRange.toIndex, response.target.hash);
        }

        // Clear active proposal data from storage now that changes are committed
        browser.storage.local.remove(['activeProposalData']).catch(() => {});
        reconcileProposalsBox.classList.add('hidden');
      } else {
        throw new Error(response.error || 'Native host failed to safely write Master file');
      }
    } catch (err) {
      setReconcileStatus('error', 'Write Error');
      reconcileErrorBox.classList.remove('hidden');
      reconcileErrorText.textContent = `Failed to apply changes:\n${err.message || err}`;
    } finally {
      btnApplyProposals.disabled = false;
    }
  });

  // --- Milestone 8 Checkpoint Helpers ---
  async function getStoredCheckpoint(masterPath) {
    if (!masterPath || !window.LocalAICheckpointManager) return null;
    const storageKey = window.LocalAICheckpointManager.getCheckpointStorageKey(masterPath);
    try {
      const stored = await browser.storage.local.get([storageKey]);
      return stored && stored[storageKey] ? stored[storageKey] : null;
    } catch (e) {
      return null;
    }
  }

  async function saveCheckpointRecord(masterPath, conversationTurns, lastTurnIndex, baseMasterHash) {
    if (!masterPath || !window.LocalAICheckpointManager || !conversationTurns) return;
    try {
      const checkpoint = window.LocalAICheckpointManager.createCheckpoint(
        masterPath,
        conversationTurns,
        lastTurnIndex,
        baseMasterHash
      );
      const storageKey = window.LocalAICheckpointManager.getCheckpointStorageKey(masterPath);
      await browser.storage.local.set({ [storageKey]: checkpoint });
    } catch (e) {
      console.warn('Failed to save checkpoint:', e);
    }
  }

  // --- Milestone 8 & 5 & 4: Master Reconciliation Core Action ---
  async function executeMasterReconciliation(forceFull = false) {
    setReconcileStatus('loading', 'Reconciling...');
    btnReconcile.disabled = true;
    btnReconcileFull.disabled = true;
    reconcileSuccessBox.classList.add('hidden');
    reconcileErrorBox.classList.add('hidden');
    reconcileNoChangeBox.classList.add('hidden');
    reconcileProposalsBox.classList.add('hidden');
    reconcileStaleBanner.classList.add('hidden');
    if (reconcileSliceBadge) reconcileSliceBadge.classList.add('hidden');
    reconcileProposalsList.innerHTML = '';

    try {
      // 1. Freshly acquire current ChatGPT conversation from active tab
      const conversationTurns = await extractConversationFromTab();
      if (!conversationTurns || conversationTurns.length === 0) {
        throw new Error('No conversation turns were extracted from the active ChatGPT tab.');
      }

      // 2. Read current Master from disk
      const masterText = await loadMasterFile();
      if (!masterText) {
        throw new Error('No valid Master file loaded. Please select or create a Master file first.');
      }

      if (!reconciliationEngine) {
        const defaultProvider = new window.LocalAIProviderBoundary.MockAIProvider();
        reconciliationEngine = new window.LocalAIReconciler.ReconciliationEngine(defaultProvider);
      }

      const targetPath = masterPathInput.value.trim();
      let turnsToReconcile = conversationTurns;
      let sliceInfo = {
        isIncremental: false,
        fromIndex: 0,
        toIndex: conversationTurns.length - 1,
        totalTurns: conversationTurns.length
      };

      // 3. Milestone 8: Checkpoint & Incremental Slicing Evaluation
      if (!forceFull && window.LocalAICheckpointManager) {
        const checkpoint = await getStoredCheckpoint(targetPath);
        let currentMasterHash = '';
        if (window.LocalAIReconciler && typeof window.LocalAIReconciler.computeMasterHash === 'function') {
          currentMasterHash = await window.LocalAIReconciler.computeMasterHash(masterText);
        }
        const sliceResult = window.LocalAICheckpointManager.evaluateIncrementalSlice(conversationTurns, checkpoint, currentMasterHash);

        if (sliceResult.isUpToDate) {
          // Zero new turns fast-path: conversation already synchronized through current turn
          setReconcileStatus('success', 'Up to Date');
          if (reconcileSliceBadge) {
            reconcileSliceBadge.textContent = 'Up to Date';
            reconcileSliceBadge.classList.remove('hidden');
          }
          reconcileNoChangeBox.classList.remove('hidden');
          reconcileNoChangeDesc.textContent = `Conversation is up to date (${conversationTurns.length} turns evaluated). No new turns since last sync.`;
          btnApplyProposals.disabled = true;
          return;
        }

        if (sliceResult.isIncremental) {
          turnsToReconcile = sliceResult.turns;
          sliceInfo = {
            isIncremental: true,
            fromIndex: sliceResult.fromIndex,
            toIndex: sliceResult.toIndex,
            totalTurns: sliceResult.totalTurns
          };
          if (reconcileSliceBadge) {
            reconcileSliceBadge.textContent = `Incremental (Turns ${sliceResult.fromIndex + 1}–${sliceResult.toIndex + 1})`;
            reconcileSliceBadge.classList.remove('hidden');
          }
        } else {
          if (reconcileSliceBadge) {
            reconcileSliceBadge.textContent = `Full Scan (Turns 1–${conversationTurns.length})`;
            reconcileSliceBadge.classList.remove('hidden');
          }
        }
      } else {
        if (reconcileSliceBadge) {
          reconcileSliceBadge.textContent = `Full Scan (Turns 1–${conversationTurns.length})`;
          reconcileSliceBadge.classList.remove('hidden');
        }
      }

      // 4. Execute Semantic Reconciliation
      const result = await reconciliationEngine.reconcile({
        masterText: masterText,
        conversationTurns: turnsToReconcile,
        masterPath: targetPath,
        sliceInfo: sliceInfo
      });

      // 5. Persist result in browser local storage
      const serialized = reconciliationEngine.serializeProposalData();
      browser.storage.local.set({ activeProposalData: serialized }).catch(() => {});

      // 6. Milestone 8: Advance Checkpoint after noChangeRequired only when complete range evaluated
      if (result.noChangeRequired && result.evaluatedRange && result.evaluatedRange.evaluatedFully) {
        await saveCheckpointRecord(targetPath, conversationTurns, result.evaluatedRange.toIndex, result.baseMasterHash);
      }

      // 7. Render Reconciliation Results
      renderProposals(result, false);
    } catch (err) {
      setReconcileStatus('error', 'Reconciliation Failed');
      reconcileErrorBox.classList.remove('hidden');
      reconcileErrorText.textContent = `Reconciliation error:\n${err.message || err}`;
    } finally {
      btnReconcile.disabled = false;
      btnReconcileFull.disabled = false;
    }
  }

  btnReconcile.addEventListener('click', () => {
    executeMasterReconciliation(false);
  });

  btnReconcileFull.addEventListener('click', () => {
    executeMasterReconciliation(true);
  });

  // --- Milestone 7: Context Hydration (New Chat) Action ---
  btnHydrate.addEventListener('click', async () => {
    btnHydrate.disabled = true;
    setHydrationStatus('loading', 'Reading Master from Disk...');
    hydrationSuccessBox.classList.add('hidden');
    hydrationErrorBox.classList.add('hidden');
    hydrationPreviewDetails.classList.add('hidden');

    try {
      const targetPath = masterPathInput.value.trim();
      if (!targetPath) {
        setHydrationStatus('error', 'No Master Selected');
        hydrationErrorBox.classList.remove('hidden');
        hydrationErrorText.textContent = '[NO_MASTER_SELECTED] Please select or create a Project Master file first.';
        return;
      }

      // Live disk read from Native Messaging Host (cached content is not authoritative for hydration)
      const startTime = performance.now();
      let response;
      try {
        response = await browser.runtime.sendNativeMessage(HOST_NAME, {
          action: 'master.read',
          path: targetPath
        });
      } catch (sendErr) {
        setHydrationStatus('error', 'Host Error');
        hydrationErrorBox.classList.remove('hidden');
        hydrationErrorText.textContent = `Native Host Communication Error: ${sendErr.message || sendErr}`;
        return;
      }

      const elapsedMs = Math.round(performance.now() - startTime);

      if (response && response.status === 'ok' && response.action === 'master.read') {
        // Update live cache and UI metadata to keep Master card synchronized
        cachedMasterContent = response.content;
        if (metaFilename) metaFilename.textContent = response.target.name;
        if (metaFilesize) metaFilesize.textContent = `${response.target.sizeBytes} bytes`;
        if (metaFilemtime) metaFilemtime.textContent = new Date(response.target.lastModified).toLocaleString();
        if (metaFilehash) {
          metaFilehash.textContent = response.target.hash ? `${response.target.hash.substring(0, 10)}...` : '--';
          metaFilehash.title = response.target.hash || '';
        }
        if (metaLatency) metaLatency.textContent = `${elapsedMs} ms`;
        if (masterContentPreview) masterContentPreview.textContent = response.content;
        if (masterMetaBox) masterMetaBox.classList.remove('hidden');
        if (masterContentBox) masterContentBox.classList.remove('hidden');
        masterNotFoundBox.classList.add('hidden');
        masterErrorBox.classList.add('hidden');
        setMasterStatus('success', 'Master Loaded');

        // Deterministic hydration packaging via Hydration Engine
        const hydrationRes = window.LocalAIHydrationEngine.formatHydrationPayload(response.content, {
          filename: response.target.name,
          path: targetPath
        });

        // Copy formatted context to system clipboard
        await navigator.clipboard.writeText(hydrationRes.formattedContext);

        // Update Informational stats (informational only; do not restrict hydration)
        hydrationStatChars.textContent = hydrationRes.stats.charCount.toLocaleString();
        hydrationStatWords.textContent = hydrationRes.stats.wordCount.toLocaleString();
        hydrationStatTokens.textContent = `~${hydrationRes.stats.estimatedTokens.toLocaleString()}`;

        // Populate read-only preview textarea
        hydrationPreviewText.value = hydrationRes.formattedContext;

        hydrationSuccessBox.classList.remove('hidden');
        hydrationPreviewDetails.classList.remove('hidden');
        setHydrationStatus('success', `Copied (~${hydrationRes.stats.estimatedTokens.toLocaleString()} tokens)`);
      } else {
        // Reuse existing Native Host error handling
        const errCode = response?.code || 'READ_ERROR';
        const errMsg = response?.error || 'Failed to read Master file from disk';
        setHydrationStatus('error', errCode);
        hydrationErrorBox.classList.remove('hidden');
        hydrationErrorText.textContent = `[${errCode}] ${errMsg}`;

        if (errCode === 'FILE_NOT_FOUND') {
          masterNotFoundBox.classList.remove('hidden');
        }
      }
    } catch (err) {
      setHydrationStatus('error', 'Hydration Failed');
      hydrationErrorBox.classList.remove('hidden');
      hydrationErrorText.textContent = `Hydration error:\n${err.message || err}`;
    } finally {
      btnHydrate.disabled = false;
    }
  });

  // --- Milestone 7: Convenience Shortcut - Open New ChatGPT Tab ---
  btnOpenChatGPT.addEventListener('click', () => {
    browser.tabs.create({ url: 'https://chatgpt.com/' });
  });

  // --- Milestone 7: Copy From Read-Only Preview ---
  btnCopyPreview.addEventListener('click', async () => {
    const textToCopy = hydrationPreviewText.value;
    if (!textToCopy) return;

    try {
      await navigator.clipboard.writeText(textToCopy);
      const btnText = btnCopyPreview.querySelector('.btn-text');
      const originalText = btnText.textContent;
      btnText.textContent = '✓ Copied!';
      setTimeout(() => {
        btnText.textContent = originalText;
      }, 1500);
    } catch (err) {
      console.warn('Clipboard write failed:', err);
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
        payload: { source: 'm6_popup_diagnostic', timestamp: Date.now() }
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
