// src/features/practice/joke-coach/components/SavedJokes.tsx
/**
 * The Saved tab: the jokes the user kept. Work on one again, copy it, or delete it with
 * a two-tap confirm (the house pattern for destructive actions).
 */
"use client";

import { useEffect, useState } from "react";
import { Bookmark, Check, Copy, PenLine, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { unwrapAction } from "@/lib/action-result";
import { deleteSavedJokeAction, listSavedJokesAction } from "../actions/saved";
import type { SavedJoke } from "../types";

/** How long a delete stays armed, the same window DraftStatus uses for its two-tap confirms. */
const CONFIRM_WINDOW_MS = 4000;

function errorText(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

/** A short preview of a joke, so the delete button can name the joke it removes. */
function preview(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > 40 ? `${flat.slice(0, 40)}…` : flat;
}

const SOURCE_LABEL: Record<SavedJoke["source"], string> = {
  generate: "Written by AI",
  rewrite: "Rewrite",
  own: "Yours",
};

interface SavedJokesProps {
  /** Opens the joke in Work on a joke. */
  onUse: (joke: string) => void;
  /** Opens the joke in Practice, so the person can rehearse it straight away. */
  onPractise: (joke: string) => void;
}

export function SavedJokes({ onUse, onPractise }: SavedJokesProps) {
  const [jokes, setJokes] = useState<SavedJoke[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    if (!confirmId) return;
    const timer = setTimeout(() => setConfirmId(null), CONFIRM_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [confirmId]);

  useEffect(() => {
    let active = true;
    listSavedJokesAction()
      .then((result) => {
        const items = unwrapAction(result);
        if (active) setJokes(items);
      })
      .catch((err: unknown) => {
        if (active) setError(errorText(err, "Could not load saved jokes."));
      });
    return () => {
      active = false;
    };
  }, [loadAttempt]);

  // Failed load: clear the error and the list, then load again. The saved jokes are on the server, so nothing is lost.
  const retryLoad = () => {
    setError(null);
    setJokes(null);
    setLoadAttempt((n) => n + 1);
  };

  async function copy(joke: SavedJoke) {
    try {
      await navigator.clipboard.writeText(joke.joke);
      setCopiedId(joke.id);
      setTimeout(() => setCopiedId((current) => (current === joke.id ? null : current)), 2000);
    } catch {
      // Clipboard blocked: the text is still on screen to select.
    }
  }

  async function remove(id: string) {
    if (confirmId !== id) {
      setConfirmId(id);
      return;
    }
    setBusyId(id);
    setError(null);
    try {
      unwrapAction(await deleteSavedJokeAction(id));
      setJokes((current) => current?.filter((item) => item.id !== id) ?? current);
      setConfirmId(null);
    } catch (err) {
      setError(errorText(err, "Could not delete this joke."));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Your set list. Saved jokes are kept for your account and the active master subject.
      </p>
      {error && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">
          <p>{error}</p>
          {jokes === null && (
            <Button type="button" variant="outline" className="h-11 sm:h-11 lg:h-9" onClick={retryLoad}>
              Try again
            </Button>
          )}
        </div>
      )}
      {jokes === null && !error && (
        <p role="status" className="text-sm text-muted-foreground">
          Loading saved jokes…
        </p>
      )}
      {jokes !== null && jokes.length === 0 && (
        <EmptyResult
          icon={Bookmark}
          title="No saved jokes yet"
          description='Save a joke from Work on a joke, such as "Why do programmers prefer dark mode? Because light attracts bugs.", and it is kept here.'
        />
      )}
      {jokes?.map((joke) => (
        <Card key={joke.id}>
          <CardContent className="space-y-3 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{SOURCE_LABEL[joke.source] ?? "Saved"}</Badge>
              <span className="text-xs text-muted-foreground">
                {new Date(joke.createdAt).toLocaleDateString()}
              </span>
            </div>
            <p className="whitespace-pre-line break-words text-sm">{joke.joke}</p>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" className="h-11 gap-1.5 sm:h-11 lg:h-8" onClick={() => onUse(joke.joke)}>
                <PenLine className="h-4 w-4" aria-hidden />
                Work on it
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-11 sm:h-11 lg:h-8"
                onClick={() => onPractise(joke.joke)}
              >
                Practice telling it
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-11 gap-1.5 sm:h-11 lg:h-8"
                onClick={() => copy(joke)}
              >
                {copiedId === joke.id ? (
                  <Check className="h-4 w-4 text-success" aria-hidden />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden />
                )}
                {copiedId === joke.id ? "Copied" : "Copy"}
              </Button>
              <Button
                type="button"
                variant={confirmId === joke.id ? "destructive" : "ghost"}
                className="h-11 gap-1.5 sm:h-11 lg:h-8"
                onClick={() => remove(joke.id)}
                disabled={busyId === joke.id}
                aria-label={
                  confirmId === joke.id
                    ? `Confirm delete: "${preview(joke.joke)}"`
                    : `Delete: "${preview(joke.joke)}"`
                }
              >
                <Trash2 className="h-4 w-4" aria-hidden />
                {busyId === joke.id ? "Deleting…" : confirmId === joke.id ? "Confirm delete" : "Delete"}
              </Button>
              {confirmId === joke.id && busyId !== joke.id && (
                <Button type="button" variant="ghost" className="h-11 sm:h-11 lg:h-8" onClick={() => setConfirmId(null)}>
                  Cancel
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
