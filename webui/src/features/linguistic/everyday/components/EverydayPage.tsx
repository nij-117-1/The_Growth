// Adopted design (design-lab, 2026-12-30). Differs on purpose: a "next stop" is suggested in the
// empty state and after each check, a progress line sits above the places, and each reply shows
// what to say back. Words and signs are collapsed on the place. Heading and data are unchanged.
/**
 * Everyday Life: the places list beside the chosen place. Below lg the list and the place are
 * separate views.
 */
"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToolLanguagePair, useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { findPlace } from "@/features/linguistic/shared/places";
import { cn } from "@/lib/utils";
import { nextPlace } from "../lib/progress";
import { PlaceDetail } from "./PlaceDetail";
import { PlaceList } from "./PlaceList";

export function EverydayPage({ placeId, practised }: { placeId?: string; practised: string[] }) {
  const pair = useToolLanguagePair();
  const place = placeId ? findPlace(placeId) : undefined;
  const start = nextPlace(practised, place?.id);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Everyday Life</h1>
        <p className={cn("max-w-2xl text-sm text-muted-foreground", place && "max-lg:hidden")}>
          Pick a place. Learn what to say, what you will hear and what to say back, then check yourself.
        </p>
      </header>
      <ToolLanguagePair />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
        <div className={cn("min-w-0", place && "max-lg:hidden")}>
          <PlaceList activeId={place?.id} practised={practised} />
        </div>
        <div className={cn("min-w-0 space-y-3", !place && "max-lg:hidden")}>
          {place && (
            <Button asChild variant="ghost" className="h-11 gap-2 px-2 lg:hidden">
              <Link href="/linguistic/everyday">
                <ArrowLeft className="size-4" aria-hidden />
                All places
              </Link>
            </Button>
          )}
          {!place ? (
            <section className="space-y-3 rounded-xl border border-dashed border-border p-6">
              <p className="text-sm text-muted-foreground">
                Choose a place from the list. For example, “Café and restaurant” teaches you to order, ask about food and
                pay. New learners can start at the top.
              </p>
              {start && (
                <Button asChild className="h-11 gap-2 md:h-9">
                  <Link href={`/linguistic/everyday?place=${start.id}`}>
                    Start with {start.title}
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </Button>
              )}
            </section>
          ) : pair.chosen ? (
            <PlaceDetail
              key={`${place.id}|${pair.nativeLanguage}|${pair.targetLanguage}`}
              place={place}
              language={pair.targetLanguage}
              practised={practised}
            />
          ) : (
            <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
              Choose a language pair above to prepare {place.title}.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
