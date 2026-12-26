const RECOMMENDATION_CATEGORIES = [
  {
    id: "project-management",
    terms: [
      "project management",
      "project manager",
      "scrum",
      "agile",
      "kanban",
      "jira",
    ],
    label: "Project management",
    resources: [
      {
        name: "Adriana Girdler",
        url: "https://www.youtube.com/@adrianagirdler",
      },
      {
        name: "Project Management Institute",
        url: "https://www.youtube.com/@PMInstitute",
      },
      {
        name: "Simplilearn",
        url: "https://www.youtube.com/@SimplilearnOfficial",
      },
    ],
    activities: [
      "Try a free project-management course",
      "Create a simple project plan for one goal",
      "Practice a Kanban board with three columns",
    ],
  },
  {
    id: "career",
    terms: [
      "career",
      "job",
      "interview",
      "resume",
      "cv",
      "linkedin",
      "internship",
      "work",
    ],
    label: "Career growth",
    resources: [
      { name: "Indeed", url: "https://www.youtube.com/@indeed" },
      { name: "TED", url: "https://www.youtube.com/@TED" },
      {
        name: "freeCodeCamp",
        url: "https://www.youtube.com/@freecodecamp",
      },
    ],
    activities: [
      "Write one achievable career goal",
      "Practice a short introduction for interviews",
      "Improve one resume or LinkedIn section",
    ],
  },
  {
    id: "makeup",
    terms: ["makeup", "beauty", "cosmetics", "foundation", "eyeliner"],
    label: "Makeup and beauty",
    resources: [
      {
        name: "Huda Beauty",
        url: "https://www.youtube.com/@hudabeauty",
      },
      {
        name: "NikkieTutorials",
        url: "https://www.youtube.com/@NikkieTutorials",
      },
      {
        name: "Robert Welsh",
        url: "https://www.youtube.com/@RobertWelsh",
      },
    ],
    activities: [
      "Try one beginner makeup look",
      "Practice a simple skincare routine",
      "Watch a tutorial before buying new products",
    ],
  },
  {
    id: "study",
    terms: [
      "study",
      "exam",
      "learn",
      "productivity",
      "procrastination",
      "focus",
      "time management",
    ],
    label: "Studying and productivity",
    resources: [
      {
        name: "Thomas Frank",
        url: "https://www.youtube.com/@Thomasfrank",
      },
      {
        name: "Ali Abdaal",
        url: "https://www.youtube.com/@aliabdaal",
      },
      {
        name: "CrashCourse",
        url: "https://www.youtube.com/@crashcourse",
      },
    ],
    activities: [
      "Try a 25-minute focused study session",
      "Make a three-item study plan",
      "Review one topic without your phone",
    ],
  },
  {
    id: "coding",
    terms: [
      "coding",
      "programming",
      "developer",
      "software",
      "javascript",
      "python",
      "html",
      "css",
    ],
    label: "Coding",
    resources: [
      {
        name: "freeCodeCamp",
        url: "https://www.youtube.com/@freecodecamp",
      },
      {
        name: "Traversy Media",
        url: "https://www.youtube.com/@TraversyMedia",
      },
      { name: "CS50", url: "https://www.youtube.com/@cs50" },
    ],
    activities: [
      "Build a tiny project in one sitting",
      "Practice one coding concept",
      "Explain a concept in your own words",
    ],
  },
  {
    id: "mental-wellness",
    terms: [
      "depressed",
      "depression",
      "sad",
      "anxiety",
      "anxious",
      "stress",
      "stressed",
      "overwhelmed",
      "lonely",
      "panic",
      "suicide",
      "self harm",
      "self-harm",
      "hurt myself",
      "kill myself",
      "want to die",
      "end my life",
    ],
    label: "Mental wellness",
    resources: [
      {
        name: "Therapy in a Nutshell",
        url: "https://www.youtube.com/@TherapyinaNutshell",
      },
      {
        name: "The School of Life",
        url: "https://www.youtube.com/@theschooloflifetv",
      },
      {
        name: "Headspace",
        url: "https://www.youtube.com/@Headspace",
      },
    ],
    activities: [
      "Take five slow breaths",
      "Write down one worry and one small next step",
      "Step outside or take a short walk",
    ],
  },
  {
    id: "breakup",
    terms: ["breakup", "break up", "heartbroken", "ex"],
    label: "Breakup recovery",
    resources: [
      {
        name: "Therapy in a Nutshell",
        url: "https://www.youtube.com/@TherapyinaNutshell",
      },
      {
        name: "The School of Life",
        url: "https://www.youtube.com/@theschooloflifetv",
      },
      { name: "Psych2Go", url: "https://www.youtube.com/@Psych2Go" },
    ],
    activities: [
      "Write what you need to release",
      "Take a short break from checking their profile",
      "Reach out to someone you trust",
    ],
  },
  {
    id: "music",
    terms: ["music", "song", "singing", "guitar", "piano", "playlist"],
    label: "Music",
    resources: [
      {
        name: "JustinGuitar",
        url: "https://www.youtube.com/@JustinGuitar",
      },
      {
        name: "Rick Beato",
        url: "https://www.youtube.com/@RickBeato",
      },
      {
        name: "Adam Neely",
        url: "https://www.youtube.com/@AdamNeely",
      },
    ],
    activities: [
      "Learn one simple chord or scale",
      "Make a playlist for your current mood",
      "Practice for ten minutes",
    ],
  },
  {
    id: "fitness",
    terms: [
      "exercise",
      "fitness",
      "workout",
      "yoga",
      "stretch",
      "health",
    ],
    label: "Fitness and wellness",
    resources: [
      {
        name: "Yoga With Adriene",
        url: "https://www.youtube.com/@yogawithadriene",
      },
      {
        name: "FitnessBlender",
        url: "https://www.youtube.com/@FitnessBlender",
      },
    ],
    activities: [
      "Try a short beginner workout",
      "Do a five-minute stretch",
      "Take a comfortable walk",
    ],
  },
  {
    id: "cooking",
    terms: ["cook", "cooking", "recipe", "baking", "food"],
    label: "Cooking",
    resources: [
      {
        name: "Pro Home Cooks",
        url: "https://www.youtube.com/@ProHomeCooks",
      },
      {
        name: "Binging with Babish",
        url: "https://www.youtube.com/@bingingwithbabish",
      },
    ],
    activities: [
      "Try one easy recipe",
      "Plan a simple meal",
      "Practice one new cooking skill",
    ],
  },
  {
    id: "art",
    terms: ["drawing", "draw", "art", "painting", "sketch", "creative"],
    label: "Art and creativity",
    resources: [
      {
        name: "Draw with Jazza",
        url: "https://www.youtube.com/@DrawWithJazza",
      },
      {
        name: "The Art Sherpa",
        url: "https://www.youtube.com/@TheArtSherpa",
      },
    ],
    activities: [
      "Draw for ten minutes without judging it",
      "Try one beginner tutorial",
      "Make something with materials you already have",
    ],
  },
  {
    id: "language",
    terms: ["language", "english", "spanish", "french", "german", "hindi"],
    label: "Language learning",
    resources: [
      {
        name: "English with Lucy",
        url: "https://www.youtube.com/@EnglishwithLucy",
      },
      {
        name: "Easy Languages",
        url: "https://www.youtube.com/@EasyLanguages",
      },
    ],
    activities: [
      "Learn five useful words",
      "Practice a short conversation",
      "Watch a short video with captions",
    ],
  },
];

