// src/features/practice/flattery-trainer/components/SetupCard.tsx
/** Choose who to compliment and how hard they are, or describe a real moment. */
"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { ErrorState } from "@/features/common/components/states";
import { DIFFICULTIES, MAX_TURNS, PEOPLE, type Setup } from "../lib/schemas";

function Choices<T extends string>(props: { legend: string; options: readonly T[]; value: T; onChange: (value: T) => void }) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{props.legend}</legend>
      <div className="flex flex-wrap gap-2">
        {props.options.map((option) => (
          <Button
            key={option}
            type="button"
            variant={option === props.value ? "default" : "outline"}
            aria-pressed={option === props.value}
            className="h-auto min-h-11 whitespace-normal lg:min-h-8"
            onClick={() => props.onChange(option)}
          >
            {option}
          </Button>
        ))}
      </div>
    </fieldset>
  );
}

export function SetupCard({ onStart, pending, error }: { onStart: (setup: Setup) => void; pending: boolean; error: string | null }) {
  const [person, setPerson] = useState<Setup["person"]>("Teammate");
  const [difficulty, setDifficulty] = useState<Setup["difficulty"]>(DIFFICULTIES[1]);
  const [real, setReal] = useState("");
  const begin = () => onStart({ person, difficulty, real_situation: real });

  return (
    <Card>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            begin();
          }}
        >
          <p className="text-sm text-muted-foreground">
            Pick who and how hard, chat for up to {MAX_TURNS} lines, then get coaching and try the moment again.
          </p>
          <Choices legend="Who are you talking to?" options={PEOPLE} value={person} onChange={setPerson} />
          <Choices legend="How do they take praise?" options={DIFFICULTIES} value={difficulty} onChange={setDifficulty} />
          <div className="space-y-2">
            <label htmlFor="flattery-real" className="text-sm font-medium">
              A real moment (optional)
            </label>
            <Textarea
              id="flattery-real"
              value={real}
              maxLength={800}
              onChange={(event) => setReal(event.target.value)}
              placeholder="My teammate stayed late to fix the demo and it went well. Leave out names."
            />
            <p className="text-xs text-muted-foreground">What you type here and in the chat is sent to your AI model.</p>
          </div>
          {error && <ErrorState message={`${error} Your choices are kept.`} onRetry={begin} />}
          <Button type="submit" className="h-11 w-full sm:w-fit lg:h-9" disabled={pending}>
            {pending && <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />}
            {pending ? "Setting the scene…" : "Start the conversation"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
