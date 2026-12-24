/**
 * Form options and example words for the Poet Engine.
 */
import type { FieldOption } from "@/features/learning/explainer/components/fields";
import { withRandom } from "@/lib/random-choice";

export const poeticStyleOptions: FieldOption[] = withRandom([
  { value: "Shayari/Couplet", label: "Shayari / Couplet" },
  { value: "Haiku", label: "Haiku" },
  { value: "Metaphorical Prose", label: "Metaphorical Prose" },
  { value: "Ghazal-style", label: "Ghazal-style" },
]);

/** Words that carry more than a dictionary gives, per target language. */
const EXAMPLE_WORDS: Record<string, string[]> = {
  arabic: ["طرب", "غربة"],
  chinese: ["缘分", "乡愁"],
  french: ["dépaysement", "flâner"],
  german: ["Fernweh", "Feierabend"],
  greek: ["μεράκι", "φιλότιμο"],
  hindi: ["विरह", "अपनापन"],
  italian: ["meriggiare", "magari"],
  japanese: ["木漏れ日", "侘寂"],
  korean: ["정", "눈치"],
  mandarin: ["缘分", "乡愁"],
  persian: ["دلتنگی", "عشق"],
  portuguese: ["saudade", "cafuné"],
  russian: ["тоска", "уют"],
  spanish: ["sobremesa", "duende"],
  turkish: ["hüzün", "gurbet"],
  urdu: ["عشق", "فراق"],
};

/** For other languages: ideas in everyday words. The model picks the matching target word. */
const FALLBACK_WORDS = ["longing", "home", "first rain"];

export function exampleWords(targetLanguage: string): string[] {
  return EXAMPLE_WORDS[targetLanguage.trim().toLowerCase()] ?? FALLBACK_WORDS;
}
