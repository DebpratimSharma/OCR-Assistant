import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

const app = express();

const PORT = Number(process.env.PORT || 8787);
const REQUEST_LIMIT = process.env.REQUEST_LIMIT || '10mb';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const SHARED_EXTENSION_ORIGIN = 'chrome-extension://ghclmmlfkpiahdcafnenappjkndgleim';
const ALLOWED_ORIGINS = new Set([
  SHARED_EXTENSION_ORIGIN,
  ...(process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean),
]);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      const normalizedOrigin = normalizeOrigin(origin);

      if (!origin || ALLOWED_ORIGINS.has(normalizedOrigin)) {
        callback(null, true);
        return;
      }

      const error = new Error('Origin is not allowed by CORS');
      error.status = 403;
      error.code = 'ORIGIN_NOT_ALLOWED';
      error.detail = `Received origin: ${origin}`;
      callback(error);
    },
  }),
);
app.use(express.json({ limit: REQUEST_LIMIT }));
app.use(
  rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
  }),
);

app.get('/health', (_request, response) => {
  response.json({ ok: true });
});

app.post('/api/solve-image', async (request, response, next) => {
  try {
    if (!GEMINI_API_KEY) {
      response.status(500).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
        code: 'GEMINI_API_KEY_MISSING',
      });
      return;
    }

    const { imageBase64, mimeType, prompt } = request.body || {};
    const parsedImage = parseImagePayload(imageBase64, mimeType);

    if (!parsedImage) {
      response.status(400).json({
        error: 'Provide imageBase64 as a raw base64 string or data URL.',
      });
      return;
    }

    const answer = await analyzeImageWithGemini({
      imageBase64: parsedImage.data,
      mimeType: parsedImage.mimeType,
      prompt: buildPrompt(prompt),
    });

    response.json({ answer });
  } catch (error) {
    next(error);
  }
});

app.use((error, _request, response, _next) => {
  const status = error.status || 500;
  const code = error.code || (status >= 500 ? 'SERVER_ERROR' : 'REQUEST_FAILED');
  const message =
    status >= 500 && process.env.NODE_ENV === 'production'
      ? 'Backend request failed.'
      : error.message;

  if (status >= 500 || code === 'ORIGIN_NOT_ALLOWED' || process.env.NODE_ENV !== 'production') {
    console.error({
      code,
      status,
      message: error.message,
      stack: error.stack,
    });
  }

  response.status(status).json({
    error: message,
    code,
    ...(error.detail ? { detail: error.detail } : {}),
  });
});

app.listen(PORT, () => {
  console.log(`Backend listening on http://localhost:${PORT}`);
});

function parseImagePayload(imageBase64, fallbackMimeType = 'image/png') {
  if (typeof imageBase64 !== 'string' || imageBase64.trim().length === 0) {
    return null;
  }

  const trimmed = imageBase64.trim();
  const dataUrlMatch = trimmed.match(/^data:([^;]+);base64,(.+)$/i);

  if (dataUrlMatch) {
    return {
      mimeType: dataUrlMatch[1],
      data: dataUrlMatch[2].replace(/\s/g, ''),
    };
  }

  return {
    mimeType: typeof fallbackMimeType === 'string' ? fallbackMimeType : 'image/png',
    data: trimmed.replace(/\s/g, ''),
  };
}

function normalizeOrigin(origin) {
  if (typeof origin !== 'string') {
    return '';
  }

  return origin
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .replace(/\/+$/g, '');
}

function buildPrompt(userPrompt) {
  const basePrompt = [
    'You are a study assistant for permitted practice and accessibility workflows.',
    'Extract the visible text from the image, identify the question or task, and provide a clear solution.',
    'If the image does not contain a solvable study question, describe what is visible and say what information is missing.',
    'Return only the useful answer and concise reasoning.',
  ].join(' ');

  if (typeof userPrompt !== 'string' || userPrompt.trim().length === 0) {
    return basePrompt;
  }

  return `${basePrompt}\n\nAdditional user instruction: ${userPrompt.trim()}`;
}

async function analyzeImageWithGemini({ imageBase64, mimeType, prompt }) {
  const endpoint = new URL(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      GEMINI_MODEL,
    )}:generateContent`,
  );
  endpoint.searchParams.set('key', GEMINI_API_KEY);

  const geminiResponse = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: mimeType,
                data: imageBase64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
      },
    }),
  });

  const payload = await geminiResponse.json().catch(() => null);

  if (!geminiResponse.ok) {
    const detail = payload?.error?.message || `Gemini returned HTTP ${geminiResponse.status}`;
    const error = new Error('Gemini request failed.');
    error.status = geminiResponse.status >= 500 ? 502 : geminiResponse.status;
    error.code = 'GEMINI_REQUEST_FAILED';
    error.detail = `Gemini HTTP ${geminiResponse.status}: ${detail}`;
    throw error;
  }

  const text = payload?.candidates?.[0]?.content?.parts
    ?.map((part) => part.text)
    .filter(Boolean)
    .join('\n')
    .trim();

  if (!text) {
    const error = new Error('Gemini did not return any answer text.');
    error.status = 502;
    error.code = 'GEMINI_EMPTY_RESPONSE';
    throw error;
  }

  return text;
}
