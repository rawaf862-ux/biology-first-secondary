# Biology 1 — First Secondary

A single-page Biology 1 learning website.

## AI study assistant

The assistant uses WebLLM to run the Qwen2.5 1.5B model locally in the visitor's browser through WebGPU.

- No paid AI API, API key, or server-side inference is used.
- The model is downloaded the first time the assistant is used and cached by the browser.
- A WebGPU-compatible browser and a capable device are required.
- If local AI is unavailable, the website falls back to the built-in course notes.
- Model answers can make mistakes; students should verify important facts against their textbook.

## Deployment

The project is a static website and can be deployed on Vercel with the root directory set to `/` and the framework preset set to `Other`.

No environment variables are required for the AI assistant.
