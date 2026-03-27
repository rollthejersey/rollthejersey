// Basic profanity filter — add words as needed
const BLOCKED_WORDS = [
  "fuck", "shit", "ass", "bitch", "damn", "crap", "dick", "bastard",
  "piss", "cock", "cunt", "whore", "slut", "fag", "nigger", "retard",
  "idiot", "stupid", "moron", "dumb",
];

export function containsProfanity(text: string): { flagged: boolean; reason: string } {
  if (!text) return { flagged: false, reason: "" };
  const lower = text.toLowerCase();
  for (const word of BLOCKED_WORDS) {
    const regex = new RegExp(`\\b${word}\\b`, "i");
    if (regex.test(lower)) {
      return { flagged: true, reason: `Contains inappropriate language: "${word}"` };
    }
  }
  return { flagged: false, reason: "" };
}
