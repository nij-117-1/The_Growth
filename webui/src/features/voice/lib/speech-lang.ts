/** BCP 47 tags for language names, used for the `lang` attribute and the browser voice. */
const TAGS: Record<string, string> = {
  arabic: "ar", bengali: "bn", bulgarian: "bg", cantonese: "zh-HK", catalan: "ca", chinese: "zh-CN",
  croatian: "hr", czech: "cs", danish: "da", dutch: "nl", english: "en", estonian: "et", farsi: "fa",
  filipino: "fil", finnish: "fi", french: "fr", german: "de", greek: "el", gujarati: "gu",
  hebrew: "he", hindi: "hi", hungarian: "hu", icelandic: "is", indonesian: "id", irish: "ga",
  italian: "it", japanese: "ja", kannada: "kn", korean: "ko", latvian: "lv", lithuanian: "lt",
  malay: "ms", malayalam: "ml", mandarin: "zh-CN", marathi: "mr", nepali: "ne", norwegian: "nb",
  persian: "fa", polish: "pl", portuguese: "pt", punjabi: "pa", romanian: "ro", russian: "ru",
  serbian: "sr", slovak: "sk", slovenian: "sl", spanish: "es", swahili: "sw", swedish: "sv",
  tagalog: "tl", tamil: "ta", telugu: "te", thai: "th", turkish: "tr", ukrainian: "uk", urdu: "ur",
  vietnamese: "vi", welsh: "cy",
};

/** Undefined for unknown names, which leaves the choice to the browser. */
export function speechLang(language: string | undefined): string | undefined {
  // "Brazilian Portuguese" or "Chinese (Mandarin)": use the first known word.
  const word = language?.toLowerCase().split(/[^a-z]+/).find((part) => Object.hasOwn(TAGS, part));
  return word ? TAGS[word] : undefined;
}
