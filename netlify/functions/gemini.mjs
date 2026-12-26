const AUTH_LOOKUP_URL =
  "https://identitytoolkit.googleapis.com/v1/accounts:lookup";
const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const MAX_REQUEST_SIZE = 50_000;
const MAX_MESSAGES = 20;
const MAX_MESSAGE_LENGTH = 12_000;
const MAX_TOTAL_MESSAGE_LENGTH = 40_000;
const GEMINI_MAX_ATTEMPTS = 2;
const GEMINI_RETRY_DELAY_MS = 500;
// Netlify stops synchronous functions at 60 seconds, so the whole model
// fallback chain has to finish before then, leaving room for the auth lookup.
const GEMINI_TOTAL_TIMEOUT_MS = 45_000;
const GEMINI_ATTEMPT_TIMEOUT_MS = 15_000;
const GEMINI_RETRYABLE_STATUSES = new Set([500, 502, 503, 504]);
// Gemini counts hidden thinking against the output limit, so a small limit can
// be used up before any visible text is written.
const MIN_OUTPUT_TOKENS = 1024;
const MAX_OUTPUT_TOKENS = 2048;
const GEMINI_FALLBACK_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
];

function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function toGeminiContents(messages) {
  const systemInstructions = [];
  const contents = [];
  let totalMessageLength = 0;

  for (const message of messages) {
    if (
      !message ||
      typeof message.content !== "string" ||
      !["system", "user", "assistant"].includes(message.role)
    ) {
      throw new Error("Messages must have a supported role and text content.");
    }

    totalMessageLength += message.content.length;
    if (
      message.content.length > MAX_MESSAGE_LENGTH ||
      totalMessageLength > MAX_TOTAL_MESSAGE_LENGTH
    ) {
      throw new Error("The conversation is too long to send.");
    }

    if (message.role === "system") {
      systemInstructions.push(message.content);
      continue;
    }

    const role = message.role === "assistant" ? "model" : "user";
    const previousMessage = contents[contents.length - 1];
    if (previousMessage?.role === role) {
      previousMessage.parts[0].text += `\n${message.content}`;
    } else {
      contents.push({ role, parts: [{ text: message.content }] });
    }
  }

  while (contents[0]?.role === "model") {
    contents.shift();
  }

  if (
    contents.length === 0 ||
    contents[contents.length - 1]?.role !== "user"
  ) {
    throw new Error("The conversation must end with a user message.");
  }

  return {
    systemInstruction: systemInstructions.filter(Boolean).join("\n\n"),
    contents,
  };
}

