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
import { EXTRA_INFO_MAX, GOALS_MAX, SITUATION_MAX } from "../lib/validate";

export function WhatToDoNowForm({ state }: { state: WhatToDoNowState }) {
  const { form, pending, update } = state;
  const [extraOpen, setExtraOpen] = useState(false);

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-4">
          <div className="grid gap-1.5">
            <Label htmlFor="wtdn-goals">Goals</Label>
            <VoiceTextarea
              id="wtdn-goals"
              placeholder={"Finish the Android report by Friday\nLearn React Native navigation"}
              value={form.goals}
              disabled={pending}
              maxLength={GOALS_MAX}
              onChange={(event) => update("goals", event.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="wtdn-datetime">Date and time (optional)</Label>
            <Input
              id="wtdn-datetime"
              className="h-11 sm:h-8"
              placeholder="2026-11-09 14:30"
              value={form.dateTime}
              disabled={pending}
              onChange={(event) => update("dateTime", event.target.value)}
            />
            <p className="text-xs text-muted-foreground">Leave empty to use now.</p>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="wtdn-situation">Current situation</Label>
            <VoiceTextarea
              id="wtdn-situation"
              placeholder="I have 2 hours free, I'm tired, and I haven't started the report."
              value={form.situation}
              disabled={pending}
              maxLength={SITUATION_MAX}
              onChange={(event) => update("situation", event.target.value)}
            />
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
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
