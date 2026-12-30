/** The one short form for a person's goal. Used as a card and on /start. */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { notifyMasterSubjectChanged } from "@/features/master-subject/types";
import { LIMITS, PACK_IDS, PACKS, type PackId } from "@/features/path/types";
import { saveSharedGoal } from "../actions";
import { GOAL_MINUTES, nearestGoalMinutes, type GoalMinutes } from "../lib/mapping";
import type { SharedGoal } from "../types";

const SELECT =
  "h-11 w-full rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 md:text-sm";

export function GoalSetup({ current }: { current: SharedGoal | null }) {
  const router = useRouter();
  const [goal, setGoal] = useState(current?.goal.slice(0, LIMITS.goal) ?? "");
  const [minutes, setMinutes] = useState<GoalMinutes>(nearestGoalMinutes(current?.minutesPerDay));
  const [pack, setPack] = useState<PackId>(current?.pack ?? "general");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  function save(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSaved(false);
    if (!goal.trim()) return setError("Write what you want to become.");
    startTransition(async () => {
      try {
        const result = await saveSharedGoal({ goal, minutesPerDay: minutes, pack });
        if (!result.ok) return setError(result.error);
        setSaved(true);
        notifyMasterSubjectChanged();
        router.refresh();
      } catch {
        setError("Could not reach the server. Your answers are still here. Try again.");
      }
    });
  }

  return (
    <form onSubmit={save} onChange={() => setSaved(false)} className="space-y-4 rounded-xl border bg-card p-4 sm:p-6">
      <fieldset disabled={pending} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="shared-goal" className="block text-sm font-medium">
            What do you want to become?
          </label>
          <Input
            id="shared-goal"
            value={goal}
            maxLength={LIMITS.goal}
            placeholder={`For example: ${PACKS[pack].example}`}
            className="h-11"
            aria-invalid={Boolean(error) && !goal.trim()}
            onChange={(event) => setGoal(event.target.value)}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="shared-minutes" className="block text-sm font-medium">
              Minutes per day
            </label>
            <select
              id="shared-minutes"
              value={minutes}
              className={SELECT}
              onChange={(event) => setMinutes(Number(event.target.value) as GoalMinutes)}
            >
              {GOAL_MINUTES.map((value) => (
                <option key={value} value={value}>
                  {value} minutes
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="shared-pack" className="block text-sm font-medium">
              Kind of field
            </label>
            <select id="shared-pack" value={pack} className={SELECT} onChange={(event) => setPack(event.target.value as PackId)}>
              {PACK_IDS.map((id) => (
                <option key={id} value={id}>
                  {PACKS[id].name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </fieldset>

      <div className="space-y-1 text-xs text-muted-foreground">
        <p>
          Saving sets your My Path goal and time, your master subject and your Mind Gym time. Your AI tools use this goal as background, so leave out names and private details.
        </p>
        <p>{PACKS[pack].safety}</p>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <Button type="submit" className="min-h-11 w-full sm:w-auto" disabled={pending}>
        {pending && <Loader2 className="motion-safe:animate-spin" aria-hidden />}
        {pending ? "Saving your goal" : "Save my goal"}
      </Button>

      <div role="status">
        {saved && !pending && (
          <div className="space-y-2 border-t pt-4">
            <p className="font-medium">Your goal is saved. Pick your next step.</p>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Button asChild className="min-h-11">
                <Link href="/path">
                  Go to today&apos;s training
                  <ArrowRight aria-hidden />
                </Link>
              </Button>
              <Button asChild variant="outline" className="min-h-11">
                <Link href="/path/map">Add the stages of your path</Link>
              </Button>
              <Button asChild variant="outline" className="min-h-11">
                <Link href="/gym">Do a short Mind Gym exercise</Link>
              </Button>
            </div>
          </div>
        )}
      </div>
    </form>
  );
}
