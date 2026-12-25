/** Listen first: the words stay hidden until the question is answered. */
"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { speechLang } from "@/features/voice/lib/speech-lang";
import { SaveWordButton } from "../../words/components/SaveWordButton";
import { recordMistakeAction, recordPracticeAction } from "../../memory/actions";
import type { OverheardResult } from "../lib/schema";
import { ChoiceQuestion } from "./ChoiceQuestion";

export function OverheardPlayer({ result }: { result: OverheardResult }) {
  const [picked, setPicked] = useState<string | null>(null);
  const language = result.target_language;
  const lang = speechLang(language);
  const spoken = result.lines.map((line) => line.text).join("\n");

  async function answer(option: string) {
    setPicked(option);
    const saves = [recordPracticeAction({ activity: "overheard", topic: result.place })];
    if (option !== result.answer) {
      saves.push(
        recordMistakeAction({
          wrong: option.slice(0, 500),
          right: result.key_phrase.slice(0, 500),
          note: result.key_phrase_meaning.slice(0, 500),
          activity: "overheard",
        }),
      );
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
        <CardContent className="space-y-4 pt-6">
          <p className="text-sm text-muted-foreground">Listen first. The words appear after you answer.</p>
          <div className="flex flex-wrap gap-2">
            <ListenButton text={spoken} language={language} label="what you overheard" caption="Play" className="border border-border" />
            <ListenButton text={spoken} language={language} rate={0.65} label="what you overheard, slowly" caption="Play slowly" className="border border-border" />
          </div>
          <ChoiceQuestion question={result.question} options={result.options} answer={result.answer} picked={picked} onPick={answer} />
        </CardContent>
      </Card>
      {picked !== null && (
        <Card>
          <CardContent className="space-y-4 pt-6">
            <h2 className="text-sm font-semibold">What was said</h2>
            <ul className="space-y-3">
              {result.lines.map((line, index) => (
                <li key={index} className="space-y-0.5">
                  <p className="text-xs text-muted-foreground">{line.speaker}</p>
                  <p className="text-lg" dir="auto" lang={lang}>{line.text}</p>
                  {line.reading && <p className="text-sm text-muted-foreground">{line.reading}</p>}
                  <p className="text-sm" dir="auto">{line.translation}</p>
                </li>
              ))}
            </ul>
            <div className="space-y-1 rounded-lg border border-border bg-muted/50 p-3">
              <p className="text-xs text-muted-foreground">Key phrase</p>
              <p className="text-base font-medium" dir="auto" lang={lang}>{result.key_phrase}</p>
              {result.key_phrase_reading && <p className="text-sm text-muted-foreground">{result.key_phrase_reading}</p>}
              <p className="text-sm" dir="auto">{result.key_phrase_meaning}</p>
              <p className="text-sm text-muted-foreground" dir="auto">{result.explanation}</p>
              <SaveWordButton
                word={{
                  language,
                  text: result.key_phrase.slice(0, 500),
                  reading: result.key_phrase_reading.slice(0, 500),
                  meaning: result.key_phrase_meaning.slice(0, 1000),
                  source: "engine",
                }}
              />
            </div>
          </CardContent>
        </Card>
      )}
      <p className="text-xs text-muted-foreground">AI-generated practice. It is not a real announcement.</p>
    </div>
  );
}
