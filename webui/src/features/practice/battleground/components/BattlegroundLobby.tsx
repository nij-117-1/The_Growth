/**
 * Before a battle: pick a battleground card and a difficulty, or take the defaults and start in one
 * press. Beside it, the record of finished battles, or an example round for a first visit.
 */
"use client";

import { ArrowLeft, Building2, Dices, Fish, Landmark, Network, Ship, TrendingDown, Truck, UserX, Lock } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import {
  CustomSelectField,
  InputField,
  TextareaField,
} from "@/features/learning/explainer/components/fields";
import { combatStyleOptions, difficultyOptions, domainOptions, expertiseOptions } from "../lib/options";
import { RANDOM_CHOICE, type BattleArchiveEntry, type BattleStartFormValues } from "../types";
import { BattlegroundHistory } from "./BattlegroundHistory";

/** Icon and one-line hook for each preset in domainOptions. */
const CARDS: Record<string, [LucideIcon, string]> = {
  [RANDOM_CHOICE]: [Dices, "Any field. You find out on arrival."],
  "cybersecurity ransomware attack": [Lock, "Files are locking. The clock runs."],
  "phishing and social engineering campaign": [Fish, "Someone is being talked round."],
  "insider threat inside a company": [UserX, "The leak has a staff badge."],
  "supply-chain compromise": [Network, "A trusted supplier is not."],
  "urban defence": [Building2, "Hold a city block by block."],
  "naval blockade": [Ship, "Narrow water, few ships."],
  "hostile corporate takeover": [Landmark, "Your board is being courted."],
  "market price war": [TrendingDown, "A rival just halved its price."],
  "disaster response logistics": [Truck, "More need than trucks."],
};

const choiceClass =
  "cursor-pointer rounded-xl border border-border bg-card transition-colors hover:border-primary/60 has-checked:border-primary has-checked:bg-primary/10 has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:cursor-default has-disabled:opacity-60 motion-reduce:transition-none";

interface BattlegroundLobbyProps {
  form: UseFormReturn<BattleStartFormValues>;
  onSubmit: (values: BattleStartFormValues) => void;
  starting: boolean;
  phase: "idle" | "setup" | "opening";
  disabled: boolean;
  error: string | null;
  submitLabel: string;
  /** The battle a new one would replace, shown while the confirm is armed. */
  replacing: string | null;
  /** Returns to the current battle, or null when there is none. */
  onBack: (() => void) | null;
  history: BattleArchiveEntry[];
  onClearHistory: () => void;
}

