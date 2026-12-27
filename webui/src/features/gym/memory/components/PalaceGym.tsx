"use client";
/** Your palaces: create, edit, delete and walk them. */
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { deletePalaceAction, savePalaceAction, type PalaceResult } from "../actions";
import { EXERCISES } from "../lib/exercises";
import { sizeFor } from "../lib/levels";
import { MAX_PLACES, MIN_PLACES, palaceProblem, parsePlaces, type Palace } from "../lib/palace";
import { PalaceWalk } from "./PalaceWalk";
import { BackLink, focusOnMount, useRounds } from "./shared";

interface Draft {
  id: string | null;
  name: string;
  places: string;
}

export function PalaceGym({ initial, initialLevel }: { initial: Palace[]; initialLevel: number }) {
  const info = EXERCISES.palace;
  const rounds = useRounds("palace", initialLevel);
  const [palaces, setPalaces] = useState(initial);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [walking, setWalking] = useState<Palace | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, startTransition] = useTransition();

  const open = (next: Draft | null) => {
    setError("");
    setNotice("");
    setConfirming(null);
    setDraft(next);
  };

  const run = (action: () => Promise<PalaceResult>, done: string, failed: string) => {
    setError("");
    setNotice("");
    startTransition(async () => {
      const result = await action().catch((): PalaceResult => ({ ok: false, error: failed }));
      if (!result.ok) return setError(result.error);
      setPalaces(result.palaces);
      setDraft(null);
      setConfirming(null);
      setNotice(done);
    });
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft) return;
    const places = parsePlaces(draft.places);
    const problem = palaceProblem(draft.name, places);
    if (problem) return setError(problem);
    run(
      () => savePalaceAction({ id: draft.id, name: draft.name, places }),
      `Saved ${draft.name.trim()}.`,
      "Your palace could not be saved. Your text is still here, so try again.",
    );
  };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <BackLink href="/remember/memory" label="Memory Drills" />
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Memory Palace</h1>
        <p className="text-sm text-muted-foreground">{info.blurb}</p>
      </header>
      <p className="rounded-xl border bg-muted p-3 text-sm">
        <span className="font-semibold">Technique: </span>
        {info.tip}
      </p>

      <p role="status" className="text-sm font-medium empty:hidden">{notice}</p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {walking ? (
        <PalaceWalk palace={walking} level={rounds.level} rounds={rounds} onClose={() => setWalking(null)} />
      ) : draft ? (
        <form onSubmit={submit} className="space-y-4 rounded-xl border bg-card p-4">
          <h2 ref={focusOnMount} tabIndex={-1} className="font-semibold outline-none">
            {draft.id ? "Edit palace" : "New palace"}
          </h2>
          <div className="space-y-2">
            <Label htmlFor="palace-name">Name</Label>
            <Input id="palace-name" className="h-11 text-base" placeholder="My flat" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="palace-places">
              Places along your route, one per line ({MIN_PLACES} to {MAX_PLACES})
            </Label>
            <Textarea
              id="palace-places"
              rows={8}
              className="text-base"
              placeholder={"Front door\nShoe rack\nSofa\nKitchen sink"}
              value={draft.places}
              onChange={(e) => setDraft({ ...draft, places: e.target.value })}
            />
            <p className="text-xs text-muted-foreground">{parsePlaces(draft.places).length} places so far.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" className="h-11" disabled={pending}>
              {pending ? "Saving…" : "Save palace"}
            </Button>
            <Button type="button" variant="ghost" className="h-11" onClick={() => open(null)} disabled={pending}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <section className="space-y-3">
          {palaces.length === 0 ? (
            <div className="space-y-2 rounded-xl border bg-card p-4">
              <p className="font-medium">You have no palace yet.</p>
              <p className="text-sm text-muted-foreground">
                Example, &quot;My flat&quot;: front door, shoe rack, sofa, kitchen sink, bed. Pick a route you could walk with your eyes closed.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {palaces.map((palace) => (
                <li key={palace.id} className="space-y-3 rounded-xl border bg-card p-4">
                  <div>
                    <h2 className="break-words font-semibold">{palace.name}</h2>
                    <p className="break-words text-sm text-muted-foreground">{palace.places.join(" → ")}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button className="h-11" onClick={() => { open(null); rounds.clear(); setWalking(palace); }}>
                      Train ({Math.min(palace.places.length, sizeFor("palace", rounds.level))} items)
                    </Button>
                    <Button variant="outline" className="h-11" onClick={() => open({ id: palace.id, name: palace.name, places: palace.places.join("\n") })}>
                      Edit
                    </Button>
                    <Button
                      variant={confirming === palace.id ? "destructive" : "ghost"}
                      className="h-auto min-h-11 whitespace-normal"
                      disabled={pending}
                      onClick={() =>
                        confirming === palace.id
                          ? run(() => deletePalaceAction(palace.id), `Deleted ${palace.name}.`, "The palace could not be deleted. Try again.")
                          : setConfirming(palace.id)
                      }
                      onBlur={() => setConfirming(null)}
                    >
                      {confirming === palace.id ? `Tap again to delete ${palace.name}` : "Delete"}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Button variant={palaces.length ? "outline" : "default"} className="h-11 w-full sm:w-auto" onClick={() => open({ id: null, name: "", places: "" })}>
            New palace
          </Button>
        </section>
      )}
    </div>
  );
}
