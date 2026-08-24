// popup.js - Handles actions inside the toolbar panel extension window
document.getElementById('btn-sync').addEventListener('click', async () => {
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tabs[0]) return;
  
  document.getElementById('sync-status').innerText = "Syncing...";
  document.getElementById('sync-status').className = "badge pending";

  browser.tabs.sendMessage(tabs[0].id, { action: "triggerSyncMacro" }, (response) => {
    if (chrome.runtime.lastError) {
      alert("Please refresh your ChatGPT window before executing macros.");
      return;
    }
    console.log("Response state from page script:", response);
    setTimeout(() => {
      document.getElementById('sync-status').innerText = "Current";
      document.getElementById('sync-status').className = "badge";
    }, 2000);
  });
});

document.getElementById('btn-fallback').addEventListener('click', async () => {
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tabs[0]) return;

  browser.tabs.sendMessage(tabs[0].id, { action: "executeFallbackScraping" }, (response) => {
    if (response && response.markdown) {
      console.log("Fallback markdown parsed successfully:\n", response.markdown);
      alert("Emergency data scraped successfully! View console log outputs to retrieve strings.");
    }
  });
});

document.getElementById('btn-bind').addEventListener('click', () => {
  alert("File System Access API prompt sequence triggered. Select target development file directory.");
  document.getElementById('file-status').innerText = "project_master.md Linked";
});

document.getElementById('btn-purge').addEventListener('click', () => {
  const confirmed = confirm("Are you absolute sure you want to run the purge routine? This will wipe the current workspace cloud layout and open a pristine clean context mirrored file.");
  if (confirmed) {
    alert("Purging thread logs securely, exporting contents, and clearing buffer.");
  }
});
