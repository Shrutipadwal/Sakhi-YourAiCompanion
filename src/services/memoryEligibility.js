const LASTING_DETAIL_PATTERNS = [
  /\bmy name is\b/i,
  /\bmy (?:career|job|profession|goal|dream|hobby|interest|preference|study habits?|learning style|learning preferences?|important people)\b/i,
  /\bmy (?:(?:younger|older|elder|little|big)\s+)?(?:brother|sister|mother|father|parent|child|partner|husband|wife|friend)\b/i,
  /\bi have (?:a|an|one|two|three)\s+(?:(?:younger|older|elder|little|big)\s+)?(?:brother|sister|mother|father|parent|child)\b/i,
  /\bi(?:['’]m| am) (?:a|an)\s+[a-z]/i,
  /\bi work (?:as|in|at)\b/i,
  /\bi study (?:at|in|)\s*[a-z]/i,
  /\bi (?:want|hope|plan|aim|intend|would like) to (?:become|learn|study|work|pursue|switch|build|start|improve)\b/i,
  /\bi (?:love|enjoy|like) (?:[a-z]+ing|to [a-z]+)/i,
  /\bi prefer\b/i,
  /\bi learn best\b/i,
  /\bi usually (?:study|work|learn|practice)\b/i,
  /\bi struggle with\b/i,
  /\bin my free time\b/i,
];

export function shouldExtractMemoryFromMessage(message) {
  if (typeof message !== "string" || !message.trim()) {
    return false;
  }

  return LASTING_DETAIL_PATTERNS.some((pattern) => pattern.test(message));
}
