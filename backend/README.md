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
- `ALLOWED_ORIGINS`: comma-separated origins that may call the API. The unpacked extension includes a stable manifest key, so use `chrome-extension://ghclmmlfkpiahdcafnenappjkndgleim`.

## Shared Unpacked Extension

The extension is intended to be shared as a folder instead of published. Chrome normally generates a different unpacked extension ID on each computer, which would make a strict `ALLOWED_ORIGINS` setting hard to maintain.

To avoid that, `extension/manifest.json` includes a `key` value. Chrome derives the unpacked extension ID from that key, so everyone loading the shared folder gets this same ID:

```text
ghclmmlfkpiahdcafnenappjkndgleim
```

Set Railway `ALLOWED_ORIGINS` to:

```text
chrome-extension://ghclmmlfkpiahdcafnenappjkndgleim
```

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
