/**
 * Picks something the learner already studied in Topic of the Day, How to Be 1%, or Explainer. The
 * caller decides whether it becomes a new map or a branch of the open one.
 */
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { listImportOptionsAction } from "../actions/import";
import type { ImportOption, ImportOptions, ImportRef } from "../types";

const GROUPS = [
  { key: "topics", label: "Topic of the Day", href: "/learning/topic-of-the-day", empty: "No saved topics yet." },
  { key: "onePercent", label: "How to Be 1%", href: "/learning/how-to-be-1-percent", empty: "No saved plans yet." },
  { key: "explainer", label: "Explainer", href: "/learning/explainer", empty: "No saved explanations yet." },
] as const;

interface ImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Returns an error message, or null when the import worked. */
  onPick: (ref: ImportRef) => Promise<string | null>;
}

export function ImportDialog({ open, onOpenChange, title, onPick }: ImportDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg max-md:top-auto max-md:bottom-0 max-md:left-0 max-md:max-w-full max-md:translate-x-0 max-md:translate-y-0 max-md:rounded-b-none max-md:pb-[max(1rem,env(safe-area-inset-bottom))]">
        <DialogHeader>
          <DialogTitle className="break-words">{title}</DialogTitle>
          <DialogDescription>
            Headings and lists become branches. They stay dashed until you add your own notes, and the original is not changed.
          </DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so each opening reads the latest material. */}
        {open && <Options onPick={onPick} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function Options({ onPick, onDone }: { onPick: ImportDialogProps["onPick"]; onDone: () => void }) {
  const [options, setOptions] = useState<ImportOptions | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [picking, setPicking] = useState<ImportOption | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    listImportOptionsAction().then(
      (result) => {
        if (!live) return;
        if (result.ok) setOptions(result.data);
        else setError(result.error);
      },
      () => live && setError("Could not reach the server."),
    );
    return () => {
      live = false;
    };
  }, [attempt]);

  async function pick(option: ImportOption) {
    setPicking(option);
    setError(null);
    const problem = await onPick(option.ref).catch(() => "Could not reach the server.");
    setPicking(null);
    if (problem) setError(problem);
    else onDone();
  }

  if (!options) {
    return error ? (
      <div role="alert" className="space-y-2">
        <p className="text-sm text-destructive">{error}</p>
        <Button
          variant="outline"
          className="max-md:h-11"
          onClick={() => {
            setError(null);
            setAttempt((value) => value + 1);
          }}
        >
          Try again
        </Button>
      </div>
    ) : (
      <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> Loading your study material…
      </p>
    );
  }

  const needle = filter.trim().toLowerCase();
  return (
    <div className="min-w-0 space-y-4">
      <Input className="max-md:h-11" aria-label="Filter study material" placeholder="Filter by title…" value={filter} onChange={(e) => setFilter(e.target.value)} />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {GROUPS.map((group) => {
        const items = options[group.key].filter((item) => item.title.toLowerCase().includes(needle));
        return (
          <section key={group.key} aria-label={group.label} className="space-y-1">
            <h3 className="text-sm font-semibold">{group.label}</h3>
            {items.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {needle ? "No match." : group.empty}{" "}
                <Link href={group.href} className="text-primary underline underline-offset-4">
                  Open {group.label}
                </Link>
              </p>
            ) : (
              <ul className="space-y-1">
                {items.map((item, index) => (
                  <li key={index}>
                    <Button
                      variant="outline"
                      className="h-auto min-h-11 w-full justify-between gap-3 whitespace-normal py-2 text-left"
                      disabled={picking !== null}
                      onClick={() => void pick(item)}
                    >
                      <span className="min-w-0">
                        <span className="block break-words">{item.title}</span>
                        <span className="block text-xs font-normal text-muted-foreground">{item.detail}</span>
                      </span>
                      {picking === item ? (
                        <Loader2 className="size-4 shrink-0 animate-spin motion-reduce:animate-none" aria-label="Importing" />
                      ) : (
                        <Plus className="size-4 shrink-0" aria-hidden />
                      )}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
