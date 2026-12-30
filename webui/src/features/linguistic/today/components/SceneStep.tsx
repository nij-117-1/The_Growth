/** Step 3: a very short scene. The learner answers three times and sees a correction each time. */
"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ErrorState, LoadingState } from "@/features/common/components/states";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { speechLang } from "@/features/voice/lib/speech-lang";
import { todayOpeningAction, todayReplyAction } from "../actions/today";
import type { Line, Opening } from "../lib/schemas";
import { SCENE_TURNS, type Session } from "../lib/session";

interface SceneStepProps {
  session: Session;
  language: string;
  onOpening: (opening: Opening) => void;
  onTurn: (turn: Session["turns"][number]) => void;
  onNext: () => void;
}

function CharacterLine({ line, language }: { line: Line; language: string }) {
  return (
    <div className="space-y-1 rounded-lg bg-muted p-3">
      <p dir="auto" lang={speechLang(language)} className="break-words text-lg font-semibold">
        {line.text}
      </p>
      {line.reading && <p className="break-words text-sm italic text-muted-foreground">{line.reading}</p>}
      <details>
        <summary className="flex min-h-11 cursor-pointer items-center text-sm text-muted-foreground md:min-h-8">
          Show meaning
        </summary>
        <p dir="auto" className="break-words text-sm">
          {line.meaning}
        </p>
      </details>
      <ListenButton text={line.text} language={language} rate={0.9} label={line.text} />
    </div>
  );
}

export function SceneStep({ session, language, onOpening, onTurn, onNext }: SceneStepProps) {
  const { opening, turns, lesson, placeId } = session;
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const finished = turns.length >= SCENE_TURNS;

  function run(task: () => Promise<void>) {
    setError(null);
    startTransition(async () => {
      try {
        await task();
      } catch {
        setError("Could not reach the server. Try again.");
      }
    });
  }

  const start = () =>
    run(async () => {
      const result = await todayOpeningAction(placeId, lesson?.phrases.map((item) => item.phrase) ?? []);
      if (result.ok) onOpening(result.data);
      else setError(result.error);
    });

  function send() {
    const text = message.trim();
    if (!text || !opening || isPending) return;
    run(async () => {
      const result = await todayReplyAction({
        placeId,
        setting: opening.setting,
        transcript: [opening.line.text, ...turns.flatMap((turn) => [turn.learner, turn.reply.line.text])].slice(
          0,
          SCENE_TURNS * 2,
        ),
        message: text,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onTurn({ learner: text, reply: result.data });
      setMessage("");
    });
  }

  // Retrying a failed answer keeps the text the learner wrote.
  const errorText = error && <ErrorState message={error} onRetry={opening ? send : start} />;

  if (!opening) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Answer {SCENE_TURNS} times. What you write is sent to the AI model, which corrects it.
        </p>
        {isPending ? (
          <LoadingState label="Setting the scene…" />
        ) : error ? (
          errorText
        ) : (
          <Button type="button" className="h-11 md:h-9" onClick={start}>
            Start the scene
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p dir="auto">{opening.setting}</p>
      <p className="text-xs text-muted-foreground">Lines and corrections are AI-generated.</p>
      <CharacterLine line={opening.line} language={language} />
      {turns.map((turn, index) => (
        <div key={index} className="space-y-2">
          <div className="ml-6 space-y-1 rounded-lg border p-3">
            <p dir="auto" className="break-words">
              {turn.learner}
            </p>
            <p className="text-sm font-medium">{turn.reply.is_correct ? "That works." : "A better way to say it:"}</p>
            {!turn.reply.is_correct && (
              <>
                <p dir="auto" lang={speechLang(language)} className="break-words text-lg font-semibold">
                  {turn.reply.correction}
                </p>
                {turn.reply.correction_reading && (
                  <p className="break-words text-sm italic text-muted-foreground">{turn.reply.correction_reading}</p>
                )}
                <ListenButton text={turn.reply.correction} language={language} rate={0.9} label={turn.reply.correction} />
              </>
            )}
            <p dir="auto" className="break-words text-sm text-muted-foreground">
              {turn.reply.assessment}
            </p>
          </div>
          <CharacterLine line={turn.reply.line} language={language} />
        </div>
      ))}

      {finished ? (
        <Button type="button" className="h-11 md:h-9" onClick={onNext}>
          Finish session
        </Button>
      ) : (
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
        >
          <p role="status" className="text-sm text-muted-foreground">
            {isPending ? "Reading your answer…" : `Your answer ${turns.length + 1} of ${SCENE_TURNS}`}
          </p>
          <Textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            maxLength={300}
            rows={2}
            dir="auto"
            aria-label="Your answer"
            placeholder={`Answer in ${language}. Romanized typing is fine.`}
            className="text-base md:text-sm"
          />
          <Button type="submit" className="h-11 md:h-9" disabled={isPending || !message.trim()}>
            Send
          </Button>
          {errorText}
        </form>
      )}
    </div>
  );
}
