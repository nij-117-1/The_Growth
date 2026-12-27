"use client";

/** The skill's goal and how far along it is, by the learner's own or their coach's latest estimate. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Target } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveGoal, saveGoalProgress } from "@/features/agent-builder/actions/coach-actions";
import { coachId } from "@/features/agent-builder/lib/coach-id";
import { PROGRESS_NOTE_MAX } from "@/features/agent-builder/lib/coach-settings";
import { MASTER_SUBJECT_GOAL_MAX, notifyMasterSubjectChanged } from "@/features/master-subject/types";

export interface GoalView {
  text: string;
  progress: { percent: number; note: string; by: "you" | "coach"; on: string; change: number | null } | null;
  /** Null when the milestones could not be read or there are none. */
  milestones: { achieved: number; total: number } | null;
}

export function GoalPanel({ subjectId, goal, hasCoach }: { subjectId: string; goal: GoalView; hasCoach: boolean }) {
  const router = useRouter();
  const [draft, setDraft] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [percent, setPercent] = useState("");
  const [note, setNote] = useState("");
  const [pending, startTransition] = useTransition();
  const { progress, milestones } = goal;

  function open() {
    setPercent(String(progress?.percent ?? 0));
    setNote(progress?.note ?? "");
    setUpdating(true);
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await saveGoalProgress(subjectId, Number(percent), note).catch(() => ({ ok: false as const, error: "Could not save your progress. Try again." }));
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setUpdating(false);
      router.refresh();
    });
  }

  function submitGoal(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await saveGoal(subjectId, draft ?? "").catch(() => ({ ok: false as const, error: "Could not save the goal. Try again." }));
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setDraft(null);
      notifyMasterSubjectChanged();
      router.refresh();
    });
  }

  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Target className="size-6 shrink-0 text-primary" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">Goal</p>
          <p className="font-medium wrap-anywhere">{goal.text || "No goal set yet"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {goal.text && !updating && (
            <Button className="h-11 sm:h-9" variant="outline" onClick={open}>Update progress</Button>
          )}
          {goal.text && hasCoach && (
            <Button asChild className="h-11 sm:h-9" variant="outline">
              <Link href={`/chat/agents?agent=${coachId(subjectId)}`}>Ask coach</Link>
            </Button>
          )}
          <Button className="h-11 sm:h-9" variant={goal.text ? "ghost" : "default"} onClick={() => setDraft(goal.text)}>
            {goal.text ? "Edit goal" : "Set goal"}
          </Button>
        </div>
      </div>

      {draft !== null && (
        <form onSubmit={submitGoal} className="flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1 space-y-1">
            <Label htmlFor="goal-text">Your goal (a new goal starts from zero)</Label>
            <Input id="goal-text" value={draft} maxLength={MASTER_SUBJECT_GOAL_MAX} autoFocus placeholder="e.g. Hold a 10 minute conversation by June" onChange={(event) => setDraft(event.target.value)} className="h-11 sm:h-9" />
          </div>
          <Button type="submit" className="h-11 sm:h-9" disabled={pending}>{pending ? "Saving…" : "Save goal"}</Button>
          <Button type="button" variant="ghost" className="h-11 sm:h-9" disabled={pending} onClick={() => setDraft(null)}>Cancel</Button>
        </form>
      )}

      {goal.text && (
        <div className="space-y-1">
          {progress ? (
            <>
              <div role="progressbar" aria-label="Progress to goal" aria-valuenow={progress.percent} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full bg-primary" style={{ width: `${progress.percent}%` }} />
              </div>
              <p className="text-sm">
                <span className="font-medium">{progress.percent}% there</span>
                {progress.change !== null && progress.change !== 0 && ` (${progress.change > 0 ? "+" : ""}${progress.change} since last check)`}
                <span className="text-muted-foreground"> · {progress.by === "coach" ? "AI coach's estimate" : "your estimate"}, {progress.on}</span>
              </p>
              {progress.note && <p className="text-sm text-muted-foreground wrap-anywhere">Still to do: {progress.note}</p>}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Not checked yet. Add your own estimate{hasCoach ? ", or ask your coach to assess it with you" : ""}.</p>
          )}
        </div>
      )}
      {milestones && (
        <p className="text-sm text-muted-foreground">
          <Link href="/learning/milestones" className="underline underline-offset-4 hover:text-foreground">
            {milestones.achieved} of {milestones.total} milestones achieved
          </Link>
        </p>
      )}

      {updating && (
        <form onSubmit={save} className="flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-end">
          <div className="space-y-1">
            <Label htmlFor="goal-percent">How far are you? (%)</Label>
            <Input id="goal-percent" type="number" inputMode="numeric" min={0} max={100} required value={percent} onChange={(event) => setPercent(event.target.value)} className="h-11 sm:h-9 sm:w-32" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <Label htmlFor="goal-note">What is left? (optional)</Label>
            <Input id="goal-note" value={note} maxLength={PROGRESS_NOTE_MAX} onChange={(event) => setNote(event.target.value)} className="h-11 sm:h-9" />
          </div>
          <Button type="submit" className="h-11 sm:h-9" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
          <Button type="button" variant="ghost" className="h-11 sm:h-9" disabled={pending} onClick={() => setUpdating(false)}>Cancel</Button>
        </form>
      )}
    </div>
  );
}
