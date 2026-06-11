const BACKEND_URL = "https://ocr-assistant-production.up.railway.app/api/solve-image";

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "PROCESS_IMAGE_SOLVER") {
    fetchAnswerFromBackend(message.imageData)
      .then(answer => {
        sendResponse({ success: true, answer: answer });
      })
      .catch(error => {
        console.error("Backend analysis error:", error);
        sendResponse({ success: false, error: error.message || "Backend analysis failed." });
      });
    
    return true;
  }
});

async function fetchAnswerFromBackend(imageData) {
  if (!imageData || typeof imageData !== "string") {
    throw new Error("No screenshot data was provided.");
  }

  const prompt = `Analyze this image for a permitted study or practice workflow:
1. Extract the visible question or task.
2. Extract all available options or relevant details.
3. Solve the question if enough information is visible.
4. Provide a concise explanation.

Use this format when it fits the visible content:
[Question Text]
[Options]
Answer: [Option Letter or Text]
Explanation: [Concise Explanation]`;

  try {
    const data = await postImageForAnalysis({
      imageData,
      prompt
    });

    if (typeof data.answer === "string" && data.answer.trim()) {
      return data.answer;
    } else {
      throw new Error("Invalid response format from backend");
    }
  } catch (error) {
    console.error("Backend request failed:", error);
    throw error;
  }
}

async function postImageForAnalysis(payload) {
  const requestOptions = {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      imageBase64: payload.imageData,
      prompt: payload.prompt
    })
  };

  let response = await fetch(BACKEND_URL, requestOptions);

  if (response.status === 429 || response.status >= 500) {
    await wait(700);
    response = await fetch(BACKEND_URL, requestOptions);
  }

  const data = await readJsonResponse(response);

  if (!response.ok) {
    const backendMessage = formatBackendError(data, response.statusText);
    throw new Error(`Backend HTTP ${response.status}: ${backendMessage}`);
  }

  return data;
}

async function readJsonResponse(response) {
  const text = await response.text();

  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch (_error) {
    return { error: text };
  }
}

function wait(milliseconds) {
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}

function formatBackendError(data, fallbackMessage) {
  if (!data || typeof data !== "object") {
    return fallbackMessage || "Backend request failed.";
  }

  const parts = [];

  if (data.code) {
    parts.push(data.code);
  }

  if (data.error) {
    parts.push(data.error);
  }

  if (data.detail) {
    parts.push(data.detail);
  }

  return parts.join(": ") || fallbackMessage || "Backend request failed.";
}
