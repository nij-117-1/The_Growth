"use client";
// src/features/gym/components/ExerciseRunner.tsx
/** The one exercise screen: task, your attempt, AI feedback, retry, and past attempts beside it. */
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { Loader2, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { checkImageMeta } from "@/features/practice/visual-feedback/lib/image-check";
import { FoodSafetyRules } from "@/features/tools/recipe-finder/components/cooking/FoodSafetyRules";
import { SafetyNote } from "../feel/components/SafetyNote";
import { suggestsDanger } from "../feel/lib/safety";
import { coachAction, deleteAttemptAction, listAttemptsAction, newChallengeAction, saveAttemptAction } from "../actions";
import { APP_INFO } from "../catalog";
import { LIMITS, type Attempt, type Exercise } from "../types";
import { useStoredText } from "./useStoredText";

const COOKING = "studio-making-cooking";
const localDay = (iso: string) => new Date(iso).toLocaleDateString();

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
  const [pending, startTransition] = useTransition();

  const task = prompt || exercise.starters[0];
  const app = APP_INFO[exercise.app];
  const back = exercise.back ?? { href: app.href, label: app.title };
  // The remembered field belongs only to exercises that ask for one.
  const sentField = exercise.usesField ? field : "";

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

  const startNew = (next: string) => {
    setPrompt(next);
    setResponse("");
    setPhoto(null);
    setCurrent(null);
  };

  const shuffle = () => {
    const index = exercise.starters.indexOf(task);
    startNew(exercise.starters[(index + 1) % exercise.starters.length]);
  };

  const aiTask = () =>
    run("Writing a new task…", async () => {
      const result = await newChallengeAction(exercise.id, sentField, task, exercise.askStuck ? stuck : "");
      if (result.ok) startNew(result.data);
      else setError(result.error);
    });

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
                <Button asChild variant="outline" className="h-11"><Link href="/wellbeing/recipe-finder">Find a recipe</Link></Button>
              </div>
            </div>
          )}

          {exercise.input !== "photo" && (
            <label className="block space-y-1 text-sm font-medium">
              Your attempt
              <Textarea value={response} maxLength={LIMITS.response} onChange={(e) => setResponse(e.target.value)} placeholder={exercise.placeholder} className="min-h-40 text-base" />
            </label>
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
            <Button className="h-11" onClick={() => submit(!exercise.private)} disabled={!canSubmit}>
              {exercise.private ? "Save only" : "Get AI feedback"}
            </Button>
            <Button variant="outline" className="h-11" onClick={() => submit(!!exercise.private)} disabled={!canSubmit}>
              {exercise.private ? "Get AI feedback" : "Save only"}
            </Button>
          </div>

          <p role="status" className={pending ? "flex items-center gap-2 text-sm text-muted-foreground" : "sr-only"}>
            {pending ? (<><Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />{busy}</>) : current ? "Saved." : ""}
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
              <p className="text-sm">Edit your attempt above and send it again to retry.</p>
            </section>
          )}
        </div>

        <aside aria-label="Past attempts" className="min-w-0 space-y-2">
          <h2 className="font-semibold">Past attempts</h2>
          {history.length === 0 && <p className="text-sm text-muted-foreground">Nothing saved yet. Your first attempt will appear here.</p>}
          {history.map((attempt) => (
            <details key={attempt.id} className="rounded-lg border bg-card p-3">
              <summary className="cursor-pointer text-sm font-medium">
                {localDay(attempt.createdAt)} · {attempt.response.slice(0, 40)}
              </summary>
              <div className="mt-2 space-y-2 text-sm">
                <p className="text-muted-foreground">{attempt.prompt}</p>
                <p className="whitespace-pre-wrap break-words">{attempt.response}</p>
                {attempt.feedback && <p className="text-muted-foreground">Improve: {attempt.feedback.improve}</p>}
                <Button
                  variant={confirmId === attempt.id ? "destructive" : "ghost"}
                  className="h-11 sm:h-9"
                  disabled={pending}
                  onClick={() => (confirmId === attempt.id ? remove(attempt.id) : setConfirmId(attempt.id))}
                >
                  <Trash2 aria-hidden="true" />
                  {confirmId === attempt.id ? `Tap again to delete ${localDay(attempt.createdAt)}` : "Delete"}
                </Button>
              </div>
            </details>
          ))}
        </aside>
      </div>
    </div>
  );
}
