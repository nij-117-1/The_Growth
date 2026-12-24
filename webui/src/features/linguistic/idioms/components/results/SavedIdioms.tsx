/**
 * The learner's saved idioms on this device: reopen a lesson, hear it, remove it, or hide the
 * meanings to test memory. Hidden until something is saved.
 */
"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ListenButton } from "@/features/voice/components/ListenButton";
import type { SavedIdiom } from "../../lib/saved";
import type { IdiomLesson } from "../../types";

const PREVIEW_COUNT = 5;

interface SavedIdiomsProps {
  items: SavedIdiom[];
  onOpen: (lesson: IdiomLesson) => void;
  onRemove: (id: string) => void;
  disabled?: boolean;
}

export function SavedIdioms({ items, onOpen, onRemove, disabled }: SavedIdiomsProps) {
  const [selfTest, setSelfTest] = useState(false);
  const [revealed, setRevealed] = useState<ReadonlySet<string>>(new Set());
  const [showAll, setShowAll] = useState(false);

  if (items.length === 0) return null;
  const visible = showAll ? items : items.slice(0, PREVIEW_COUNT);

  function toggleSelfTest() {
    setSelfTest((value) => !value);
    setRevealed(new Set());
  }

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Saved idioms ({items.length})</h2>
          <Button
            type="button"
            variant={selfTest ? "secondary" : "outline"}
            className="h-11 md:h-8"
            aria-pressed={selfTest}
            onClick={toggleSelfTest}
          >
            Test yourself
          </Button>
        </div>
        {selfTest && (
          <p className="text-sm text-muted-foreground">Recall each meaning, then check it.</p>
        )}
        <ul className="divide-y">
          {visible.map((item) => {
            const hidden = selfTest && !revealed.has(item.id);
            const lesson = item.lesson;
            return (
              <li key={item.id} className="space-y-1 py-3">
                <p dir="auto" className="break-words font-medium">
                  {item.idiom}
                </p>
                {hidden ? (
                  <Button
                    type="button"
                    variant="link"
                    className="h-11 px-0 md:h-6"
                    aria-label={`Show the meaning of ${item.idiom}`}
                    onClick={() => setRevealed((current) => new Set(current).add(item.id))}
                  >
                    Show meaning
                  </Button>
                ) : (
                  <p role={selfTest ? "status" : undefined} className="break-words text-sm text-muted-foreground">
                    {item.meaning}
                  </p>
                )}
                <div className="flex items-center gap-2 md:gap-1">
                  <span className="mr-auto text-xs text-muted-foreground">{item.targetLanguage}</span>
                  {lesson && (
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-11 md:h-8"
                      aria-label={`Open the lesson for ${item.idiom}`}
                      disabled={disabled}
                      onClick={() => onOpen(lesson)}
                    >
                      Open
                    </Button>
                  )}
                  <ListenButton text={item.idiom} language={item.targetLanguage} label={item.idiom} className="h-11 shrink-0 md:h-8" />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-11 md:size-8"
                    aria-label={`Remove ${item.idiom} from saved`}
                    onClick={() => onRemove(item.id)}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
        {items.length > PREVIEW_COUNT && (
          <Button type="button" variant="ghost" className="h-11 w-full md:h-8" onClick={() => setShowAll((v) => !v)}>
            {showAll ? "Show fewer" : `Show all ${items.length}`}
          </Button>
        )}
        <p className="text-xs text-muted-foreground">
          Saved on this device. New idioms in the same language will avoid these.
        </p>
      </CardContent>
    </Card>
  );
}
