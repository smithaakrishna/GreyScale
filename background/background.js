chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id) return;

  try {
    // Inject content script
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content/content.js"]
    });

    // Wait one tick (critical)
    setTimeout(() => {
      chrome.tabs.sendMessage(tab.id, {
        type: "OPEN_ISHIHARA_MODAL"
      });
    }, 100);

  } catch (e) {
    console.error("Injection failed:", e);
  }
});
