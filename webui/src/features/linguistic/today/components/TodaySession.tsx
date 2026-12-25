/** Today's Session: review, learn, use, wrap up. Progress is kept in this browser. */
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { recordPracticeAction } from "../../memory/actions";
import { findPlace, type Place } from "../../shared/places";
import { ReviewRound } from "../../words/components/ReviewRound";
import type { SavedWord } from "../../words/types";
import { currentSession, newSession, nextStep, practised, type Session, type Step } from "../lib/session";
import { LearnStep } from "./LearnStep";
import { SceneStep } from "./SceneStep";
import { WrapUp } from "./WrapUp";

const TITLES: Record<Step, string> = {
  review: "Review your words",
  learn: "Learn one new thing",
  scene: "Use it",
  done: "Session done",
};

interface TodaySessionProps {
  storageKey: string;
  language: string;
  nextPlace: Place;
  dueCards: SavedWord[];
  /** Server time of this page load. */
  asOf: string;
}

export function TodaySession({ storageKey, language, nextPlace, dueCards, asOf }: TodaySessionProps) {
  const { value, setValue, hydrated } = usePersistedState<Session | null>({
    key: storageKey,
    initialValue: null,
    debounceMs: 0,
  });
  // Frozen, so the round does not shift while the learner answers.
  const [cards, setCards] = useState(dueCards);
  const [answered, setAnswered] = useState(0);
  const [recordFailed, setRecordFailed] = useState(false);
  const [, startTransition] = useTransition();
  const router = useRouter();
  const session = currentSession(value, asOf);
  const place = session && findPlace(session.placeId);

  if (!hydrated) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Loading your session…
      </p>
    );
  }

  function patch(change: (current: Session) => Partial<Session>) {
    setValue((current) => current && { ...current, ...change(current) });
  }

  function record(current: Session) {
    setRecordFailed(false);
    startTransition(async () => {
      try {
        const result = await recordPracticeAction({ activity: "trainer", topic: current.placeId });
        if (!result.ok) return setRecordFailed(true);
        patch(() => ({ recorded: true }));
        router.refresh();
      } catch {
        setRecordFailed(true);
      }
    });
  }

  function advance() {
    if (!session) return;
    const step = nextStep(session.step);
    patch(() => ({ step }));
    if (step === "done" && !session.recorded && practised(session)) record(session);
  }

  function begin() {
    setCards(dueCards);
    setAnswered(0);
    setValue(newSession(nextPlace.id, asOf, dueCards.length));
  }

  if (!session || !place) {
    return (
      <Card>
        <CardContent className="space-y-3 p-5">
          <ol className="list-decimal space-y-1 pl-5">
            <li>
              {dueCards.length > 0
                ? `Review ${dueCards.length} saved ${dueCards.length === 1 ? "word" : "words"}`
                : "Review: nothing is due today"}
            </li>
            <li>
              Learn: {nextPlace.title}, to {nextPlace.canDo}
            </li>
            <li>Use it in a short scene</li>
          </ol>
          <p className="text-sm text-muted-foreground">About ten minutes. You can skip any step.</p>
          <Button type="button" className="h-11 w-full sm:w-auto" onClick={begin}>
            Start today&apos;s session
          </Button>
        </CardContent>
      </Card>
    );
  }

  const number = ["review", "learn", "scene"].indexOf(session.step) + 1;

  return (
    <section aria-labelledby="step-heading" className="space-y-4">
      <div className="space-y-1">
        <p role="status" className="text-sm text-muted-foreground">
          {session.step === "done" ? place.title : `Step ${number} of 3 · ${place.title}`}
        </p>
        <h2 id="step-heading" className="text-lg font-semibold">
          {TITLES[session.step]}
        </h2>
      </div>

      {session.step === "review" &&
        (cards.length > 0 ? (
          <ReviewRound
            cards={cards}
            onSaved={() => {
              patch((current) => ({ reviewed: current.reviewed + 1 }));
              setAnswered(answered + 1);
              // Move on after the last card, without the round's own summary.
              if (answered + 1 >= cards.length) advance();
            }}
            onDone={advance}
          />
        ) : (
          <Button type="button" className="h-11 md:h-9" onClick={advance}>
            Nothing left to review. Continue
          </Button>
        ))}
      {session.step === "learn" && (
        <LearnStep
          placeId={place.id}
          language={language}
          lesson={session.lesson}
          onLesson={(lesson) => patch(() => ({ lesson }))}
          onNext={advance}
        />
      )}
      {session.step === "scene" && (
        <SceneStep
          session={session}
          language={language}
          onOpening={(opening) => patch(() => ({ opening }))}
          onTurn={(turn) => patch((current) => ({ turns: [...current.turns, turn] }))}
          onNext={advance}
        />
      )}
      {session.step === "done" && (
        <>
          <WrapUp session={session} place={place} />
          {recordFailed && (
            <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
              Could not save today&apos;s progress.
              <Button type="button" variant="outline" className="h-11 md:h-9" onClick={() => record(session)}>
                Try again
              </Button>
            </div>
          )}
          <Button type="button" variant="ghost" className="h-11 md:h-9" onClick={() => setValue(null)}>
            Start another session
          </Button>
        </>
      )}

      {session.step !== "done" && session.step !== "review" && (
        <Button type="button" variant="ghost" className="h-11 md:h-9" onClick={advance}>
          Skip this step
        </Button>
      )}
    </section>
  );
}
