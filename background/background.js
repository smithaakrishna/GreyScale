import { getMatrix } from "./gemini.js";

console.log("HueMate service worker loaded");

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg.type !== "ISHIHARA_RESULT") return;

  (async () => {
    try {
      const profile = msg.payload;

      const matrix = await getMatrix(profile);

      await chrome.storage.sync.set({ hueMateMatrix: matrix });

      if (sender.tab?.id) {
        chrome.tabs.sendMessage(sender.tab.id, {
          type: "APPLY_MATRIX",
          matrix
        });
      }
    } catch (err) {
      console.error("HueMate: Gemini matrix generation failed", err);
    }
  })();

  return true; // keep service worker alive
});
