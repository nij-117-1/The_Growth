"use client";
// src/features/gym/components/ExerciseRunner.tsx
// Adopted design (design-lab, 2026-12-30). Differs on purpose: the two actions keep their places (only the emphasis moves with privacy); "Saved." is visible; the last "try next" line is carried into the next attempt on the same task; typed text is kept when the task changes, with a note; an empty history shows an example of feedback.
/** The one exercise screen: task, your attempt, AI feedback, retry, and past attempts beside it. */
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { Check, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { checkImageMeta } from "@/features/practice/visual-feedback/lib/image-check";
import { FoodSafetyRules } from "@/features/tools/recipe-finder/components/cooking/FoodSafetyRules";
import { SafetyNote } from "../feel/components/SafetyNote";
import { suggestsDanger } from "../feel/lib/safety";
import { coachAction, deleteAttemptAction, listAttemptsAction, newChallengeAction, saveAttemptAction } from "../actions";
import { APP_INFO } from "../catalog";
import { focusForTask, isUnchangedSince, progressSummary } from "../lib/progress";
import { LIMITS, type Attempt, type Exercise } from "../types";
import { AttemptHistory } from "./AttemptHistory";
import { useStoredText } from "./useStoredText";

const COOKING = "studio-making-cooking";

export function ExerciseRunner({ exercise }: { exercise: Exercise }) {
  const [field, setField] = useStoredText("gym.field");
  const [prompt, setPrompt] = useStoredText(`gym.prompt.${exercise.id}`);
  const [response, setResponse] = useStoredText(`gym.draft.${exercise.id}`);
  const [stuck, setStuck] = useStoredText(`gym.stuck.${exercise.id}`);
  const [photo, setPhoto] = useState<File | null>(null);
  const [current, setCurrent] = useState<Attempt | null>(null);
  const [history, setHistory] = useState<Attempt[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [confirmId, setConfirmId] = useState("");
  // The task the typed attempt was written for, when the task has since changed. Empty when there is none.
  const [leftover, setLeftover] = useState("");
  const [clearArmed, setClearArmed] = useState(false);
  const [pending, startTransition] = useTransition();
  const attemptRef = useRef<HTMLTextAreaElement>(null);

  const task = prompt || exercise.starters[0];
  const app = APP_INFO[exercise.app];
  const back = exercise.back ?? { href: app.href, label: app.title };
  // The remembered field belongs only to exercises that ask for one.
  const sentField = exercise.usesField ? field : "";
  const focus = focusForTask(history, task);
  const summary = progressSummary(history);
  const saved = current !== null && isUnchangedSince(current, response);

  useEffect(() => {
    let live = true;
    void listAttemptsAction(exercise.id).then((result) => {
      if (live && result.ok) setHistory(result.data);
    });
    return () => {
      live = false;
    };
  }, [exercise.id]);

  const run = (label: string, work: () => Promise<void>) => {
    setError("");
    setBusy(label);
    startTransition(async () => {
      try {
        await work();
      } catch {
        setError("Something went wrong. Your text is kept. Try again.");
      }
    });
  };

  const input = () => ({ id: current?.id, exerciseId: exercise.id, field: sentField, prompt: task, response });

  const remember = (attempt: Attempt) => {
    setCurrent(attempt);
    setHistory((list) => [attempt, ...list.filter((item) => item.id !== attempt.id)]);
  };

  const submit = (useAi: boolean) =>
    run(useAi ? "Reading your attempt…" : "Saving…", async () => {
      const result = useAi ? await coachAction(input(), photo) : await saveAttemptAction(input());
      if (result.ok) remember(result.data);
      else setError(result.error);
    });

  // Typed text is kept. It was written for the task being left, so the page says so until the person decides.
  const switchTask = (next: string) => {
    if (response.trim()) setLeftover(task);
    setClearArmed(false);
    setPrompt(next);
    setPhoto(null);
    setCurrent(null);
  };

  const shuffle = () => {
    const index = exercise.starters.indexOf(task);
    switchTask(exercise.starters[(index + 1) % exercise.starters.length]);
  };

  const aiTask = () =>
    run("Writing a new task…", async () => {
      const result = await newChallengeAction(exercise.id, sentField, task, exercise.askStuck ? stuck : "");
      if (result.ok) switchTask(result.data);
      else setError(result.error);
    });

  const clearAttempt = () => {
    if (!clearArmed) return setClearArmed(true);
    setResponse("");
    setLeftover("");
    setClearArmed(false);
  };

  const remove = (id: string) =>
    run("Deleting…", async () => {
      const result = await deleteAttemptAction(id);
      if (!result.ok) return setError(result.error);
      setHistory((list) => list.filter((item) => item.id !== id));
      if (current?.id === id) setCurrent(null);
    });

  const canSubmit = !pending && (response.trim().length > 0 || photo !== null);
  const feedback = current?.feedback;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <nav aria-label="Back" className="text-sm">
        <Link href={back.href} className="inline-flex min-h-11 items-center rounded text-muted-foreground underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring sm:min-h-6">
          ← {back.label}
        </Link>
      </nav>
      <header>
        <h1 className="text-2xl font-bold tracking-tight">{exercise.title}</h1>
        <p className="text-sm text-muted-foreground">{exercise.blurb} About {exercise.minutes} minutes.</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          {exercise.usesField && (
            <label className="block space-y-1 text-sm font-medium">
              Your field
              <Input value={field} maxLength={LIMITS.field} onChange={(e) => setField(e.target.value)} placeholder="e.g. guitar, pottery, teaching" />
            </label>
          )}
          {exercise.askStuck && (
            <label className="block space-y-1 text-sm font-medium">
              What feels stuck? (optional)
              <Textarea
                value={stuck}
                maxLength={LIMITS.prompt}
                onChange={(e) => setStuck(e.target.value)}
                placeholder="For example: I know the story but not the ending."
                className="min-h-20 text-base"
              />
              <span className="block text-xs font-normal text-muted-foreground">
                “New AI task” reads this to pick a task that fits. It is not sent until you tap that button.
              </span>
            </label>
          )}
          <section aria-label="Your task" className="space-y-3 rounded-xl border bg-card p-4">
            <p className="whitespace-pre-wrap">{task}</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="h-11 sm:h-9" onClick={shuffle} disabled={pending}>
                <RefreshCw aria-hidden="true" /> Another task
              </Button>
              <Button variant="ghost" className="h-11 sm:h-9" onClick={aiTask} disabled={pending}>
                <Sparkles aria-hidden="true" /> New AI task
              </Button>
            </div>
          </section>

          {exercise.id === COOKING && (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">The AI cannot taste your food, and cannot tell from words or a photo whether it is cooked through or safe to eat.</p>
              <FoodSafetyRules />
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline" className="h-11"><Link href="/personal/recipe-finder">Find a recipe</Link></Button>
              </div>
            </div>
          )}

          {focus && !feedback && (
            <section aria-label="Focus from your last feedback" className="space-y-1 rounded-xl border border-primary/40 bg-primary/5 p-4 text-sm">
              <p className="font-medium">Last time on this task, try:</p>
              <p className="whitespace-pre-wrap">{focus.text}</p>
            </section>
          )}

          {exercise.input !== "photo" && (
            <label className="block space-y-1 text-sm font-medium">
              Your attempt
              <Textarea
                ref={attemptRef}
                value={response}
                maxLength={LIMITS.response}
                onChange={(e) => setResponse(e.target.value)}
                placeholder={exercise.placeholder}
                className="min-h-40 text-base"
              />
            </label>
          )}
          {leftover && response.trim() && (
            <section aria-label="Attempt from an earlier task" className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted p-3 text-sm">
              <p className="min-w-0 flex-1 basis-56">This attempt was written for the previous task. Send it only if it fits this one.</p>
              <Button variant="ghost" className="h-11 sm:h-9" onClick={() => setLeftover("")}>Keep it</Button>
              <Button variant={clearArmed ? "destructive" : "outline"} className="h-11 sm:h-9" onClick={clearAttempt}>
                {clearArmed ? "Tap again to clear" : "Clear attempt"}
              </Button>
            </section>
          )}
          {exercise.input !== "text" && (
            <label className="block space-y-1 text-sm font-medium">
              Photo of your work {exercise.input === "either" && "(optional)"}
              <Input
                key={current ? "saved" : task}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="h-11"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  const problem = file ? checkImageMeta(file.type, file.size) : null;
                  setError(problem ?? "");
                  setPhoto(problem ? null : file);
                }}
              />
              <span className="block text-xs font-normal text-muted-foreground">The photo is sent to the AI for feedback and is not saved.</span>
            </label>
          )}

          <p className="text-xs text-muted-foreground">
            {exercise.private
              ? "This can be personal. “Save only” keeps it in your account. “Get AI feedback” also sends it to your AI model."
              : "“Get AI feedback” sends your task, field and attempt to your AI model."}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button className="h-11" variant={exercise.private ? "default" : "outline"} onClick={() => submit(false)} disabled={!canSubmit}>
              Save only
            </Button>
            <Button className="h-11" variant={exercise.private ? "outline" : "default"} onClick={() => submit(true)} disabled={!canSubmit}>
              Get AI feedback
            </Button>
          </div>

          <p role="status" className="flex min-h-6 items-center gap-2 text-sm font-medium text-muted-foreground">
            {pending ? (
              <><Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />{busy}</>
            ) : saved ? (
              <><Check className="size-4 text-primary" aria-hidden="true" />Saved.</>
            ) : null}
          </p>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

          {suggestsDanger(response) && <SafetyNote />}

          {feedback && (
            <section aria-label="Feedback" className="space-y-3 rounded-xl border bg-card p-4">
              <h2 className="font-semibold">AI feedback <span className="text-xs font-normal text-muted-foreground">can be wrong</span></h2>
              {([["What worked", feedback.strength], ["Improve", feedback.improve], ["Try next", feedback.nextStep], ["Example", feedback.example]] as const).map(
                ([label, value]) => value && (
                  <div key={label}>
                    <h3 className="text-sm font-medium">{label}</h3>
                    <p className="whitespace-pre-wrap text-sm text-muted-foreground">{value}</p>
                  </div>
                ),
              )}
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" className="h-11 sm:h-9" onClick={() => attemptRef.current?.focus()}>Try again</Button>
                <p className="text-sm">Edit your attempt above and send it again to retry.</p>
              </div>
            </section>
          )}
        </div>

        <AttemptHistory
          attempts={history}
          summary={summary}
          pending={pending}
          confirmId={confirmId}
          onStartDelete={setConfirmId}
          onDelete={remove}
        />
      </div>
    </div>
  );
}
