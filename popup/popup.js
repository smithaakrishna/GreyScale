// popup/popup.js

// Handle button click
document.getElementById("take-test").addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({
    active: true,
    currentWindow: true
  });

  if (!tab || !tab.id) return;

  // 1️⃣ Inject content script (safe even if already injected)
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ["content/content.js"]
  });

  // 2️⃣ Tell content script to open the test
  chrome.tabs.sendMessage(tab.id, {
    type: "OPEN_ISHIHARA_TEST"
  });
});

// Listen for test results (from content.js)
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "ISHIHARA_RESULT_POPUP") {
    const r = msg.payload;

    const status = document.getElementById("status");
    if (status) {
      status.innerText = `Type: ${r.type} | Severity: ${r.severity}`;
    }
  }
});
