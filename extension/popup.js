document.addEventListener("DOMContentLoaded", async () => {
  const statusEl = document.getElementById("status");
  const answerEl = document.getElementById("answer");

  statusEl.innerText = "Capturing the screen...";

  try {
    const dataUrl = await chrome.tabs.captureVisibleTab(null, { format: "png" });

    if (!dataUrl) {
      throw new Error("Failed to capture tab screenshot.");
    }

    statusEl.innerText = "Analyzing study image...";
    
    chrome.runtime.sendMessage({ action: "PROCESS_IMAGE_SOLVER", imageData: dataUrl }, (response) => {
      if (chrome.runtime.lastError) {
        statusEl.innerText = "Error contacting background worker.";
        statusEl.classList.replace("loading", "error");
        console.error(chrome.runtime.lastError);
        return;
      }

      if (response && response.success) {
        statusEl.innerText = "Analysis complete:";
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
