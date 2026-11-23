import { auth } from "./firebase";

export async function sendGeminiRequest(messages, options = {}) {
  const user = auth.currentUser;
  if (!user) {
    const authError = new Error("Sign in before sending a Gemini request.");
    authError.status = 401;
    authError.code = "AUTH_REQUIRED";
    throw authError;
  }

  const idToken = await user.getIdToken();
  const response = await fetch("/.netlify/functions/gemini", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messages,
      max_tokens: options.max_tokens,
      temperature: options.temperature,
      cleanJson: Boolean(options.cleanJson),
    }),
  });

  let data;
  try {
    data = await response.json();
  } catch {
    const invalidResponseError = new Error(
      "The Gemini service returned an invalid response.",
    );
    invalidResponseError.status = response.status;
    invalidResponseError.code = "INVALID_FUNCTION_RESPONSE";
    throw invalidResponseError;
  }

  if (!response.ok) {
    const requestError = new Error(
      data?.message || `Gemini request failed with status ${response.status}.`,
    );
    requestError.status = response.status;
    requestError.code = data?.code;
    requestError.providerCode = data?.providerCode;
    throw requestError;
  }

  if (typeof data?.reply !== "string" || !data.reply.trim()) {
    const emptyReplyError = new Error("Gemini returned an empty text response.");
    emptyReplyError.code = "EMPTY_ASSISTANT_CONTENT";
    throw emptyReplyError;
  }

  return { reply: data.reply };
}