const RECOMMENDATION_INTENT_TERMS = [
  "recommend",
  "suggest",
  "channel",
  "youtube",
  "video",
  "learn",
  "want to",
  "interested",
  "like",
  "love",
  "bored",
  "feeling",
  "feel",
  "depressed",
  "depression",
  "kill myself",
  "hurt myself",
  "self harm",
  "self-harm",
  "suicide",
  "end my life",
  "going through",
  "help me",
];

function normalizeText(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function includesTerm(text, term) {
  return text.includes(term);
}

export function detectRecommendationCategory(message) {
  const normalizedMessage = normalizeText(message);
  const hasRecommendationIntent = RECOMMENDATION_INTENT_TERMS.some((term) =>
    includesTerm(normalizedMessage, term),
  );

  if (!hasRecommendationIntent) {
    return null;
  }

  return (
    RECOMMENDATION_CATEGORIES.find(({ terms }) =>
      terms.some((term) => includesTerm(normalizedMessage, term)),
    ) ?? null
  );
}

export function buildRecommendationSystemMessage(message) {
  const category = detectRecommendationCategory(message);
  if (!category) {
    return "";
  }

  const resourceLines = category.resources
    .map(({ name, url }) => `- ${name}: ${url}`)
    .join("\n");
  const activityLines = category.activities
    .map((activity) => `- ${activity}`)
    .join("\n");

  const crisisGuidance =
    category.id === "mental-wellness"
      ? `\nIf the user mentions self-harm, suicide, or immediate danger, stay calm and encourage them to contact local emergency services or a crisis service now, and reach out to someone they trust. Do not present yourself as a therapist.\n`
      : "";

  return `Recommendation context for ${category.label}:
Use these curated YouTube channels when they naturally fit the conversation:
${resourceLines}

Useful activities:
${activityLines}

Give only a few relevant suggestions, explain why they fit, and include the channel links exactly as provided.
Do not invent or change YouTube links.
For a direct request, answer it before adding recommendations.
Do not make the user feel pressured to click a link.
${crisisGuidance}`.trim();
}
