const URL_PATTERN = /https?:\/\/[^\s<]+/gi;
const TRAILING_PUNCTUATION = /[.,!?;:)\]}]+$/;

export function splitTextWithUrls(text) {
  const value = String(text || "");
  const parts = [];
  let lastIndex = 0;

  for (const match of value.matchAll(URL_PATTERN)) {
    const matchIndex = match.index;
    const rawUrl = match[0];
    const trailing = rawUrl.match(TRAILING_PUNCTUATION)?.[0] || "";
    const url = trailing ? rawUrl.slice(0, -trailing.length) : rawUrl;

    if (matchIndex > lastIndex) {
      parts.push({ type: "text", text: value.slice(lastIndex, matchIndex) });
    }
    parts.push({ type: "url", text: url, url });
    if (trailing) {
      parts.push({ type: "text", text: trailing });
    }
    lastIndex = matchIndex + rawUrl.length;
  }

  if (lastIndex < value.length) {
    parts.push({ type: "text", text: value.slice(lastIndex) });
  }

  return parts;
}
