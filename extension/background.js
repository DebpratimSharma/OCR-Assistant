const BACKEND_URL = "http://localhost:8787/api/solve-image";

// API key is now handled server-side (not stored in extension)

// Listen for messages from the popup script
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
    
    return true; // Keeps the sendResponse channel open for the async fetch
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

Format your response as:
[Question Text]
[Options]
Correct Answer: [Option Letter]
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
    const backendMessage = data?.error || response.statusText || "Backend request failed.";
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
