import assert from "node:assert/strict";
import test from "node:test";

import handler from "../netlify/functions/gemini.mjs";

test("retries a transient Gemini 503 response", async () => {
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
    if (fetchCount === 2 || fetchCount === 3) {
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

async function runWithGeminiResponses(geminiResponses) {
  const originalFetch = global.fetch;
  const names = ["GEMINI_API_KEY", "FIREBASE_WEB_API_KEY", "GEMINI_MODEL"];
  const originalEnv = names.map((name) => process.env[name]);
  const geminiRequests = [];

  process.env.GEMINI_API_KEY = "test-gemini-key";
  process.env.FIREBASE_WEB_API_KEY = "test-firebase-key";
  process.env.GEMINI_MODEL = "gemini-test-primary";
  global.fetch = async (url, options) => {
    if (String(url).includes("identitytoolkit")) {
      return Response.json({ users: [{}] });
    }
    geminiRequests.push({ url: String(url), body: JSON.parse(options.body) });
    const next = geminiResponses.shift();
    if (next instanceof Error) {
      throw next;
    }
    return next;
  };

  try {
    const response = await handler(
      new Request("http://localhost/.netlify/functions/gemini", {
        method: "POST",
        headers: { Authorization: "Bearer test-id-token" },
        body: JSON.stringify({ messages: [{ role: "user", content: "hi" }] }),
      }),
    );
    return { status: response.status, body: await response.json(), geminiRequests };
  } finally {
    global.fetch = originalFetch;
    names.forEach((name, index) => {
      if (originalEnv[index] === undefined) {
        delete process.env[name];
      } else {
        process.env[name] = originalEnv[index];
      }
    });
  }
}

const goodReply = () =>
  Response.json({ candidates: [{ content: { parts: [{ text: "Hello!" }] } }] });
const emptyReply = (finishReason) =>
  Response.json({ candidates: [{ finishReason }] });

for (const [name, failures] of [
  ["an empty reply", () => [emptyReply("MAX_TOKENS")]],
  ["a non-JSON reply", () => [new Response("<html>")]],
  ["a timeout", () => [new Error("timed out")]],
  ["a missing model", () => [new Response("{}", { status: 404 })]],
  [
    "repeated 502 errors",
    () => [
      new Response("bad gateway", { status: 502 }),
      new Response("bad gateway", { status: 502 }),
    ],
  ],
]) {
  test(`falls back to another model after ${name}`, async () => {
    const result = await runWithGeminiResponses([...failures(), goodReply()]);
    assert.equal(result.status, 200);
    assert.deepEqual(result.body, { reply: "Hello!" });
    assert.match(result.geminiRequests.at(-1).url, /gemini-3\.5-flash-lite/);
    assert.equal(
      result.geminiRequests[0].body.generationConfig.maxOutputTokens,
      2048,
    );
  });
}

test("does not retry blocked content or rejected requests", async () => {
  const blocked = await runWithGeminiResponses([emptyReply("SAFETY")]);
  assert.equal(blocked.body.code, "EMPTY_ASSISTANT_CONTENT");
  assert.equal(blocked.geminiRequests.length, 1);

  const rejected = await runWithGeminiResponses([
    new Response("{}", { status: 403 }),
  ]);
  assert.equal(rejected.status, 403);
  assert.equal(rejected.geminiRequests.length, 1);
});

test("reports an error when every model fails", async () => {
  const result = await runWithGeminiResponses([
    emptyReply("STOP"),
    emptyReply("STOP"),
    emptyReply("STOP"),
  ]);
  assert.equal(result.status, 502);
  assert.equal(result.body.code, "EMPTY_ASSISTANT_CONTENT");
});