async function verifyFirebaseIdToken(idToken, apiKey) {
  const response = await fetch(
    `${AUTH_LOOKUP_URL}?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
      signal: AbortSignal.timeout(10_000),
    },
  );

  if (!response.ok) {
    return false;
  }

  const result = await response.json();
  return Array.isArray(result.users) && result.users.length > 0;
}

function extractReply(result) {
  return (result?.candidates?.[0]?.content?.parts || [])
    .filter((part) => typeof part.text === "string" && !part.thought)
    .map((part) => part.text)
    .join("")
    .trim();
}

function isBlocked(result) {
  return (
    Boolean(result?.promptFeedback?.blockReason) ||
    ["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII"].includes(
      result?.candidates?.[0]?.finishReason,
    )
  );
}

async function requestGeminiReply(model, options, timeoutMs) {
  let response;
  let responseText;
  try {
    response = await fetch(`${GEMINI_API_URL}/${model}:generateContent`, {
      ...options,
      signal: AbortSignal.timeout(timeoutMs),
    });
    responseText = await response.text();
  } catch (error) {
    console.error("Gemini request failed:", { model, message: error.message });
    return {
      next: "model",
      status: 503,
      code: "GEMINI_UNAVAILABLE",
      message: "Gemini is temporarily unavailable. Please try again.",
    };
  }

  let result;
  try {
    result = JSON.parse(responseText);
  } catch {
    result = undefined;
  }

  if (!response.ok) {
    const { status } = response;
    const providerCode = result?.error?.status;
    console.error("Gemini returned an error:", {
      model,
      status,
      code: providerCode,
    });
    return {
      // 404 means this model is unavailable, but another one may still work.
      next: GEMINI_RETRYABLE_STATUSES.has(status)
        ? "retry"
        : status === 429 || status === 404
          ? "model"
          : "stop",
      status,
      code: "GEMINI_API_ERROR",
      providerCode,
      message:
        status === 429
          ? "Gemini is busy or its usage limit was reached. Please try again later."
          : "Gemini could not complete the request.",
    };
  }

  if (!result) {
    console.error("Gemini returned invalid JSON:", { model });
    return {
      next: "model",
      status: 502,
      code: "INVALID_GEMINI_RESPONSE",
      message: "Gemini returned an invalid response.",
    };
  }

  const reply = extractReply(result);
  if (!reply) {
    console.error("Gemini returned no visible text:", {
      model,
      finishReason: result.candidates?.[0]?.finishReason,
      blockReason: result.promptFeedback?.blockReason,
    });
    return {
      next: isBlocked(result) ? "stop" : "model",
      status: 502,
      code: "EMPTY_ASSISTANT_CONTENT",
      message: "Gemini did not return a text reply.",
    };
  }

  return { reply };
}

async function generateReply(modelCandidates, options) {
  const deadline = Date.now() + GEMINI_TOTAL_TIMEOUT_MS;
  let outcome;

  for (const model of modelCandidates) {
    for (let attempt = 1; attempt <= GEMINI_MAX_ATTEMPTS; attempt += 1) {
      const remainingMs = deadline - Date.now();
      if (outcome && remainingMs < 1_000) {
        return outcome;
      }

      outcome = await requestGeminiReply(
        model,
        options,
        Math.min(GEMINI_ATTEMPT_TIMEOUT_MS, remainingMs),
      );
      if (outcome.reply || outcome.next === "stop") {
        return outcome;
      }
      if (outcome.next === "model") {
        break;
      }
      if (attempt < GEMINI_MAX_ATTEMPTS) {
        await new Promise((resolve) =>
          setTimeout(resolve, GEMINI_RETRY_DELAY_MS),
        );
      }
    }
  }

  return outcome;
}

async function handleGeminiRequest(request) {
  if (request.method !== "POST") {
    return jsonResponse(405, { code: "METHOD_NOT_ALLOWED", message: "Use POST." });
  }

  const geminiApiKey = process.env.GEMINI_API_KEY;
  const firebaseApiKey =
    process.env.FIREBASE_WEB_API_KEY || process.env.VITE_FIREBASE_API_KEY;
  if (!geminiApiKey || !firebaseApiKey) {
    return jsonResponse(503, {
      code: "AI_SERVICE_NOT_CONFIGURED",
      message: "The server is missing required AI configuration.",
    });
  }

  const authorization = request.headers.get("authorization") || "";
  const idToken = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!idToken) {
    return jsonResponse(401, {
      code: "AUTH_REQUIRED",
      message: "Sign in before sending a request.",
    });
  }

  try {
    const isAuthenticated = await verifyFirebaseIdToken(
      idToken,
      firebaseApiKey,
    );
    if (!isAuthenticated) {
      return jsonResponse(401, {
        code: "AUTH_REQUIRED",
        message: "Your sign-in has expired. Please sign in again.",
      });
    }
  } catch (error) {
    console.error("Firebase token verification failed:", error.message);
    return jsonResponse(503, {
      code: "AUTH_VERIFICATION_FAILED",
      message: "Could not verify the signed-in user.",
    });
  }

  const requestText = await request.text();
  if (requestText.length > MAX_REQUEST_SIZE) {
    return jsonResponse(413, {
      code: "REQUEST_TOO_LARGE",
      message: "The conversation is too large to send.",
    });
  }

  let body;
  try {
    body = JSON.parse(requestText);
  } catch {
    return jsonResponse(400, {
      code: "INVALID_REQUEST",
      message: "The request body must be valid JSON.",
    });
  }

  if (
    !Array.isArray(body?.messages) ||
    body.messages.length === 0 ||
    body.messages.length > MAX_MESSAGES
  ) {
    return jsonResponse(400, {
      code: "INVALID_MESSAGES",
      message: "The request must include a valid conversation.",
    });
  }

  let conversation;
  try {
    conversation = toGeminiContents(body.messages);
  } catch (error) {
    return jsonResponse(400, {
      code: "INVALID_MESSAGES",
      message: error.message,
    });
  }

  const requestedTokens = Number(body.max_tokens ?? NaN);
  const maxOutputTokens = Number.isFinite(requestedTokens)
    ? Math.max(
        MIN_OUTPUT_TOKENS,
        Math.min(MAX_OUTPUT_TOKENS, Math.floor(requestedTokens)),
      )
    : MAX_OUTPUT_TOKENS;
  const requestedTemperature = Number(body.temperature);
  const generationConfig = {
    maxOutputTokens,
    thinkingConfig: { thinkingLevel: "LOW" },
  };

  if (Number.isFinite(requestedTemperature)) {
    generationConfig.temperature = Math.max(
      0,
      Math.min(2, requestedTemperature),
    );
  }
  if (body.cleanJson) {
    generationConfig.responseMimeType = "application/json";
  }

  const configuredModel =
    process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  if (!/^[a-zA-Z0-9._-]+$/.test(configuredModel)) {
    return jsonResponse(500, {
      code: "INVALID_MODEL_CONFIGURATION",
      message: "The configured Gemini model name is invalid.",
    });
  }
  const modelCandidates = [
    configuredModel,
    ...GEMINI_FALLBACK_MODELS,
  ].filter(
    (model, index, models) =>
      /^[a-zA-Z0-9._-]+$/.test(model) && models.indexOf(model) === index,
  );
  const outcome = await generateReply(modelCandidates, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": geminiApiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: conversation.systemInstruction }],
      },
      contents: conversation.contents,
      generationConfig,
    }),
  });

  if (!outcome.reply) {
    const { status, code, providerCode, message } = outcome;
    return jsonResponse(status, { code, providerCode, message });
  }

  return jsonResponse(200, { reply: outcome.reply });
}

export default async function handler(request) {
  try {
    return await handleGeminiRequest(request);
  } catch (error) {
    console.error("Unhandled Gemini function error:", {
      name: error?.name,
      message: error?.message,
    });
    return jsonResponse(500, {
      code: "GEMINI_FUNCTION_ERROR",
      message: "Sakhi’s Gemini function encountered an unexpected error.",
    });
  }
}
