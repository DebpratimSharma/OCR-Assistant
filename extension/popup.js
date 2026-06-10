document.addEventListener("DOMContentLoaded", async () => {
  const statusEl = document.getElementById("status");
  const answerEl = document.getElementById("answer");

  // Show immediate status
  statusEl.innerText = "Capturing the screen...";

  try {
    // 1. Capture the current visible tab (this returns a data URL base64)
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    // We must pass null as the first argument to capture the current window/tab
    const dataUrl = await chrome.tabs.captureVisibleTab(null, { format: "png" });

    if (!dataUrl) {
      throw new Error("Failed to capture tab screenshot.");
    }

    statusEl.innerText = "Sending image to local backend...";
    
    // 2. Send the image data URL to the background script for API processing
    chrome.runtime.sendMessage({ action: "PROCESS_IMAGE_SOLVER", imageData: dataUrl }, (response) => {
      if (chrome.runtime.lastError) {
        statusEl.innerText = "Error contacting background worker.";
        statusEl.classList.replace("loading", "error");
        console.error(chrome.runtime.lastError);
        return;
      }

      if (response && response.success) {
        statusEl.innerText = "Analysis Complete:";
        statusEl.classList.remove("loading");
        answerEl.innerText = response.answer;
      } else {
        statusEl.innerText = "Backend Error.";
        statusEl.classList.replace("loading", "error");
        answerEl.innerText = response ? response.error : "Unknown error.";
      }
    });

  } catch (error) {
    statusEl.innerText = "Error: " + error.message;
    statusEl.classList.replace("loading", "error");
  }
});
