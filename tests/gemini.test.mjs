import assert from "node:assert/strict";
import test from "node:test";

import handler from "../netlify/functions/gemini.mjs";

test("retries a transient Gemini 503 response", async () => {
  const originalFetch = global.fetch;
  const originalGeminiApiKey = process.env.GEMINI_API_KEY;
  const originalFirebaseApiKey = process.env.FIREBASE_WEB_API_KEY;
  const originalModel = process.env.GEMINI_MODEL;
  let fetchCount = 0;
  let geminiRequestBody;

  process.env.GEMINI_API_KEY = "test-gemini-key";
  process.env.FIREBASE_WEB_API_KEY = "test-firebase-key";
  process.env.GEMINI_MODEL = "gemini-3.6-flash";

  global.fetch = async (_url, options) => {
    fetchCount += 1;
    if (fetchCount === 1) {
      return new Response(JSON.stringify({ users: [{}] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (fetchCount === 2 || fetchCount === 3) {
      geminiRequestBody = JSON.parse(options.body);
      return new Response(JSON.stringify({ error: { status: "UNAVAILABLE" } }), {
        status: 503,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response(
      JSON.stringify({
        candidates: [
          {
            content: {
              parts: [{ text: "Hello!" }],
            },
          },
        ],
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      },
    );
  };

  try {
    const request = new Request(
      "http://localhost/.netlify/functions/gemini",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer test-id-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: [{ role: "user", content: "hi" }],
        }),
      },
    );

    const response = await handler(request);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { reply: "Hello!" });
    assert.equal(fetchCount, 4);
    assert.equal(geminiRequestBody.generationConfig.maxOutputTokens, 1024);
  } finally {
    global.fetch = originalFetch;
    process.env.GEMINI_API_KEY = originalGeminiApiKey;
    process.env.FIREBASE_WEB_API_KEY = originalFirebaseApiKey;
    process.env.GEMINI_MODEL = originalModel;
  }
});

test("falls back when the configured Gemini model is rate limited", async () => {
  const originalFetch = global.fetch;
  const originalGeminiApiKey = process.env.GEMINI_API_KEY;
  const originalFirebaseApiKey = process.env.FIREBASE_WEB_API_KEY;
  const originalModel = process.env.GEMINI_MODEL;
  let fetchCount = 0;

  process.env.GEMINI_API_KEY = "test-gemini-key";
  process.env.FIREBASE_WEB_API_KEY = "test-firebase-key";
  process.env.GEMINI_MODEL = "gemini-3.6-flash";

  global.fetch = async () => {
    fetchCount += 1;
    if (fetchCount === 1) {
      return new Response(JSON.stringify({ users: [{}] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (fetchCount === 2) {
      return new Response(JSON.stringify({ error: { status: "RESOURCE_EXHAUSTED" } }), {
        status: 429,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response(
      JSON.stringify({
        candidates: [
          {
            content: {
              parts: [{ text: "Hello!" }],
            },
          },
        ],
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      },
    );
  };

  try {
    const request = new Request(
      "http://localhost/.netlify/functions/gemini",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer test-id-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: [{ role: "user", content: "hi" }],
        }),
      },
    );

    const response = await handler(request);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { reply: "Hello!" });
    assert.equal(fetchCount, 3);
  } finally {
    global.fetch = originalFetch;
    process.env.GEMINI_API_KEY = originalGeminiApiKey;
    process.env.FIREBASE_WEB_API_KEY = originalFirebaseApiKey;
    process.env.GEMINI_MODEL = originalModel;
  }
});
