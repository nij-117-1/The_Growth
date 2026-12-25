"use client";

// src/features/linguistic/language-profiles/components/PairSetup.tsx
/**
 * First-run step on /linguistic: two questions and one button. Saving activates the pair and
 * refreshes the page, which then shows what to do next.
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { activateLanguageProfileAction, saveLanguageProfileAction, saveLearningAction } from "../actions";
import { cleanLanguage, DEFAULT_PROFILE, describePair, samePair, validateProfile } from "../lib/profiles";
import type { LanguageProfilesState } from "../types";
import { LanguageField } from "./LanguageField";
import { LearningFields } from "./LearningFields";
import type { Level } from "../types";

export function PairSetup({ initialState }: { initialState: LanguageProfilesState }) {
  const router = useRouter();
  const [state, setState] = useState(initialState);
  const [nativeLanguage, setNativeLanguage] = useState(DEFAULT_PROFILE.nativeLanguage);
  const [targetLanguage, setTargetLanguage] = useState("");
  const [level, setLevel] = useState<Level>("A1");
  const [goal, setGoal] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Pairs added on the Profiles page but never picked. The built-in default is only a placeholder.
  const untouched =
    state.profiles.length === 1 &&
    state.profiles[0].id === DEFAULT_PROFILE.id &&
    samePair(state.profiles[0], DEFAULT_PROFILE);
  const saved = untouched ? [] : state.profiles;

  async function activate(id: string) {
    const result = await activateLanguageProfileAction(id);
    if (!result.ok) {
      setBusy(false);
      setError(result.error);
      return;
    }
    // Stay busy: the refresh replaces this form.
    router.refresh();
  }

  async function saveLearningThenActivate(id: string) {
    const result = await saveLearningAction({ id, level, goal });
    if (!result.ok) {
      setBusy(false);
      setError(result.error);
      return;
    }
    await activate(id);
  }

  async function start() {
    const pair = { nativeLanguage: cleanLanguage(nativeLanguage), targetLanguage: cleanLanguage(targetLanguage) };
    if (!pair.targetLanguage) {
      setError("Choose the language you are learning.");
      return;
    }
    const name = `${pair.nativeLanguage} to ${pair.targetLanguage}`.slice(0, 100);
    const problem = validateProfile({ ...pair, name });
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);

    const existing = state.profiles.find((profile) => samePair(profile, pair));
    if (existing) return saveLearningThenActivate(existing.id);

    // Replace the placeholder instead of leaving a pair the learner never asked for.
    const id = untouched ? DEFAULT_PROFILE.id : null;
    const result = await saveLanguageProfileAction({ id, name, ...pair });
    if (!result.ok) {
      setBusy(false);
      setError(result.error);
      return;
    }
    setState(result.data);
    const added = result.data.profiles.find((profile) => samePair(profile, pair));
    if (added) return saveLearningThenActivate(added.id);
    setBusy(false);
    setError("The pair couldn't be saved. Please try again.");
  }

  return (
    <Card>
      <CardContent className="space-y-6 pt-6">
        <form
          className="space-y-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (!busy) void start();
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <LanguageField
              id="setup-native"
              label="I speak"
              value={nativeLanguage}
              onChange={(value) => {
                setNativeLanguage(value);
                setError(null);
              }}
              customPlaceholder="e.g. Bengali"
              disabled={busy}
            />
            <LanguageField
              id="setup-target"
              label="I am learning"
              value={targetLanguage}
              onChange={(value) => {
                setTargetLanguage(value);
                setError(null);
              }}
              customPlaceholder="e.g. Swahili"
              disabled={busy}
            />
          </div>
          <LearningFields level={level} goal={goal} disabled={busy} onLevelChange={setLevel} onGoalChange={setGoal} />
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy} className="h-11 w-full sm:w-auto">
            {busy ? "Saving…" : "Start learning"}
          </Button>
        </form>

        {saved.length > 0 && (
          <div className="space-y-2 border-t pt-4">
            <h2 className="text-sm font-semibold">Or use a saved pair</h2>
            <ul className="flex flex-wrap gap-2">
              {saved.map((profile) => (
                <li key={profile.id}>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 max-w-full max-md:whitespace-normal md:h-9"
                    disabled={busy}
                    onClick={() => {
                      setBusy(true);
                      setError(null);
                      void activate(profile.id);
                    }}
                  >
                    <bdi>{describePair(profile)}</bdi>
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
