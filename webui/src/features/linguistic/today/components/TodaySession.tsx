// Adopted design (design-lab, 2026-12-30). Differs on purpose: the three steps are one track of stations (Review, Learn, Use) that shows what each holds and where the learner is, in place of a numbered text list; the start screen shows places covered from saved practice; loading and errors use the shared states and keep the learner's typed answer; the AI use is stated before the button.
/** Today's Session: review, learn, use, wrap up. Progress is kept in this browser. */
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ErrorState, LoadingState } from "@/features/common/components/states";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { recordPracticeAction } from "../../memory/actions";
import { findPlace, type Place } from "../../shared/places";
import { ReviewRound } from "../../words/components/ReviewRound";
import type { SavedWord } from "../../words/types";
import {
  currentSession,
  newSession,
  nextStep,
  practised,
  stepOutcomes,
  type Session,
  type Step,
  type StepOutcome,
  type WorkingStep,
} from "../lib/session";
import { LearnStep } from "./LearnStep";
import { SceneStep } from "./SceneStep";
import { SessionTrack, type TrackStation } from "./SessionTrack";
import { WrapUp } from "./WrapUp";

const TITLES: Record<Step, string> = {
  review: "Review your words",
  learn: "Learn one new thing",
  scene: "Use it",
  done: "Session done",
};

const WORKING: { id: WorkingStep; label: string }[] = [
  { id: "review", label: "Review" },
  { id: "learn", label: "Learn" },
  { id: "scene", label: "Use" },
];

const OUTCOME_TEXT: Record<StepOutcome, string> = {
  current: "Now",
  done: "Done",
  skipped: "Skipped",
  upcoming: "Next",
};

interface TodaySessionProps {
  storageKey: string;
  language: string;
  nextPlace: Place;
  dueCards: SavedWord[];
  /** How many saved words are due, not only the ones shown in this round. */
  dueTotal: number;
  /** Places practised so far, and how many there are. */
  covered: number;
  placeCount: number;
  /** Server time of this page load. */
  asOf: string;
}

export function TodaySession({ storageKey, language, nextPlace, dueCards, dueTotal, covered, placeCount, asOf }: TodaySessionProps) {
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
    return <LoadingState label="Loading your session…" />;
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
    const idle: TrackStation[] = [
      {
        id: "review",
        label: "Review",
        status: "First",
        outcome: "upcoming",
        detail:
          dueTotal > 0
            ? `${dueTotal} saved ${dueTotal === 1 ? "word is" : "words are"} due. Check ${dueCards.length === 1 ? "it" : "them"} in a quick round.`
            : "Nothing is due today, so this step is skipped.",
      },
      { id: "learn", label: "Learn", status: "Then", outcome: "upcoming", detail: `${nextPlace.title}: ${nextPlace.canDo}.` },
      {
        id: "scene",
        label: "Use",
        status: "Last",
        outcome: "upcoming",
        detail: "A short scene: answer three times and see a correction each time.",
      },
    ];
    const percent = placeCount > 0 ? Math.round((covered / placeCount) * 100) : 0;
    return (
      <Card className="py-0">
        <CardContent className="space-y-5 p-5">
          <SessionTrack stations={idle} label="Today's three steps" />
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">About ten minutes. You can skip any step.</p>
            <Button type="button" className="h-11 w-full sm:w-auto" onClick={begin}>
              Start today&apos;s session
            </Button>
          </div>
          <div className="space-y-1.5 border-t border-border pt-4">
            <p className="text-sm">
              Places covered: {covered} of {placeCount}
            </p>
            <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Your language pair, level, goal and recent mistakes are sent to the AI model, and so are your scene answers. Its
            lines are labelled as AI-generated. Session progress stays in this browser; finished practice is saved to your
            account.
          </p>
        </CardContent>
      </Card>
    );
  }

  const number = WORKING.findIndex((item) => item.id === session.step) + 1;
  const outcomes = stepOutcomes(session);
  const stations: TrackStation[] = WORKING.map((item) => ({
    id: item.id,
    label: item.label,
    status: OUTCOME_TEXT[outcomes[item.id]],
    outcome: outcomes[item.id],
  }));

  return (
    <section aria-labelledby="step-heading" className="space-y-4">
      <SessionTrack stations={stations} label="Session steps" compact />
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
          placeTitle={place.title}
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
            <ErrorState message="Could not save today's progress." onRetry={() => record(session)} />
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
