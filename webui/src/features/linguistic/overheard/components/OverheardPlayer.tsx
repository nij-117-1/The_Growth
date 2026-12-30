/** Listen first: the words stay hidden until the question is answered. */
"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { speechLang } from "@/features/voice/lib/speech-lang";
import { SaveWordButton } from "../../words/components/SaveWordButton";
import { recordMistakeAction, recordPracticeAction } from "../../memory/actions";
import { findPlace } from "../../shared/places";
import type { OverheardResult } from "../lib/schema";
import { tallyText, type Tally } from "../lib/tally";
import { ChoiceQuestion } from "./ChoiceQuestion";

interface Props {
  result: OverheardResult;
  tally: Tally;
  /** Called once per question, with whether the pick was right. */
  onAnswered: (correct: boolean) => void;
  /** Starts another listening. Disabled while a run is in flight or no pair is chosen. */
  onAnother: () => void;
  anotherDisabled: boolean;
}

export function OverheardPlayer({ result, tally, onAnswered, onAnother, anotherDisabled }: Props) {
  const [picked, setPicked] = useState<string | null>(null);
  const language = result.target_language;
  const lang = speechLang(language);
  const spoken = result.lines.map((line) => line.text).join("\n");
  const placeTitle = findPlace(result.place)?.title ?? "Somewhere else";
  const correct = picked !== null && picked === result.answer;
  const summary = tallyText(tally);

  async function answer(option: string) {
    if (picked !== null) return;
    setPicked(option);
    onAnswered(option === result.answer);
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
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-1">
        <p className="text-sm text-muted-foreground">
          Scene: <span className="font-medium text-foreground">{placeTitle}</span>
        </p>
        {summary && <p className="text-sm text-muted-foreground">{summary}</p>}
      </div>

      <Card>
        <CardContent className="space-y-4 pt-0">
          <div className="space-y-1">
            <p className="text-sm font-medium">Listen first</p>
            <p className="text-sm text-muted-foreground">The words appear after you answer.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ListenButton text={spoken} language={language} label="what you overheard" caption="Play" className="min-h-11 border border-border md:min-h-9" />
            <ListenButton text={spoken} language={language} rate={0.65} label="what you overheard, slowly" caption="Play slowly" className="min-h-11 border border-border md:min-h-9" />
          </div>
          <ChoiceQuestion question={result.question} options={result.options} answer={result.answer} picked={picked} onPick={answer} />
        </CardContent>
      </Card>

      {picked !== null && (
        <Card>
          <CardContent className="space-y-4 pt-0">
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
              <p className="text-xs text-muted-foreground">{correct ? "The phrase that gave the answer" : "The phrase you needed"}</p>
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

      {picked !== null && (
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button type="button" className="h-11 w-full sm:w-auto md:h-9" disabled={anotherDisabled} onClick={onAnother}>
            Hear another
          </Button>
        </div>
      )}
      <p className="text-xs text-muted-foreground">AI-generated practice. It is not a real announcement.</p>
    </div>
  );
}
