// background.js - Manages messaging pipelines and background session lifecycles
browser.runtime.onInstalled.addListener(() => {
  console.log("AI Context Refiner Extension Core Engine successfully online.");
});

// Protect browser tab actions from race condition states
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "LOG_EVENT") {
    console.log(`[Extension System Log]: ${message.payload}`);
    sendResponse({ ack: true });
  }
});
