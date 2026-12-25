/** The story, one tappable sentence at a time, then its words and questions. */
"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { speechLang } from "@/features/voice/lib/speech-lang";
import { recordMistakeAction, recordPracticeAction } from "../../memory/actions";
import { ChoiceQuestion } from "../../overheard/components/ChoiceQuestion";
import { SaveWordButton } from "../../words/components/SaveWordButton";
import type { StoryResult } from "../lib/schema";

export function StoryReader({ story }: { story: StoryResult }) {
  const [open, setOpen] = useState<number | null>(null);
  const [picked, setPicked] = useState<Record<number, string>>({});
  const language = story.target_language;
  const lang = speechLang(language);
  const whole = story.sentences.map((sentence) => sentence.text).join("\n");

  async function answer(index: number, option: string) {
    const next = { ...picked, [index]: option };
    setPicked(next);
    const question = story.questions[index];
    const saves: Promise<{ ok: boolean }>[] = [];
    if (option !== question.answer) {
      saves.push(
        recordMistakeAction({
          wrong: option.slice(0, 500),
          right: question.key_phrase.slice(0, 500),
          note: question.key_phrase_meaning.slice(0, 500),
          activity: "story",
        }),
      );
    }
    if (Object.keys(next).length === story.questions.length) {
      saves.push(recordPracticeAction({ activity: "story", topic: story.title.slice(0, 200) }));
    }
    try {
      if ((await Promise.all(saves)).some((saved) => !saved.ok)) toast.error("Your progress could not be saved.");
    } catch {
      toast.error("Your progress could not be saved.");
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-3 pt-6">
          <div>
            <h2 className="text-xl font-semibold" dir="auto" lang={lang}>{story.title}</h2>
            <p className="text-sm text-muted-foreground" dir="auto">{story.title_translation}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ListenButton text={whole} language={language} label="the story" caption="Play story" />
            <ListenButton text={whole} language={language} rate={0.65} label="the story, slowly" caption="Play slowly" />
          </div>
          <p className="text-sm text-muted-foreground">Tap a sentence to see its reading and meaning.</p>
          <ul className="space-y-1">
            {story.sentences.map((sentence, index) => (
              <li key={index}>
                <button
                  type="button"
                  aria-expanded={open === index}
                  onClick={() => setOpen(open === index ? null : index)}
                  className="min-h-11 w-full rounded-md px-2 py-1 text-left text-lg leading-relaxed hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <span dir="auto" lang={lang} className="block">{sentence.text}</span>
                </button>
                {open === index && (
                  <div className="space-y-0.5 px-2 pb-2">
                    {sentence.reading && <p className="text-sm text-muted-foreground">{sentence.reading}</p>}
                    <p className="text-sm" dir="auto">{sentence.translation}</p>
                    <ListenButton text={sentence.text} language={language} label={`sentence ${index + 1}`} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-3 pt-6">
          <h2 className="text-sm font-semibold">Words</h2>
          {story.known_words.length > 0 ? (
            <p className="text-sm text-muted-foreground">
              From My Words:{" "}
              {story.known_words.map((word, index) => (
                <span key={word.text}>
                  {index > 0 && ", "}
                  <span dir="auto" lang={lang} className="text-foreground">{word.text}</span> ({word.meaning})
                </span>
              ))}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">This story uses none of your saved words yet. Save some below.</p>
          )}
          <ul className="divide-y divide-border">
            {story.new_words.map((word) => (
              <li key={word.text} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p dir="auto" lang={lang} className="text-base">{word.text}</p>
                  <p className="text-sm text-muted-foreground">{[word.reading, word.meaning].filter(Boolean).join(" · ")}</p>
                </div>
                <SaveWordButton
                  word={{ language, text: word.text.slice(0, 500), reading: word.reading.slice(0, 500), meaning: word.meaning.slice(0, 1000), source: "engine" }}
                />
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-5 pt-6">
          <h2 className="text-sm font-semibold">Did you understand?</h2>
          {story.questions.map((question, index) => (
            <div key={index} className="space-y-1">
              <ChoiceQuestion
                question={question.question}
                options={question.options}
                answer={question.answer}
                picked={picked[index] ?? null}
                onPick={(option) => void answer(index, option)}
              />
              {picked[index] !== undefined && (
                <p className="text-sm text-muted-foreground">
                  <span dir="auto" lang={lang} className="text-foreground">{question.key_phrase}</span> = {question.key_phrase_meaning}
                </p>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">AI-generated story. It may contain mistakes.</p>
    </div>
  );
}
