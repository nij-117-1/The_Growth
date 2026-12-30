/** One place: loads its saved set (made on the first visit), then the self-check. */
"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Loader2, RefreshCw, Theater } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Place } from "@/features/linguistic/shared/places";
import { situationAction } from "../actions/situation";
import type { Situation } from "../lib/situation";
import { LineSection } from "./LineSection";
import { SelfCheck } from "./SelfCheck";

export function PlaceDetail({ place, language, practised }: { place: Place; language: string; practised: readonly string[] }) {
  const [set, setSet] = useState<Situation | null>(null);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const started = useRef(false);

  const load = useCallback(
    (fresh: boolean) => {
      startTransition(async () => {
        setError(null);
        try {
          const result = await situationAction({ placeId: place.id, fresh });
          if (!result.ok) return setError(result.error);
          setSet(result.data);
          setVersion((current) => current + 1);
        } catch {
          setError("Could not reach the server. Please try again.");
        }
      });
    },
    [place.id],
  );

  // Once per place, so a double-run effect cannot ask the model twice.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    load(false);
  }, [load]);

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h2 className="text-xl font-bold">{place.title}</h2>
        <p className="text-sm text-muted-foreground">Learn to {place.canDo}.</p>
        <p className="text-xs text-muted-foreground">
          AI-generated, so check anything important. The place, your language pair, level and goal are sent to an AI
          model.
        </p>
      </header>

      {isPending && (
        <p role="status" className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
          <Loader2 className="size-4 text-primary motion-safe:animate-spin" aria-hidden />
          Getting {place.title.toLowerCase()} ready…
        </p>
      )}
      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 p-3 text-sm">
          <span>{error}</span>
          {!set && (
            <Button type="button" variant="outline" className="h-11 md:h-8" onClick={() => load(false)} disabled={isPending}>
              Try again
            </Button>
          )}
        </div>
      )}

      {set && (
        <>
          <p className="rounded-lg border border-border bg-muted/50 p-3 text-sm">
            <span className="font-medium">Manners: </span>
            {set.tip}
          </p>
          <LineSection title="Phrases to say" lines={set.phrases} language={language} />
          <LineSection title="Replies you may hear, and what to say back" lines={set.replies} language={language} />
          <LineSection title="Words" lines={set.words} language={language} collapsible />
          <LineSection title="Signs and labels" lines={set.signs} language={language} collapsible />
          {/* A fresh set starts the check again. */}
          <SelfCheck key={version} set={set} placeId={place.id} language={language} practised={practised} />
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" className="h-11 gap-2 md:h-9">
              <Link href={`/linguistic/roleplay?place=${place.id}`}>
                <Theater className="size-4" aria-hidden />
                Practise this scene
              </Link>
            </Button>
            <Button type="button" variant="ghost" className="h-11 gap-2 md:h-9" onClick={() => load(true)} disabled={isPending}>
              <RefreshCw className="size-4" aria-hidden />
              Make a fresh set
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
