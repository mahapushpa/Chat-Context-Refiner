/**
 * Local AI Project Context Manager - Popup Controller
 * Milestone 2: User-Selected Master Location & Controlled Native-Host Access
 */

'use strict';

const HOST_NAME = 'local_ai_context_manager';

document.addEventListener('DOMContentLoaded', async () => {
  // Master selection elements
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

  // Diagnostic Ping elements
  const btnPing = document.getElementById('btn-ping');
  const pingStatusDot = document.getElementById('ping-status-dot');
  const pingStatusText = document.getElementById('ping-status-text');
  const pingResultsBox = document.getElementById('ping-results-box');
  const pingResLog = document.getElementById('ping-res-log');

  // 1. Restore previously saved Master path from browser storage
  try {
    const stored = await browser.storage.local.get(['selectedMasterPath']);
    if (stored && stored.selectedMasterPath) {
      masterPathInput.value = stored.selectedMasterPath;
      setMasterStatus('idle', 'Path Saved');
    }
  } catch (err) {
    console.warn('Could not restore saved path from storage:', err);
  }

  // 2. Persist path changes to browser storage
  masterPathInput.addEventListener('input', () => {
    const currentPath = masterPathInput.value.trim();
    browser.storage.local.set({ selectedMasterPath: currentPath }).catch(() => {});
    if (currentPath === '') {
      setMasterStatus('idle', 'No Master Selected');
    } else {
      setMasterStatus('idle', 'Path Ready');
    }
  });

  function setMasterStatus(state, label) {
    masterStatusDot.className = 'dot';
    if (state === 'idle') {
      masterStatusDot.classList.add('dot-idle');
    } else if (state === 'loading') {
      masterStatusDot.classList.add('dot-loading');
    } else if (state === 'success') {
      masterStatusDot.classList.add('dot-success');
    } else if (state === 'error') {
      masterStatusDot.classList.add('dot-error');
    }
    masterStatusText.textContent = label;
  }

  function setPingStatus(state, label) {
    pingStatusDot.className = 'dot';
    if (state === 'idle') {
      pingStatusDot.classList.add('dot-idle');
    } else if (state === 'loading') {
      pingStatusDot.classList.add('dot-loading');
    } else if (state === 'success') {
      pingStatusDot.classList.add('dot-success');
    } else if (state === 'error') {
      pingStatusDot.classList.add('dot-error');
    }
    pingStatusText.textContent = label;
  }

  // 3. Handle Master Read action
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
        
        // Render metadata
        metaFilename.textContent = response.target.name;
        metaFilesize.textContent = `${response.target.sizeBytes} bytes`;
        metaFilemtime.textContent = new Date(response.target.lastModified).toLocaleString();
        metaLatency.textContent = `${elapsedMs} ms`;
        masterMetaBox.classList.remove('hidden');

        // Render content preview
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

  // 4. Handle Diagnostic Ping action
  btnPing.addEventListener('click', async () => {
    setPingStatus('loading', 'Connecting...');
    btnPing.disabled = true;
    pingResultsBox.classList.remove('hidden');
    pingResLog.textContent = 'Sending ping request...';

    const startTime = performance.now();

    try {
      const response = await browser.runtime.sendNativeMessage(HOST_NAME, {
        action: 'ping',
        payload: { source: 'm2_popup_diagnostic', timestamp: Date.now() }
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
