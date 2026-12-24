// src/features/learning/what-to-do-now/components/WhatToDoNowForm.tsx
/** The inputs: goals, optional time, current situation, and optional extra info. */
"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, MapPinned } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VoiceTextarea } from "@/features/voice";
import { loadRoadmapGoals } from "../actions";
import type { WhatToDoNowState } from "../hooks/useWhatToDoNow";
import { EXTRA_INFO_MAX, GOALS_MAX, isDateTimeValue, SITUATION_MAX } from "../lib/validate";

const SITUATION_CHIPS = ["15 minutes free", "1 hour free", "Low energy", "Full of energy"];

export function WhatToDoNowForm({ state, showErrors = false }: { state: WhatToDoNowState; showErrors?: boolean }) {
  const { form, pending, update } = state;
  const [extraOpen, setExtraOpen] = useState(false);
  const [roadmapNote, setRoadmapNote] = useState<string | null>(null);
  const [loadingRoadmaps, setLoadingRoadmaps] = useState(false);
  // Drafts saved before the date picker hold free text. The picker cannot show it, so keep it visible until re-picked.
  const legacyDate = form.dateTime.trim() !== "" && !isDateTimeValue(form.dateTime) ? form.dateTime.trim() : null;
  // Required fields show their message beside the field after a submit attempt, and clear as soon as they are filled.
  const addRoadmapSteps = async () => {
    setLoadingRoadmaps(true);
    setRoadmapNote(null);
    const response = await loadRoadmapGoals().catch(() => ({ ok: false as const, error: "Could not reach the server." }));
    setLoadingRoadmaps(false);
    if (!response.ok) {
      setRoadmapNote(response.error);
      return;
    }
    const fresh = response.data.filter((line) => !form.goals.includes(line));
    const next = [form.goals.trim(), ...fresh].filter(Boolean).join("\n");
    if (fresh.length === 0 || next.length > GOALS_MAX) {
      setRoadmapNote(
        response.data.length === 0
          ? "No unfinished roadmap steps found."
          : fresh.length === 0
            ? "Your roadmap steps are already listed."
            : "There is no room for more goals.",
      );
      return;
    }
    update("goals", next);
    setRoadmapNote(`Added ${fresh.length} next step${fresh.length === 1 ? "" : "s"} from your roadmaps.`);
  };

  /** Appends a short phrase to the situation, so the common cases need no typing. */
  const addSituation = (phrase: string) => {
    const current = form.situation.trim();
    if (current.includes(phrase)) return;
    update("situation", (current ? `${current.replace(/\.$/, "")}. ${phrase}.` : `${phrase}.`).slice(0, SITUATION_MAX));
  };

  const goalsMissing = showErrors && form.goals.trim() === "";
  const situationMissing = showErrors && form.situation.trim() === "";

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-4">
          <div className="grid gap-1.5">
            <Label htmlFor="wtdn-goals">
              Goals <span className="text-xs font-normal text-muted-foreground">(required)</span>
            </Label>
            <VoiceTextarea
              id="wtdn-goals"
              placeholder={"Finish the Android report by Friday\nLearn React Native navigation"}
              value={form.goals}
              disabled={pending}
              maxLength={GOALS_MAX}
              aria-required="true"
              aria-invalid={goalsMissing || undefined}
              aria-describedby={goalsMissing ? "wtdn-goals-error" : undefined}
              onChange={(event) => update("goals", event.target.value)}
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-11 sm:h-11 justify-self-start md:h-7"
              disabled={pending || loadingRoadmaps || !state.ready}
              onClick={() => void addRoadmapSteps()}
            >
              <MapPinned />
              {loadingRoadmaps ? "Reading roadmaps…" : "Add next steps from my roadmaps"}
            </Button>
            <p role="status" className="text-xs text-muted-foreground empty:hidden">
              {roadmapNote}
            </p>
            {goalsMissing ? (
              <p id="wtdn-goals-error" role="alert" className="text-xs font-medium text-destructive">
                Add at least one goal, for example &quot;Finish the Android report by Friday&quot;.
              </p>
            ) : null}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="wtdn-situation">
              Current situation <span className="text-xs font-normal text-muted-foreground">(required)</span>
            </Label>
            <VoiceTextarea
              id="wtdn-situation"
              placeholder="I have 2 hours free, I'm tired, and I haven't started the report."
              value={form.situation}
              disabled={pending}
              maxLength={SITUATION_MAX}
              aria-required="true"
              aria-invalid={situationMissing || undefined}
              aria-describedby={situationMissing ? "wtdn-situation-error" : undefined}
              onChange={(event) => update("situation", event.target.value)}
            />
            <div role="group" aria-label="Add to your situation" className="flex flex-wrap gap-1.5 max-md:grid max-md:grid-cols-2 max-md:gap-2">
              {SITUATION_CHIPS.map((chip) => (
                <Button
                  key={chip}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-11 sm:h-11 md:h-7"
                  disabled={pending}
                  onClick={() => addSituation(chip)}
                >
                  {chip}
                </Button>
              ))}
            </div>
            {situationMissing ? (
              <p id="wtdn-situation-error" role="alert" className="text-xs font-medium text-destructive">
                Describe your situation, for example how much time you have and how you feel.
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-3">
          <Button
            type="button"
            variant="ghost"
            className="h-auto min-h-11 w-full justify-between px-0 hover:bg-transparent"
            aria-expanded={extraOpen}
            aria-controls={extraOpen ? "wtdn-extra-panel" : undefined}
            onClick={() => setExtraOpen((open) => !open)}
          >
            <span className="text-left">
              <span className="block text-sm font-semibold">Time and constraints (optional)</span>
              <span className="block whitespace-normal break-words text-xs font-normal text-muted-foreground">
                {[form.dateTime.trim(), form.extraInfo.trim()].filter(Boolean).join(" · ") || "Now. Add commitments, place, or resources"}
              </span>
            </span>
            {extraOpen ? <ChevronUp /> : <ChevronDown />}
          </Button>
          {extraOpen ? (
            <div id="wtdn-extra-panel" className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="wtdn-datetime">Date and time (optional)</Label>
              {/* The browser's picker gives a valid date and time. Stored as "YYYY-MM-DD HH:MM". */}
              <Input
                id="wtdn-datetime"
                type="datetime-local"
                className="h-11 sm:h-11 md:h-8"
                value={isDateTimeValue(form.dateTime) ? form.dateTime.replace(" ", "T") : ""}
                disabled={pending}
                aria-describedby={legacyDate ? "wtdn-datetime-hint wtdn-datetime-legacy" : "wtdn-datetime-hint"}
                onChange={(event) => update("dateTime", event.target.value.replace("T", " "))}
              />
              <p id="wtdn-datetime-hint" className="text-xs text-muted-foreground">
                Leave empty to use now.
              </p>
              {form.dateTime.trim() !== "" ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-11 sm:h-11 justify-self-start md:h-7"
                  disabled={pending}
                  onClick={() => update("dateTime", "")}
                >
                  Use the current time
                </Button>
              ) : null}
              {legacyDate ? (
                <p id="wtdn-datetime-legacy" className="text-xs text-muted-foreground">
                  Saved earlier as &quot;{legacyDate}&quot;. Re-pick the date and time, or clear the field to use now.
                </p>
              ) : null}
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="wtdn-extra">Constraints or context (optional)</Label>
              <VoiceTextarea
                id="wtdn-extra"
                placeholder="Dinner at 19:00. Laptop only."
                value={form.extraInfo}
                disabled={pending}
                maxLength={EXTRA_INFO_MAX}
                onChange={(event) => update("extraInfo", event.target.value)}
              />
            </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
