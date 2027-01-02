"use client";

/** The goal for one skill, and the person's own estimate of how far they are. */
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Target } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { saveSkillGoal, saveSkillProgress } from "../lib/skill-page-actions";
import { GOAL_MAX, NOTE_MAX, type GoalProgress } from "../lib/skill-board-rules";
import { CARD } from "./skill-ui";

export function SkillGoal({ skillId, goal, progress }: { skillId: string; goal: string; progress: GoalProgress | null }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState<"goal" | "progress" | null>(null);
  const [draft, setDraft] = useState("");
  const [percent, setPercent] = useState("0");
  const [note, setNote] = useState("");

  function save(action: () => Promise<{ ok: boolean; error?: string }>) {
    startTransition(async () => {
      const result = await action().catch(() => ({ ok: false, error: "Could not save. Please try again." }));
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setForm(null);
      router.refresh();
    });
  }

  return (
    <section aria-labelledby="skill-goal" className={`${CARD} space-y-3`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="skill-goal" className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Target className="size-4" aria-hidden="true" /> Goal
          </h2>
          <p className="break-words font-medium">{goal || "No goal set yet"}</p>
        </div>
        <div className="flex gap-2">
          {goal && (
            <Button variant="outline" className="h-11 lg:h-9" onClick={() => { setPercent(String(progress?.percent ?? 0)); setNote(progress?.note ?? ""); setForm("progress"); }}>
              Update progress
            </Button>
          )}
          <Button variant={goal ? "ghost" : "default"} className="h-11 lg:h-9" onClick={() => { setDraft(goal); setForm("goal"); }}>
            {goal ? "Edit goal" : "Set goal"}
          </Button>
        </div>
      </div>

      {goal && progress && (
        <div className="space-y-1">
          <Progress value={progress.percent} aria-label="Progress to goal" />
          <p className="text-sm">
            <span className="font-medium">{progress.percent}% there</span>
            <span className="text-muted-foreground"> · your estimate, {progress.on}</span>
          </p>
          {progress.note && <p className="break-words text-sm text-muted-foreground">Still to do: {progress.note}</p>}
        </div>
      )}

      {form === "goal" && (
        <form onSubmit={(event) => { event.preventDefault(); save(() => saveSkillGoal(skillId, draft)); }} className="flex flex-wrap items-end gap-2 border-t border-border pt-3">
          <div className="min-w-0 flex-1 space-y-1">
            <Label htmlFor="skill-goal-text">Your goal (a new goal starts from zero)</Label>
            <Input id="skill-goal-text" autoFocus value={draft} maxLength={GOAL_MAX} onChange={(event) => setDraft(event.target.value)} placeholder="For example Build a web service by June" />
          </div>
          <Button type="submit" className="h-11 lg:h-9" disabled={pending}>{pending ? "Saving…" : "Save goal"}</Button>
          <Button type="button" variant="ghost" className="h-11 lg:h-9" onClick={() => setForm(null)}>Cancel</Button>
        </form>
      )}
      {form === "progress" && (
        <form onSubmit={(event) => { event.preventDefault(); save(() => saveSkillProgress(skillId, Number(percent), note)); }} className="flex flex-wrap items-end gap-2 border-t border-border pt-3">
          <div className="w-32 space-y-1">
            <Label htmlFor="skill-goal-percent">How far? (%)</Label>
            <Input id="skill-goal-percent" autoFocus type="number" min={0} max={100} required value={percent} onChange={(event) => setPercent(event.target.value)} />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <Label htmlFor="skill-goal-note">What is left? (optional)</Label>
            <Input id="skill-goal-note" value={note} maxLength={NOTE_MAX} onChange={(event) => setNote(event.target.value)} />
          </div>
          <Button type="submit" className="h-11 lg:h-9" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
          <Button type="button" variant="ghost" className="h-11 lg:h-9" onClick={() => setForm(null)}>Cancel</Button>
        </form>
      )}
    </section>
  );
}
