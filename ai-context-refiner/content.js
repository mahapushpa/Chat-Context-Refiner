// content.js - Interacts directly with the ChatGPT interface
console.log("AI Context Refiner Content Script Loaded.");

// Extract the current thread ID from the browser window URL string
function getThreadId() {
  const url = window.location.href;
  const match = url.match(/chat\/([a-zA-Z0-9-]+)/);
  return match ? match[1] : "global_session";
}

// Extract chat thread title from page headers
function getChatTitle() {
  return document.title || "Refined_AI_Chat";
}

// Core Function: Inject macro prompt text straight into the prompt area box
function injectMacroPrompt(macroText) {
  const textarea = document.querySelector("#prompt-textarea");
  if (!textarea) {
    alert("Could not find the ChatGPT entry field.");
    return;
  }
  
  textarea.value = macroText;
  textarea.dispatchEvent(new Event('input', { bubbles: true }));
  
  // Optional: Auto-click the submit button if found
  setTimeout(() => {
    const sendButton = document.querySelector('[data-testid="send-button"]');
    if (sendButton) sendButton.click();
  }, 300);
}

// Tier 3 Failover Rule: Deep DOM text parser scraper
function scrapeRawHistoryFallback() {
  const articles = document.querySelectorAll('article');
  let extractedMarkdown = `# Backup Raw Stream: ${getChatTitle()}\n\n`;
  
  articles.forEach((article, index) => {
    const isUser = article.querySelector('[data-testid="user-message"]') || index % 2 === 0;
    const textContent = article.innerText;
    
    if (isUser) {
      extractedMarkdown += `### 👤 User Message:\n${textContent}\n\n`;
    } else {
      extractedMarkdown += `### 🤖 Assistant Response:\n${textContent}\n\n---\n\n`;
    }
  });
  return extractedMarkdown;
}

// Monitor the streaming response window for block tokens
const observer = new MutationObserver((mutations) => {
  for (let mutation of mutations) {
    if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
      const pageText = document.body.innerText;
      
      // Look for the targeted macro end tokens
      if (pageText.includes("[REFINED_END]")) {
        console.log("Terminal token found. Triggering IndexedDB cache commit cycle.");
        // Capture block data step and call saveSessionToCache()
      }
    }
  }
});

observer.observe(document.body, { childList: true, subtree: true });

// Listen for secure control commands from the browser extension popup menu
browser.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "triggerSyncMacro") {
    const syncPrompt = `Review our conversation since the last sync. Identify the final agreed-upon logic, updates, or code blocks. Format them cleanly in Markdown and wrap the final output inside a clear [REFINED_START] and [REFINED_END] boundary block. Do not include chat chatter or polite transitions. Ensure cross-block dependencies are updated.`;
    injectMacroPrompt(syncPrompt);
    sendResponse({ status: "Macro Injected Successfully" });
  }
  if (request.action === "executeFallbackScraping") {
    const rawData = scrapeRawHistoryFallback();
    sendResponse({ markdown: rawData });
  }
});
