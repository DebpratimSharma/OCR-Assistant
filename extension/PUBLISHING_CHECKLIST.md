# Publishing Checklist

## Store Listing

Suggested name:

OCR Study Assistant

Suggested short description:

Read visible study questions from screenshots and get concise practice explanations.

Suggested detailed description:

OCR Study Assistant captures the currently visible tab when you click the extension action, sends that screenshot to a server-side OCR and AI analysis endpoint, and displays a concise study explanation in the popup. It is intended for permitted study, practice, revision, accessibility, and personal learning workflows.

## Privacy Disclosure

Disclose this in the Chrome Web Store privacy fields and in your hosted privacy policy:

- The extension captures a screenshot only after the user opens/clicks the extension.
- Screenshot image data is sent to your backend for OCR and AI analysis.
- Your backend forwards the image to the configured Gemini API provider.
- The extension does not store the Gemini API key.
- The extension does not read page DOM content.
- The extension should not store screenshots or generated answers unless your backend is later changed to do so.

## Reviewer Test Instructions

1. Open any page containing a visible practice question or sample worksheet.
2. Click the OCR Study Assistant extension icon.
3. The popup captures the visible tab and displays extracted text plus a concise explanation.
4. No account or login is required.

## Before Uploading

- Confirm `background.js` points to the production HTTPS backend.
- Confirm `manifest.json` host permissions match the production backend origin.
- Confirm Railway has `GEMINI_API_KEY` and `ALLOWED_ORIGINS` set.
- Confirm no `.env`, backend files, or `node_modules` are included in the extension zip.
- For shared unpacked installs, keep the `manifest.json` `key` field unchanged. It makes Chrome use the stable extension ID `ghclmmlfkpiahdcafnenappjkndgleim`.
- Add `chrome-extension://ghclmmlfkpiahdcafnenappjkndgleim` to Railway `ALLOWED_ORIGINS`.
