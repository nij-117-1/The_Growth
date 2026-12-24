/**
 * Pure helpers for showing and exporting an idiom lesson.
 */
import type { IdiomLesson } from "../types";

export interface DialogueLine {
  /** Speaker name, or "" for a narration line. */
  speaker: string;
  text: string;
}

/**
 * Splits a dialogue script into turns. Older lessons may contain Markdown (bold names, bullets),
 * which is stripped so no raw asterisks show.
 */
export function parseDialogue(script: string): DialogueLine[] {
  return script
    .split("\n")
    .map((raw) =>
      raw
        .replace(/^\s*(?:[-*+>]\s+|#{1,6}\s+)/, "")
        .replace(/\*\*|__|\*/g, "")
        .trim()
    )
    .filter((line) => line && !/^-{3,}$/.test(line))
    .map((line) => {
      // Latin and full-width colons. A long prefix is a sentence with a colon, not a name.
      const match = /^([^:：]{1,30})[:：]\s*(.+)$/.exec(line);
      return match ? { speaker: match[1].trim(), text: match[2].trim() } : { speaker: "", text: line };
    });
}

/** The lesson as a Markdown document, for Copy and Download. */
export function idiomToMarkdown(lesson: IdiomLesson): string {
  const dialogue = (script: string) =>
    parseDialogue(script)
      .map((line) => (line.speaker ? `- **${line.speaker}:** ${line.text}` : `- ${line.text}`))
      .join("\n");
  const section = (title: string, body: string) => (body.trim() ? `## ${title}\n\n${body.trim()}` : "");

  const meaning = [
    lesson.figurative_meaning,
    lesson.literal_meaning && `**Word for word:** ${lesson.literal_meaning}`,
    lesson.equivalent_in_native_language &&
      `**Equivalent in ${lesson.native_language || "your language"}:** ${lesson.equivalent_in_native_language}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  return (
    [
      `# ${lesson.idiom_in_target_language}`,
      lesson.phonetic_pronunciation && `*${lesson.phonetic_pronunciation}*`,
      section("What it means", meaning),
      section("In a conversation", dialogue(lesson.dialogue_scenario)),
      section("Translation", dialogue(lesson.dialogue_translation)),
      section("When to use it", lesson.cultural_context),
      "_AI-generated. Check with a native speaker before relying on it._",
    ]
      .filter(Boolean)
      .join("\n\n") + "\n"
  );
}