export function BattlegroundLobby({
  form,
  onSubmit,
  starting,
  phase,
  disabled,
  error,
  submitLabel,
  replacing,
  onBack,
  history,
  onClearHistory,
}: BattlegroundLobbyProps) {
  const errors = form.formState.errors;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Battleground Simulator</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Practise deciding under pressure. You write a move, an AI judge scores it, and an opponent adapts to how you
            think.
          </p>
        </div>
        {onBack && (
          <Button type="button" variant="outline" className="h-11 gap-1.5 sm:h-11 lg:h-9" onClick={onBack} disabled={starting}>
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to the battle
          </Button>
        )}
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <form id="battle-setup" onSubmit={form.handleSubmit(onSubmit)} className="min-w-0 space-y-4">
          <Controller
            name="topic"
            control={form.control}
            render={({ field }) => {
              const custom = !domainOptions.some((option) => option.value === field.value);
              return (
                <fieldset disabled={starting} className="space-y-3">
                  <legend className="mb-2 text-sm font-semibold">Choose your battleground</legend>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
                    {domainOptions.map((option) => {
                      const [Icon, hook] = CARDS[option.value] ?? CARDS[RANDOM_CHOICE];
                      return (
                        <label key={option.value} className={`${choiceClass} flex min-h-14 items-center gap-2 p-3 sm:min-h-24 sm:flex-col sm:items-start sm:gap-1`}>
                          <input
                            type="radio"
                            name={field.name}
                            value={option.value}
                            checked={field.value === option.value}
                            onChange={() => field.onChange(option.value)}
                            className="sr-only"
                          />
                          <Icon className="h-5 w-5 shrink-0 text-primary" aria-hidden />
                          <span className="text-sm font-medium leading-tight">
                            {option.value === RANDOM_CHOICE ? "Surprise me" : option.label}
                          </span>
                          <span className="text-xs text-muted-foreground max-sm:hidden">{hook}</span>
                        </label>
                      );
                    })}
                  </div>
                  <InputField
                    label="Or name your own battleground"
                    htmlFor="battle_topic"
                    placeholder="e.g. Drone swarm attack on a port"
                    maxLength={100}
                    value={custom ? field.value : ""}
                    onChange={(event) => field.onChange(event.target.value || RANDOM_CHOICE)}
                    error={errors.topic?.message}
                  />
                </fieldset>
              );
            }}
          />

          <Controller
            name="difficulty"
            control={form.control}
            render={({ field }) => (
              <fieldset disabled={starting}>
                <legend className="mb-2 text-sm font-semibold">Difficulty</legend>
                <div className="grid grid-cols-4 gap-2 sm:max-w-md">
                  {difficultyOptions.map((option) => (
                    <label
                      key={option.value}
                      className={`${choiceClass} flex min-h-11 items-center justify-center px-2 text-sm font-medium`}
                    >
                      <input
                        type="radio"
                        name={field.name}
                        value={option.value}
                        checked={field.value === option.value}
                        onChange={() => field.onChange(option.value)}
                        className="sr-only"
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          />

          <details className="rounded-lg border border-border" open={Object.keys(errors).length > 0 || undefined}>
            <summary className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
              Personalise <span className="text-xs font-normal text-muted-foreground">(optional)</span>
            </summary>
            <div className="grid gap-4 border-t border-border p-3 sm:grid-cols-2">
              <InputField
                label="Callsign"
                htmlFor="battle_name"
                placeholder="e.g. Viper"
                disabled={starting}
                {...form.register("name")}
                error={errors.name?.message}
              />
              <CustomSelectField
                label="Your expertise"
                name="expertise"
                htmlFor="battle_expertise"
                control={form.control}
                options={expertiseOptions}
                disabled={starting}
                customPlaceholder="e.g. Maritime logistics"
                error={errors.expertise?.message}
              />
              <CustomSelectField
                label="Your combat style"
                name="preferred_style"
                htmlFor="battle_style"
                control={form.control}
                options={combatStyleOptions}
                disabled={starting}
                customPlaceholder="e.g. Slow attrition"
                error={errors.preferred_style?.message}
              />
              <TextareaField
                label="Background"
                htmlFor="battle_background"
                placeholder="e.g. 10 years as a SOC analyst, two live incident responses"
                disabled={starting}
                {...form.register("background")}
                error={errors.background?.message}
              />
              <TextareaField
                label="Include or avoid"
                htmlFor="battle_custom_notes"
                placeholder="e.g. The attacker is a former employee. Keep the setting in the Baltic."
                disabled={starting}
                {...form.register("custom_notes")}
                error={errors.custom_notes?.message}
              />
            </div>
          </details>

          {replacing !== null && (
            <p role="status" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              This replaces your battle in “{replacing}” and its rounds. Press the button again to confirm.
            </p>
          )}

          <FormActions
            isPending={starting}
            disabled={disabled}
            error={error}
            note="Your settings and moves are sent to your AI model. The battle is AI-generated fiction."
            submitLabel={submitLabel}
            submitPendingLabel={phase === "opening" ? "Preparing the first challenge…" : "Setting up the battle…"}
          />
        </form>

        <aside aria-label={history.length ? "Your record" : "Example round"} className="min-w-0">
          {history.length > 0 ? (
            <BattlegroundHistory entries={history} onClear={onClearHistory} />
          ) : (
            <div className="space-y-3 rounded-xl border border-dashed border-border p-4 text-sm">
              <h2 className="font-semibold">What a round looks like</h2>
              <p className="rounded-lg bg-muted/60 p-3">
                <span className="font-medium">Challenge: </span>Ransomware is spreading from one laptop. Backups run in 20
                minutes. What do you do?
              </p>
              <p className="rounded-lg border border-border p-3">
                <span className="font-medium">Your move: </span>Pull that laptop off the network and pause the backup job.
              </p>
              <p className="rounded-lg bg-primary/10 p-3">
                <span className="font-medium">Verdict 80%: </span>You protected the backups. A stronger move also disables
                the user’s account.
              </p>
              <p className="text-xs text-muted-foreground">
                A made-up example. After the battle, a review names one thing to practise next time.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
