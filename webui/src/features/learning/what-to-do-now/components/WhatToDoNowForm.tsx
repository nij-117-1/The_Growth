// src/features/learning/what-to-do-now/components/WhatToDoNowForm.tsx
/** The inputs: goals, optional time, current situation, and optional extra info. */
"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VoiceTextarea } from "@/features/voice";
import type { WhatToDoNowState } from "../hooks/useWhatToDoNow";
import { EXTRA_INFO_MAX, GOALS_MAX, isDateTimeValue, SITUATION_MAX } from "../lib/validate";

export function WhatToDoNowForm({ state, showErrors = false }: { state: WhatToDoNowState; showErrors?: boolean }) {
  const { form, pending, update } = state;
  const [extraOpen, setExtraOpen] = useState(false);
  // Drafts saved before the date picker hold free text. The picker cannot show it, so keep it visible until re-picked.
  const legacyDate = form.dateTime.trim() !== "" && !isDateTimeValue(form.dateTime) ? form.dateTime.trim() : null;
  // Required fields show their message beside the field after a submit attempt, and clear as soon as they are filled.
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
            {goalsMissing ? (
              <p id="wtdn-goals-error" className="text-xs font-medium text-destructive">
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
            {situationMissing ? (
              <p id="wtdn-situation-error" className="text-xs font-medium text-destructive">
                Describe your situation, for example how much time you have and how you feel.
              </p>
            ) : null}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="wtdn-datetime">Date and time (optional)</Label>
            {/* The browser's picker gives a valid date and time. Stored as "YYYY-MM-DD HH:MM". */}
            <Input
              id="wtdn-datetime"
              type="datetime-local"
              className="h-11 sm:h-8"
              value={isDateTimeValue(form.dateTime) ? form.dateTime.replace(" ", "T") : ""}
              disabled={pending}
              aria-describedby={legacyDate ? "wtdn-datetime-hint wtdn-datetime-legacy" : "wtdn-datetime-hint"}
              onChange={(event) => update("dateTime", event.target.value.replace("T", " "))}
            />
            <p id="wtdn-datetime-hint" className="text-xs text-muted-foreground">
              Leave empty to use now.
            </p>
            {legacyDate ? (
              <p id="wtdn-datetime-legacy" className="text-xs text-muted-foreground">
                Saved earlier as &quot;{legacyDate}&quot;. Re-pick the date and time, or clear the field to use now.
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
              <span className="block text-sm font-semibold">Additional info (optional)</span>
              <span className="block text-xs text-muted-foreground">
                {form.extraInfo.trim() || "Commitments, place, or resources"}
              </span>
            </span>
            {extraOpen ? <ChevronUp /> : <ChevronDown />}
          </Button>
          {extraOpen ? (
            <div id="wtdn-extra-panel" className="grid gap-1.5">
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
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
