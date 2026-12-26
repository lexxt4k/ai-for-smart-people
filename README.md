# AI FOR SMART PEOPLE
Mobile-friendly text AI web app using Node.js 20+ and OpenAI Chat Completions.
Set OPENAI_API_KEY as a server secret and optionally OPENAI_MODEL to a chat-completions compatible model available to your account. No beta access code is needed. Run node server.mjs and open http://localhost:3000. The API key never goes to the browser.
Public AI requests have shared limits: 12 per UTC day, 4 per minute and 2 concurrent per running process. These reset on restart and are not guaranteed spending caps. Monitor OpenAI billing and enforce provider-side limits before expanding public access. No new paid infrastructure required. Image and voice modes are explicitly text-only. This is a web app, not an App Store/Play Store native binary.
Health: GET /api/health; chat: POST /api/chat with mode and prompt. Run node --test test/server.test.mjs to check the local backend with a mocked provider. Real provider credentials and quota are required for live AI.
