# Question Solver Backend

Node.js backend that keeps your Gemini API key on the server and accepts image payloads for permitted OCR and study/practice analysis workflows.

## Setup

```bash
cd backend
npm install
npm run dev
```

Before starting the server, edit `.env` and set:

- `GEMINI_API_KEY`: your Gemini API key. Never put this in extension code.
- `GEMINI_MODEL`: `gemini-2.5-flash` or another Gemini model available to your key.
- `ALLOWED_ORIGINS`: comma-separated origins that may call the API, such as `chrome-extension://YOUR_EXTENSION_ID`.

## Endpoint

`POST /api/solve-image`

```json
{
  "imageBase64": "data:image/png;base64,iVBORw0KGgo...",
  "mimeType": "image/png",
  "prompt": "Extract the visible question and solve it for study purposes."
}
```

Response:

```json
{
  "answer": "..."
}
```

The server accepts both data URLs and raw base64 strings. If a data URL is provided, the MIME type is detected automatically.

## Health Check

`GET /health`

```json
{
  "ok": true
}
```
