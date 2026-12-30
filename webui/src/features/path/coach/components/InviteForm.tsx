"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { inviteCoachAction } from "../actions";
import { COACH_LIMITS } from "../types";
import { Messages, PANEL } from "./Messages";
import { useAction } from "./useAction";

const CHECK = "size-5 shrink-0 accent-primary";

/** `collapsible` folds the form away behind one button, for people who already have a coach. */
export function InviteForm({
  paths,
  activeId,
  collapsible = false,
}: {
  paths: { id: string; goal: string }[];
  activeId: string;
  collapsible?: boolean;
}) {
  const [pathId, setPathId] = useState(activeId);
  const [coach, setCoach] = useState("");
  const [shareScores, setShareScores] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const { pending, error, notice, run } = useAction();

  const form = (
    <form
      className={cn("space-y-4", !collapsible && PANEL)}
      onSubmit={(event) => {
        event.preventDefault();
        run(
          () => inviteCoachAction({ coach, pathId, shareScores, acknowledged: acknowledged as true }),
          `Invitation saved. If “${coach.trim()}” is a username here, they will find it under Coach circle. Invitations end after ${COACH_LIMITS.pendingDays} days if not accepted.`,
          () => {
            setCoach("");
            setAcknowledged(false);
          },
        );
      }}
    >
      {!collapsible && <h2 className="text-lg font-semibold">Invite a coach</h2>}

      <label className="block space-y-1 text-sm font-medium">
        Which path?
        <select
          className="block min-h-11 w-full rounded-md border border-input bg-background px-3 text-base md:text-sm"
          value={pathId}
          onChange={(event) => setPathId(event.target.value)}
        >
          {paths.map((path) => (
            <option key={path.id} value={path.id}>
              {path.goal}
            </option>
          ))}
        </select>
      </label>

      <label className="block space-y-1 text-sm font-medium">
        Your coach’s username
        <Input
          className="min-h-11"
          value={coach}
          required
          maxLength={COACH_LIMITS.username}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          onChange={(event) => setCoach(event.target.value)}
        />
        <span className="block font-normal text-muted-foreground">
          Ask them for it and type it exactly, including capital letters. They need an account in this app.
        </span>
      </label>

      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
        <input type="checkbox" className={CHECK} checked={shareScores} onChange={(event) => setShareScores(event.target.checked)} />
        Also share my results from the Scoreboard (optional)
      </label>

      <div className="space-y-2 rounded-lg border border-primary/40 bg-primary/5 p-3 text-sm">
        <p className="font-semibold">Before you invite</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Your coach will see your username, this path’s goal, field, stages and checkpoints
            {shareScores ? ", and your results (the numbers and dates, not your notes)" : ""}.
          </li>
          <li>They can write comments and confirm checkpoints. They cannot change your path.</li>
          <li>They never see your body and recovery logs, situations or other data.</li>
          <li>Anything you typed into stage and checkpoint names is shown. Never put patient details there or in comments.</li>
          <li>Under 18? Invite only an adult you know, and only if a parent or guardian agrees.</li>
          <li>You can end this at any time.</li>
        </ul>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-medium">
          <input type="checkbox" className={CHECK} checked={acknowledged} required onChange={(event) => setAcknowledged(event.target.checked)} />
          I understand, and I know this person.
        </label>
      </div>

      <Messages error={error} notice={notice} />
      <Button type="submit" className="min-h-11 w-full sm:w-auto" disabled={pending}>
        {pending ? "Saving…" : "Invite coach"}
      </Button>
    </form>
  );

  if (!collapsible) return form;
  return (
    <details className={PANEL}>
      <summary className="block min-h-11 cursor-pointer py-1 text-lg font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
        Invite another coach
        <span className="block text-sm font-normal text-muted-foreground">Only if someone else should follow this path.</span>
      </summary>
      <div className="pt-4">{form}</div>
    </details>
  );
}
