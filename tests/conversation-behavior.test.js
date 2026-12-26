import assert from "node:assert/strict";
import test from "node:test";
import { generateConversationTitle } from "../src/services/conversationTitleService.js";
import { shouldExtractMemoryFromMessage } from "../src/services/memoryEligibility.js";
import {
  buildAssistantSystemPrompt,
  COMPANION_SYSTEM_PROMPT,
} from "../src/services/promptService.js";
import { getPreferredVoice } from "../src/services/voiceSelection.js";
import {
  buildRecommendationSystemMessage,
  detectRecommendationCategory,
} from "../src/services/recommendationService.js";
import { splitTextWithUrls } from "../src/services/linkifyService.js";

const styleChats = [
  {
    category: "greeting",
    user: "Hi",
    checks: ["simple greeting", "no invented context"],
  },
  {
    category: "emotional check-in",
    user: "I’m feeling calm today.",
    checks: ["acknowledge the stated feeling", "no assumed problem"],
  },
  {
    category: "career question",
    user: "I want to become a project manager. Where should I start?",
    checks: ["answer the question directly", "one useful next step"],
  },
  {
    category: "follow-up",
    history: [
      { role: "user", content: "I want to become a project manager." },
      {
        role: "assistant",
        content: "What part of project management interests you most?",
      },
    ],
    user: "Planning projects and working with people.",
    checks: ["continue the existing thread", "avoid repeating the question"],
  },
];

test("local conversation titles do not make an AI request", () => {
  assert.equal(generateConversationTitle("Hi"), "New Chat");
  assert.equal(
    generateConversationTitle("Hi Sakhi, I want to learn project management."),
    "I want to learn project management",
  );
  assert.equal(
    generateConversationTitle("Hi! I want to learn project management."),
    "I want to learn project management",
  );
  assert.ok(generateConversationTitle("A".repeat(100)).length <= 40);
});

test("memory extraction is limited to likely lasting personal details", () => {
  const lastingDetails = [
    "I’m a product manager.",
    "My goal is to find a project management internship.",
    "I want to become a project manager.",
    "I enjoy dancing.",
    "I prefer short explanations.",
    "My younger brother is Rohan.",
  ];
  const transientMessages = [
    "Hi Sakhi!",
    "I’m feeling calm today.",
    "That sounds nice.",
    "How are you?",
    "I had a busy morning.",
  ];

  for (const message of lastingDetails) {
    assert.equal(shouldExtractMemoryFromMessage(message), true, message);
  }
  for (const message of transientMessages) {
    assert.equal(shouldExtractMemoryFromMessage(message), false, message);
  }
});

test("style evaluation cases cover the requested chat types", () => {
  assert.deepEqual(
    styleChats.map(({ category }) => category),
    ["greeting", "emotional check-in", "career question", "follow-up"],
  );
  assert.ok(styleChats.every(({ user, checks }) => user && checks.length > 0));
});

test("persona prompt protects against assumptions and repetitive questions", () => {
  const prompt = buildAssistantSystemPrompt();
  assert.match(COMPANION_SYSTEM_PROMPT, /trusted friend/i);
  assert.match(COMPANION_SYSTEM_PROMPT, /do not assume/i);
  assert.match(prompt, /Do not add a question to every reply/i);
  assert.match(prompt, /Do not repeat generic questions/i);
  assert.match(prompt, /Answer the user's direct question/i);
});

test("persona prompt allows detailed guidance when the user needs it", () => {
  const prompt = buildAssistantSystemPrompt();

  assert.match(prompt, /give enough detail to be genuinely useful/i);
  assert.match(prompt, /Give a detailed answer when the user asks/i);
  assert.match(prompt, /complete answer rather than a short fragment/i);
  assert.match(prompt, /do not stop at a partial answer/i);
  assert.match(prompt, /Use emojis occasionally/i);
  assert.match(prompt, /Never explain, describe, or talk about an emoji/i);
  assert.doesNotMatch(prompt, /Use a few well-placed emojis/i);
  assert.doesNotMatch(prompt, /short paragraphs or a few clear bullets/i);
});

test("Sakhi replies in English unless the user asks for another language", () => {
  assert.match(buildAssistantSystemPrompt(), /Reply in English by default/);
});

test("recommendations recognize common user interests and needs", () => {
  assert.equal(
    detectRecommendationCategory(
      "I want to learn project management.",
    )?.id,
    "project-management",
  );
  assert.equal(
    detectRecommendationCategory("I like makeup tutorials.")?.id,
    "makeup",
  );
  assert.equal(
    detectRecommendationCategory("I am going through a breakup.")?.id,
    "breakup",
  );
  assert.equal(
    detectRecommendationCategory("I feel depressed today.")?.id,
    "mental-wellness",
  );
  assert.equal(
    detectRecommendationCategory("I want to die.")?.id,
    "mental-wellness",
  );
  assert.equal(detectRecommendationCategory("Hi Sakhi"), null);
});

test("recommendation context uses curated links and practical activities", () => {
  const context = buildRecommendationSystemMessage(
    "I want to learn project management.",
  );

  assert.match(context, /Adriana Girdler/);
  assert.match(context, /https:\/\/www\.youtube\.com\/@adrianagirdler/);
  assert.match(context, /Create a simple project plan/);
  assert.match(context, /Do not invent or change YouTube links/i);

  const crisisContext = buildRecommendationSystemMessage("I want to die.");
  assert.match(crisisContext, /local emergency services or a crisis service/i);
});

test("plain URLs are split into clickable link parts", () => {
  const parts = splitTextWithUrls(
    "Try https://www.youtube.com/@adrianagirdler for project management.",
  );

  assert.deepEqual(parts, [
    { type: "text", text: "Try " },
    {
      type: "url",
      text: "https://www.youtube.com/@adrianagirdler",
      url: "https://www.youtube.com/@adrianagirdler",
    },
    { type: "text", text: " for project management." },
  ]);
});

test("spoken voice fallback prefers Google Hindi, Heera, then female names", () => {
  const voices = [
    { name: "Google हिन्दी", lang: "hi-IN" },
    { name: "Microsoft Heera", lang: "en-IN" },
    { name: "Microsoft David", lang: "en-US" },
    { name: "Samantha", lang: "en-US" },
    { name: "Google US English", lang: "en-US" },
  ];

  assert.equal(getPreferredVoice(voices), voices[0]);
  assert.equal(getPreferredVoice(voices.slice(1)), voices[1]);
  assert.equal(getPreferredVoice(voices.slice(2)), voices[3]);
  assert.equal(getPreferredVoice([voices[2]]), null);
});
