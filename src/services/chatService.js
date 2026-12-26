import {
  getMemoryProfile,
  mergeMemoryProfiles,
  saveMemoryProfile,
  isMemoryProfileEqual,
} from "./memoryService";
import {
  buildAssistantSystemPrompt,
  buildMemorySystemMessage,
} from "./promptService";
import { extractMemoryFromMessage } from "./memoryExtractionService";
import { shouldExtractMemoryFromMessage } from "./memoryEligibility";
import { sendGeminiRequest } from "../api";
import { fetchRecentConversationMessages } from "./messageService";
import { buildRecommendationSystemMessage } from "./recommendationService";

export async function sendMessageWithMemory(
  uid,
  conversationId,
  latestUserMessage,
  {
    excludeLatestAssistant = false,
    skipMemoryExtraction = false,
  } = {},
) {
  const memoryProfile = await getMemoryProfile(uid);

  const systemPrompt = buildAssistantSystemPrompt();
  const memoryMessage = buildMemorySystemMessage(memoryProfile);
  let recentHistory = await fetchRecentConversationMessages(
    uid,
    conversationId,
    6,
  );
  if (
    excludeLatestAssistant &&
    recentHistory[recentHistory.length - 1]?.role === "assistant"
  ) {
    recentHistory = recentHistory.slice(0, -1);
  }

  console.log("Loaded recent history messages:", recentHistory.length);

  const lastHistoryMessage = recentHistory[recentHistory.length - 1];
  const latestUserIncluded =
    lastHistoryMessage?.role === "user" &&
    lastHistoryMessage?.content === latestUserMessage;
  const recommendationMessage = buildRecommendationSystemMessage(
    [
      ...recentHistory.map((message) => message.content),
      ...(latestUserIncluded ? [] : [latestUserMessage]),
    ].join("\n"),
  );

  const assistantRequestMessages = [
    { role: "system", content: systemPrompt },
    { role: "system", content: memoryMessage },
    ...(recommendationMessage
      ? [{ role: "system", content: recommendationMessage }]
      : []),
    ...recentHistory.map((message) => ({
      role: message.role,
      content: message.content,
    })),
    ...(latestUserIncluded
      ? []
      : [
          {
            role: "user",
            content: latestUserMessage,
          },
        ]),
  ];

  console.log(
    "Prepared Gemini request messages:",
    assistantRequestMessages.length,
  );

  const assistantResponse = await sendGeminiRequest(
    assistantRequestMessages,
  );
  const assistantReply = assistantResponse.reply;
  console.log("Assistant response received");

  if (
    !skipMemoryExtraction &&
    shouldExtractMemoryFromMessage(latestUserMessage)
  ) {
    try {
      const extractedMemory = await extractMemoryFromMessage(
        latestUserMessage,
        memoryProfile,
      );
      const mergedMemory = mergeMemoryProfiles(memoryProfile, extractedMemory);

      if (!isMemoryProfileEqual(memoryProfile, mergedMemory)) {
        await saveMemoryProfile(uid, mergedMemory);
        console.log("Long-term memory updated");
      }
    } catch (error) {
      console.error("Memory extraction failed:", error);
    }
  }

  return assistantReply;
}
