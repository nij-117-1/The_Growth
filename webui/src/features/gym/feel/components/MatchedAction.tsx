"use client";

/** The one action that fits a feeling, then "how strong now?", saved so the person learns what helps. */
import { useState, useTransition } from "react";
import { saveMomentAction } from "../actions/inner";
import { changeFrom, matchAction, type FamilyId } from "../lib/calm";
import { INTENSITY } from "../types";
import { Chip } from "./Chip";
import { TwoMinutes } from "./TwoMinutes";

const SAID = {
  better: "Saved. That helped a bit.",
  same: "Saved. Some feelings take longer, and that is fine.",
  worse: "Saved. Try another thing, or talk to someone you trust.",
};

export function MatchedAction({ family, intensity }: { family: FamilyId; intensity: number }) {
  const action = matchAction(family, intensity);
  const [after, setAfter] = useState<number | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const save = (value: number) => {
    setError("");
    startTransition(async () => {
      try {
        const change = changeFrom(intensity, value);
        const result = await saveMomentAction({ family, action, change, before: intensity, after: value });
        if (!result.ok) return setError(result.error);
        setAfter(value);
        setStatus(SAID[change]);
      } catch {
        setError("Could not save. Try again.");
      }
    });
  };

  return (
    <div className="space-y-3">
      <TwoMinutes action={action} />
      <fieldset disabled={pending || after !== null}>
        <legend className="mb-2 text-sm font-medium">When you are done: how strong is it now?</legend>
        <div className="flex flex-wrap gap-2">
          {INTENSITY.map((label, index) => (
            <Chip key={label} name="after" label={label} checked={after === index + 1} onChange={() => save(index + 1)} />
          ))}
        </div>
      </fieldset>
      <p role="status" className="text-sm">{status}</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
