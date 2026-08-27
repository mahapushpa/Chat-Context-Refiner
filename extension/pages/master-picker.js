/**
 * Local AI Project Context Manager - Persistent Master File Picker Controller
 * Milestone 6: Safe Native File Selection & Creation Window with Single-Window Reusability
 */

'use strict';

const HOST_NAME = 'local_ai_context_manager';

document.addEventListener('DOMContentLoaded', async () => {
  const pickerTitle = document.getElementById('picker-title');
  const pickerStatusDot = document.getElementById('picker-status-dot');
  const pickerStatusText = document.getElementById('picker-status-text');
  const pickerMsg = document.getElementById('picker-msg');
  const pickerPathBox = document.getElementById('picker-path-box');
  const pickerMetaBox = document.getElementById('picker-meta-box');
  const pickerSizeVal = document.getElementById('picker-size-val');
  const pickerHashVal = document.getElementById('picker-hash-val');
  const btnPickerContinue = document.getElementById('btn-picker-continue');
  const btnPickerRetry = document.getElementById('btn-picker-retry');
  const btnPickerClose = document.getElementById('btn-picker-close');

  const urlParams = new URLSearchParams(window.location.search);
  const mode = urlParams.get('action') || 'browse'; // 'browse' | 'new'

  let redirectTimeout = null;

  // Track current window ID for single-window reuse
  try {
    const currentWin = await browser.windows.getCurrent();
    if (currentWin && currentWin.id && currentWin.type === 'popup') {
      await browser.storage.local.set({ activeControlPanelWindowId: currentWin.id });
    }
  } catch (e) {}

  function setStatus(state, label) {
    pickerStatusDot.className = 'dot';
    if (state === 'loading') pickerStatusDot.classList.add('dot-loading');
    else if (state === 'success') pickerStatusDot.classList.add('dot-success');
    else if (state === 'error') pickerStatusDot.classList.add('dot-error');
    else if (state === 'idle') pickerStatusDot.classList.add('dot-idle');
    pickerStatusText.textContent = label;
  }

  function returnToControlPanel() {
    if (redirectTimeout) clearTimeout(redirectTimeout);
    window.location.href = '../popup/popup.html';
  }

  async function executeDialog() {
    setStatus('loading', 'Waiting for Dialog...');
    btnPickerRetry.classList.add('hidden');
    btnPickerContinue.classList.add('hidden');
    pickerPathBox.classList.add('hidden');
    pickerMetaBox.classList.add('hidden');

    try {
      if (mode === 'new') {
        pickerTitle.textContent = 'Create New Master';
        pickerMsg.textContent = 'Opening Windows Save Dialog. Please choose a folder and file name for your new Master (.md).';

        // Step 1: Open Save File Dialog
        const saveRes = await browser.runtime.sendNativeMessage(HOST_NAME, {
          action: 'dialog.saveFile'
        });

        if (saveRes && saveRes.status === 'ok' && saveRes.path) {
          const targetPath = saveRes.path;
          setStatus('loading', 'Creating Master Template...');
          pickerMsg.textContent = 'Creating standard technical baseline template...';

          // Step 2: Call master.create
          const createRes = await browser.runtime.sendNativeMessage(HOST_NAME, {
            action: 'master.create',
            path: targetPath
          });

          if (createRes && (createRes.status === 'ok' || createRes.code === 'FILE_ALREADY_EXISTS')) {
            if (createRes.status === 'ok' && window.LocalAICheckpointManager) {
              const storageKey = window.LocalAICheckpointManager.getCheckpointStorageKey(targetPath);
              await browser.storage.local.remove([storageKey]);
            }
            // Save path to local storage
            await browser.storage.local.set({ selectedMasterPath: targetPath });

            // Step 3: Verify read
            const readRes = await browser.runtime.sendNativeMessage(HOST_NAME, {
              action: 'master.read',
              path: targetPath
            });

            setStatus('success', 'Master Created');
            pickerMsg.textContent = '✓ Standard Master template created and loaded. Transitioning to Control Panel...';
            pickerPathBox.textContent = targetPath;
            pickerPathBox.classList.remove('hidden');

            if (readRes && readRes.target) {
              pickerSizeVal.textContent = `${readRes.target.sizeBytes} bytes`;
              pickerHashVal.textContent = readRes.target.hash ? `${readRes.target.hash.substring(0, 12)}...` : '--';
              pickerMetaBox.classList.remove('hidden');
            }

            btnPickerContinue.classList.remove('hidden');
            btnPickerClose.classList.add('hidden');

            // Seamless transition to the full control panel
            redirectTimeout = setTimeout(returnToControlPanel, 800);
          } else {
            throw new Error(createRes?.error || 'Failed to create Master file');
          }
        } else {
          // User pressed Cancel in native Save dialog: Return to Control Panel unchanged
          returnToControlPanel();
        }
      } else {
        pickerTitle.textContent = 'Browse Existing Master';
        pickerMsg.textContent = 'Opening Windows Open File Dialog. Please select an existing Markdown Master file (.md).';

        // Step 1: Open Open File Dialog
        const pickRes = await browser.runtime.sendNativeMessage(HOST_NAME, {
          action: 'dialog.pickFile'
        });

        if (pickRes && pickRes.status === 'ok' && pickRes.path) {
          const targetPath = pickRes.path;
          setStatus('loading', 'Loading Master...');

          // Verify with master.read
          const readRes = await browser.runtime.sendNativeMessage(HOST_NAME, {
            action: 'master.read',
            path: targetPath
          });

          if (readRes && readRes.status === 'ok') {
            await browser.storage.local.set({ selectedMasterPath: targetPath });

            setStatus('success', 'Master Loaded');
            pickerMsg.textContent = '✓ Master file loaded successfully. Transitioning to Control Panel...';
            pickerPathBox.textContent = targetPath;
            pickerPathBox.classList.remove('hidden');

            if (readRes.target) {
              pickerSizeVal.textContent = `${readRes.target.sizeBytes} bytes`;
              pickerHashVal.textContent = readRes.target.hash ? `${readRes.target.hash.substring(0, 12)}...` : '--';
              pickerMetaBox.classList.remove('hidden');
            }

            btnPickerContinue.classList.remove('hidden');
            btnPickerClose.classList.add('hidden');

            // Seamless transition to the full control panel
            redirectTimeout = setTimeout(returnToControlPanel, 800);
          } else {
            throw new Error(readRes?.error || 'Failed to read selected Master file');
          }
        } else {
          // User pressed Cancel in native Open dialog: Return to Control Panel unchanged
          returnToControlPanel();
        }
      }
    } catch (err) {
      setStatus('error', 'Error');
      pickerMsg.textContent = `Error: ${err.message || err}`;
      btnPickerRetry.classList.remove('hidden');
      btnPickerClose.classList.remove('hidden');
    }
  }

  btnPickerContinue.addEventListener('click', () => {
    returnToControlPanel();
  });

  btnPickerRetry.addEventListener('click', () => {
    executeDialog();
  });

  btnPickerClose.addEventListener('click', () => {
    returnToControlPanel();
  });

  // Automatically execute dialog immediately on window open
  executeDialog();
});
