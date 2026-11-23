const MAX_TITLE_LENGTH = 40;

export function generateConversationTitle(userMessage) {
  const firstLine = userMessage
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(?:hi|hello|hey)(?:\s+sakhi)?\b[,!.\s-]*/i, "")
    .replace(/^sakhi\b[,!:\s-]*/i, "")
    .split(/[.!?\n]/, 1)[0]
    .trim();

  if (firstLine.length < 3) {
    return "New Chat";
  }

  if (firstLine.length <= MAX_TITLE_LENGTH) {
    return firstLine.charAt(0).toUpperCase() + firstLine.slice(1);
  }

  const truncatedTitle = firstLine.slice(0, MAX_TITLE_LENGTH - 1);
  const lastSpace = truncatedTitle.lastIndexOf(" ");
  const title =
    lastSpace > 0 ? truncatedTitle.slice(0, lastSpace) : truncatedTitle;

  return `${title.trim()}…`;
}
