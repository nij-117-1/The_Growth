// src/features/practice/bias-inoculator/components/pages/BiasInoculatorPage.tsx
// Adopted design (design-lab, 2026-12-30). Differs on purpose: not the shared form-beside-result shell.
// One stage that moves through set up, answer, reveal, so the explanation cannot be read before the
// person commits to a gut answer. Bias chips replace the dropdown, and a record rail shows progress.
/**
 * Bias Trainer: read a scenario, lock in a gut answer, then see the trap and record whether it got you.
 */
"use client";

import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { AlertTriangle, BookOpen, Loader2, Lock, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { InputField } from "@/features/learning/explainer/components/fields";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { VoiceTextarea } from "@/features/voice";
import { unwrapAction } from "@/lib/action-result";
import { generateBiasScenarioAction } from "../../actions/generate";
import { deleteBiasRoundAction, saveBiasRoundAction } from "../../actions/record";
import { EXAMPLES } from "../../lib/examples";
import { MAX_ANSWER, biasLabel, sureness, surenessLabel, suggestNext, type BiasRound } from "../../lib/record";
import { BiasDraftSchema, targetBiases, type BiasDraftValues, type BiasResponse, type TargetBias } from "../../types";
import { BiasRecord } from "../results/BiasRecord";
import { Chip, RevealedRound } from "../results/BiasInoculatorResult";

const STORAGE_KEY = "practice.bias-inoculator.v1";

const DEFAULTS: BiasDraftValues = {
  user_interest: "Trading",
  target_bias: "random",
  gut_answer: "",
  sure: "",
  guess: "",
};

/** The open scenario. A result saved by an earlier version has only the scenario fields. */
type OpenRound = BiasResponse &
  Partial<Pick<BiasRound, "id" | "interest" | "source" | "answer" | "sure" | "guess" | "caught">> & {
    /** The bias was not chosen by the person, so they can try to name it. */
    hidden?: boolean;
    revealed?: boolean;
  };

/** The round as it goes into the record, once it has an answer. */
function toRecord(open: OpenRound, at: string): BiasRound | null {
  if (!open.id || !open.answer) return null;
  return {
    id: open.id,
    at,
    interest: open.interest ?? "",
    source: open.source ?? "ai",
    target_bias: open.target_bias,
    scenario_setup: open.scenario_setup,
    intuitive_trap: open.intuitive_trap,
    rational_analysis: open.rational_analysis,
    real_world_application: open.real_world_application,
    answer: open.answer,
    sure: open.sure ?? null,
    guess: open.guess ?? null,
    caught: open.caught ?? null,
  };
}

const noSubscription = () => () => {};

export function BiasInoculatorPage({ initialRounds }: { initialRounds: BiasRound[] | null }) {
  const persisted = usePersistedForm<BiasDraftValues, OpenRound>({
    schema: BiasDraftSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const { form } = persisted;
  const [rounds, setRounds] = useState<BiasRound[]>(initialRounds ?? []);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [answerError, setAnswerError] = useState(false);
  const [reviewId, setReviewId] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  // False in the server HTML. Text typed before the form is wired up would be mixed with the default.
  const ready = useSyncExternalStore(noSubscription, () => true, () => false);
  const stageRef = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);

  /** A new scenario starts with a blank answer. */
  function openScenario(next: OpenRound) {
    moveFocus.current = true;
    setSaveError(null);
    setAnswerError(false);
    setReviewId(null);
    form.setValue("gut_answer", "");
    form.setValue("sure", "");
    form.setValue("guess", "");
    persisted.setResult(next);
  }

  const tool = useToolRequest<BiasDraftValues, OpenRound>({
    run: async (values) => {
      const data = unwrapAction(
        await generateBiasScenarioAction({ user_interest: values.user_interest, target_bias: values.target_bias }),
      );
      return {
        ...data,
        id: crypto.randomUUID(),
        interest: values.user_interest,
        source: "ai",
        hidden: values.target_bias === "random",
      };
    },
    onSuccess: openScenario,
  });

  const open = persisted.result;
  const errors = form.formState.errors;
  const review = rounds.find((round) => round.id === reviewId) ?? null;
  const suggested = suggestNext(rounds);
  const stage = review ? `review-${review.id}` : open ? `${open.id}-${Boolean(open.revealed)}` : "setup";

  // Focus follows the person through the stages, but not on first load.
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    stageRef.current?.focus({ preventScroll: true });
    stageRef.current?.scrollIntoView({ block: "start" });
  }, [stage]);

  const generate = () => void form.handleSubmit(tool.execute)();

  function playExample() {
    const chosen = form.getValues("target_bias");
    const pick: TargetBias =
      targetBiases.find((bias) => bias === chosen) ??
      suggestNext(rounds) ??
      targetBiases[Math.floor(Math.random() * targetBiases.length)];
    openExample(pick, chosen === "random");
  }

  function openExample(pick: TargetBias, hidden: boolean) {
    tool.reset();
    openScenario({
      ...EXAMPLES[pick],
      status: "success",
      id: crypto.randomUUID(),
      interest: "Written example",
      source: "example",
      hidden,
    });
  }

  function save(next: OpenRound) {
    const record = toRecord(next, new Date().toISOString());
    if (!record) return;
    setSaveError(null);
    startSaving(async () => {
      try {
        setRounds(unwrapAction(await saveBiasRoundAction(record)));
      } catch (error) {
        setSaveError(error instanceof Error ? error.message : "Your round was not saved. Try again.");
      }
    });
  }

  function lockIn() {
    if (!open) return;
    const current = form.getValues();
    const answer = current.gut_answer.trim();
    if (!answer) {
      setAnswerError(true);
      form.setFocus("gut_answer");
      return;
    }
    moveFocus.current = true;
    const next: OpenRound = {
      ...open,
      id: open.id ?? crypto.randomUUID(),
      interest: open.interest ?? current.user_interest,
      answer: answer.slice(0, MAX_ANSWER),
      sure: sureness.find((item) => item === current.sure) ?? null,
      guess: open.hidden === false ? null : (targetBiases.find((bias) => bias === current.guess) ?? null),
      caught: null,
      revealed: true,
    };
    persisted.setResult(next);
    save(next);
  }

  function revealWithoutAnswer() {
    if (!open) return;
    moveFocus.current = true;
    persisted.setResult({ ...open, answer: "", revealed: true });
  }

  function judge(caught: boolean) {
    if (review) {
      save({ ...review, status: "success", caught });
    } else if (open) {
      const next = { ...open, caught };
      persisted.setResult(next);
      save(next);
    }
  }

  function changeSetup() {
    moveFocus.current = true;
    tool.reset();
    setReviewId(null);
    persisted.setResult(null);
  }

  function remove(id: string) {
    setSaveError(null);
    if (id === reviewId) setReviewId(null);
    startSaving(async () => {
      try {
        setRounds(unwrapAction(await deleteBiasRoundAction(id)));
      } catch (error) {
        setSaveError(error instanceof Error ? error.message : "The round was not deleted. Try again.");
      }
    });
  }

  /** Draws the next scenario the same way this one was made. A new example is always a different one. */
  function another() {
    if (open?.source !== "example") return generate();
    const others = targetBiases.filter((bias) => bias !== open.target_bias);
    const untried = others.filter((bias) => !rounds.some((round) => round.target_bias === bias));
    const pool = untried.length ? untried : others;
    openExample(pool[Math.floor(Math.random() * pool.length)], true);
  }

  const busy = tool.isPending && (
    <div role="status" className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm font-medium">
      <Loader2 className="size-4 shrink-0 text-primary motion-safe:animate-spin" aria-hidden />
      <span className="min-w-0 flex-1">Setting the trap: the AI is writing a scenario for your field…</span>
      <Button type="button" variant="outline" className="h-11 lg:h-8" onClick={tool.cancel}>
        Stop waiting
      </Button>
    </div>
  );

  const failure = tool.error && !tool.isPending && (
    <div role="alert" className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
      <p className="flex items-start gap-2 text-destructive">
        <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>{tool.error}</span>
      </p>
      {open && (
        <Button type="button" variant="outline" className="h-11 lg:h-8" onClick={playExample}>
          Play a written example instead
        </Button>
      )}
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Bias Trainer</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Read a situation, commit to your gut answer, then see the trap. You judge whether it got you.
        </p>
      </header>
      <DraftStatus status={persisted.status} onReset={persisted.resetDraft} onClear={persisted.clearDraft} disabled={tool.isPending} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div
          ref={stageRef}
          tabIndex={-1}
          className="min-w-0 scroll-mt-(--navbar-height,4rem) space-y-4 outline-none"
        >
          {saveError && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              {saveError}
            </p>
          )}

          {review ? (
            <RevealedRound
              round={review}
              saving={saving}
              onJudge={judge}
              onNext={() => {
                moveFocus.current = true;
                setReviewId(null);
              }}
              nextLabel="Back to training"
            />
          ) : !open ? (
            <form
              onSubmit={form.handleSubmit(tool.execute)}
              className="space-y-5 rounded-2xl border border-border bg-card p-4 sm:p-6"
            >
              <InputField
                label="Your field of interest"
                htmlFor="bias_interest"
                placeholder="e.g. Trading, Dating, Engineering"
                disabled={tool.isPending}
                readOnly={!ready}
                {...form.register("user_interest")}
                error={errors.user_interest?.message}
              />
              <fieldset className="space-y-2" disabled={tool.isPending}>
                <legend className="mb-2 text-sm font-medium">Which bias?</legend>
                <div className="flex flex-wrap gap-2">
                  <Chip label="Surprise me" value="random" {...form.register("target_bias")} />
                  {targetBiases.map((bias) => (
                    <Chip key={bias} label={biasLabel[bias]} value={bias} {...form.register("target_bias")} />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  With Surprise me the bias stays hidden, and you can try to name it.
                  {suggested && ` Worth practising next: ${biasLabel[suggested]}.`}
                </p>
              </fieldset>
              {busy}
              {failure}
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <Button type="submit" size="lg" disabled={tool.isPending} className="h-12 gap-2 text-base lg:h-10 lg:text-sm">
                  <Wand2 className="size-4" aria-hidden />
                  Give me a scenario
                </Button>
                <Button type="button" variant="outline" size="lg" disabled={tool.isPending} className="h-12 gap-2 lg:h-10" onClick={playExample}>
                  <BookOpen className="size-4" aria-hidden />
                  Play a written example
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                AI scenarios send your field of interest and the chosen bias to the AI model, and can be wrong. Written
                examples send nothing. Your answers are saved to your account and are not sent to the model.
              </p>
            </form>
          ) : !open.revealed ? (
            <>
              {busy}
              {failure}
              <article aria-labelledby="bias-scenario" className="rounded-2xl border border-border bg-card p-4 sm:p-6">
                <h2 id="bias-scenario" className="text-base font-semibold">The situation</h2>
                <p className="mb-3 text-xs text-muted-foreground">
                  {open.source === "example" ? "Written example" : "AI-generated"}
                  {open.hidden === false && ` · Training: ${biasLabel[open.target_bias]}`}
                </p>
                <MarkdownContent content={open.scenario_setup} className="max-w-[70ch] text-base" />
              </article>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  lockIn();
                }}
                className="space-y-4 rounded-2xl border border-primary/40 bg-card p-4 sm:p-6"
              >
                <div className="space-y-1.5">
                  <label htmlFor="bias_answer" className="text-sm font-semibold">Your gut answer</label>
                  <VoiceTextarea
                    id="bias_answer"
                    rows={3}
                    maxLength={MAX_ANSWER}
                    placeholder="The first thing you would do or say, and why"
                    aria-invalid={answerError}
                    aria-describedby={answerError ? "bias_answer_error" : undefined}
                    {...form.register("gut_answer", { onChange: () => setAnswerError(false) })}
                  />
                  {answerError && (
                    <p id="bias_answer_error" role="alert" className="text-sm text-destructive">
                      Write your answer first, even a few words.
                    </p>
                  )}
                </div>
                <fieldset>
                  <legend className="mb-2 text-sm font-medium">How sure are you? (optional)</legend>
                  <div className="flex flex-wrap gap-2">
                    {sureness.map((item) => (
                      <Chip key={item} label={surenessLabel[item]} value={item} {...form.register("sure")} />
                    ))}
                  </div>
                </fieldset>
                {open.hidden !== false && (
                  <fieldset>
                    <legend className="mb-2 text-sm font-medium">Which bias is at play? (optional)</legend>
                    <div className="flex flex-wrap gap-2">
                      {targetBiases.map((bias) => (
                        <Chip key={bias} label={biasLabel[bias]} value={bias} {...form.register("guess")} />
                      ))}
                    </div>
                  </fieldset>
                )}
                <Button type="submit" size="lg" disabled={tool.isPending} className="h-12 w-full gap-2 text-base sm:w-auto lg:h-10 lg:text-sm">
                  <Lock className="size-4" aria-hidden />
                  Lock in and reveal
                </Button>
              </form>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="ghost" className="h-11 lg:h-9" onClick={revealWithoutAnswer}>
                  Reveal without answering
                </Button>
                <Button type="button" variant="ghost" className="h-11 lg:h-9" onClick={changeSetup}>
                  Change field or bias
                </Button>
              </div>
            </>
          ) : (
              <RevealedRound
                status={
                  <>
                    {busy}
                    {failure}
                  </>
                }
                round={open}
                saving={saving}
                onJudge={judge}
                onRetrySave={saveError ? () => save(open) : undefined}
                onNext={another}
                nextLabel={open.source === "example" ? "Another example" : "Next scenario"}
                onChange={changeSetup}
                disabled={tool.isPending}
              />
          )}
        </div>

        <BiasRecord
          rounds={rounds}
          unavailable={initialRounds === null}
          reviewId={reviewId}
          busy={saving}
          onReview={(id) => {
            moveFocus.current = true;
            setReviewId(id);
          }}
          onDelete={remove}
        />
      </div>
    </div>
  );
}
