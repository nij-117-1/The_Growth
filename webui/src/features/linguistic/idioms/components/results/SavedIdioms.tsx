// src/features/linguistic/idioms/components/results/SavedIdioms.tsx
/**
 * The learner's saved idioms on this device. Hidden until something is saved.
 */
"use client";

import { Trash2, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { SavedIdiom } from "../../lib/saved";
import { speakIdiom } from "../../lib/speak";

interface SavedIdiomsProps {
  items: SavedIdiom[];
  onRemove: (id: string) => void;
}

export function SavedIdioms({ items, onRemove }: SavedIdiomsProps) {
  if (items.length === 0) return null;

  return (
    <Card>
      <CardContent className="space-y-3 p-5">
        <h2 className="text-base font-semibold">Saved idioms ({items.length})</h2>
        <ul className="divide-y">
          {items.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="font-medium">{item.idiom}</p>
                <p className="text-sm text-muted-foreground">{item.meaning}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11 md:h-8 md:w-8"
                  aria-label={`Hear ${item.idiom}`}
                  onClick={() => speakIdiom(item.idiom, item.targetLanguage)}
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11 md:h-8 md:w-8"
                  aria-label={`Remove ${item.idiom} from saved`}
                  onClick={() => onRemove(item.id)}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">
          Saved on this device. New idioms will avoid these.
        </p>
      </CardContent>
    </Card>
  );
}
