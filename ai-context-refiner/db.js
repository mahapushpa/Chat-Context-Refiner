// db.js - IndexedDB local caching layout
const DB_NAME = "AIContextRefinerDB";
const STORE_NAME = "active_sessions";
const DB_VERSION = 1;

function initDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = (event) => reject("DB Open Error: " + event.target.errorCode);
    request.onsuccess = (event) => resolve(event.target.result);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "threadId" });
      }
    };
  });
}

async function saveSessionToCache(threadId, title, markdownContent) {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const data = {
      threadId: threadId,
      title: title,
      markdown: markdownContent,
      lastUpdated: Date.now()
    };

    const request = store.put(data);
    request.onsuccess = () => resolve(true);
    request.onerror = (e) => reject("Cache failed: " + e.target.error);
  });
}

async function getSessionFromCache(threadId) {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_NAME], "readonly");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(threadId);

    request.onsuccess = () => resolve(request.result);
    request.onerror = (e) => reject("Retrieval failed: " + e.target.error);
  });
}
