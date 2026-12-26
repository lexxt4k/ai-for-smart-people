# AI FOR SMART PEOPLE
Mobile-friendly text AI web app using Node.js 20+ and OpenAI Chat Completions.
Set OPENAI_API_KEY as a server secret and optionally OPENAI_MODEL to a chat-completions compatible model available to your account. No beta access code is needed. Run node server.mjs and open http://localhost:3000. The API key never goes to the browser.
Public AI requests have shared limits: 12 per UTC day, 4 per minute and 2 concurrent per running process. These reset on restart and are not guaranteed spending caps. Monitor OpenAI billing and enforce provider-side limits before expanding public access. No new paid infrastructure required. Image and voice modes are explicitly text-only. This is a web app, not an App Store/Play Store native binary.
Health: GET /api/health; chat: POST /api/chat with mode and prompt. Run node --test test/server.test.mjs to check the local backend with a mocked provider. Real provider credentials and quota are required for live AI.

## Live Web Search
The dedicated Live Web Search mode uses OpenAI's Responses API web_search tool (one tool call per query with low search context). It returns validated HTTP(S) citation links and never pretends an unsourced answer is a live result. Searches share the app's request limits and have a separate cap of 3 per running process per UTC day. Provider search and token usage are charged at provider rates; the owner has configured a $1 monthly hard key limit (provider enforcement may be delayed). The model and provider account must support the search endpoint.

## Image Search
Actual images from Openverse's anonymous API, with openly licensed results restricted to CC0, public domain, CC BY and CC BY-SA, attribution and source links. Image search does not make an OpenAI request. It uses its own shared rate limit; provider availability and search quality may vary.

The browser uses the officially supported anonymous Openverse API directly when users choose Image Search. The Render proxy remains available for a native client, but the frontend does not depend on server-to-server access to Openverse. If the web-search provider cannot answer, the page offers an explicitly external web search link instead of a fabricated result.

Smart Answers recognizes explicit requests for existing pictures (for example, “dog pics”) and switches to Image Search automatically. Requests to generate or edit an image are not silently treated as lookups.

When TAVILY_API_KEY is configured, Live Web Search uses Tavily's basic Search API with safe search, up to five results and a cited short answer. It has an independent 20-per-day and four-per-minute shared process limit, no raw page extracts, and no added OpenAI call. The owner's Tavily account is on the free Researcher plan with pay-as-you-go off. Explicit requests for fresh weather, news, prices and other current facts route to Live Web Search from Smart Answers; picture requests still route to Image Search first.
