/**
 * Local AI Project Context Manager - Popup Controller
 * Milestone 1: Native Messaging Connection Test
 */

'use strict';

const HOST_NAME = 'local_ai_context_manager';

document.addEventListener('DOMContentLoaded', () => {
  const btnPing = document.getElementById('btn-ping');
  const statusDot = document.getElementById('status-dot');
  const statusText = document.getElementById('status-text');
  const resultsCard = document.getElementById('results-card');
  const latencyBadge = document.getElementById('latency-badge');
  const reqLog = document.getElementById('req-log');
  const resLog = document.getElementById('res-log');

  function setStatus(state, label) {
    statusDot.className = 'dot';
    if (state === 'idle') {
      statusDot.classList.add('dot-idle');
    } else if (state === 'loading') {
      statusDot.classList.add('dot-loading');
    } else if (state === 'success') {
      statusDot.classList.add('dot-success');
    } else if (state === 'error') {
      statusDot.classList.add('dot-error');
    }
    statusText.textContent = label;
  }

  btnPing.addEventListener('click', async () => {
    setStatus('loading', 'Connecting...');
    btnPing.disabled = true;
    resultsCard.classList.remove('hidden');

    const requestPayload = {
      action: 'ping',
      payload: {
        source: 'firefox_extension_popup',
        clientTime: new Date().toISOString(),
        timestamp: Date.now()
      }
    };

    reqLog.textContent = JSON.stringify(requestPayload, null, 2);
    resLog.textContent = 'Awaiting response from native host...';
    latencyBadge.textContent = '-- ms';

    const startTime = performance.now();

    try {
      // Test native host communication via Firefox WebExtension API
      const response = await browser.runtime.sendNativeMessage(HOST_NAME, requestPayload);
      const elapsedMs = Math.round(performance.now() - startTime);

      resLog.textContent = JSON.stringify(response, null, 2);
      latencyBadge.textContent = `${elapsedMs} ms`;

      if (response && response.status === 'ok' && response.action === 'pong') {
        setStatus('success', 'Connected (Pong received)');
      } else {
        setStatus('error', 'Unexpected Host Response');
      }
    } catch (err) {
      const elapsedMs = Math.round(performance.now() - startTime);
      latencyBadge.textContent = `${elapsedMs} ms`;
      resLog.textContent = `Error connecting to native host "${HOST_NAME}":\n\n${err.message || err}\n\nTroubleshooting:\n1. Verify register-host.bat was run in HKCU\n2. Verify Node.js is installed and accessible in PATH\n3. Check host/local_ai_context_manager.json path entry`;
      setStatus('error', 'Connection Failed');
    } finally {
      btnPing.disabled = false;
    }
  });
});

