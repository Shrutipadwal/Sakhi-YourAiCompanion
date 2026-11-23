const FEMALE_VOICE_NAME =
  /female|heera|zira|hazel|jenny|aria|susan|samantha|victoria|karen|moira|tessa|fiona|serena|allison|kathy|ava|sara|sonia|neerja|priya|swara|raveena|aditi|veena|lekha|amy|emma|olivia|joanna|laura|lucia|nicky|ellen|natasha|libby|maisie|eloise|google (?:us|uk|australian) english/i;

export function getPreferredVoice(voices) {
  const googleHindi = voices.find(
    (voice) =>
      /google/i.test(voice.name) &&
      (/(hindi|हिन्दी|हिंदी)/i.test(voice.name) ||
        voice.lang?.toLowerCase().startsWith("hi")),
  );
  const heera = voices.find((voice) => /heera/i.test(voice.name));
  const otherFemaleVoice = voices.find(
    (voice) =>
      (typeof voice.gender === "string" &&
        voice.gender.toLowerCase() === "female") ||
      FEMALE_VOICE_NAME.test(voice.name),
  );

  return googleHindi || heera || otherFemaleVoice || null;
}
