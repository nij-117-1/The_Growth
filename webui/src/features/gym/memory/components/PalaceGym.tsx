"use client";
// Adopted design (design-lab, 2026-12-30). Differs on purpose: the empty state offers a one-tap starter route ("My flat") that opens the form pre-filled, so the first palace is two taps away; each route is shown as numbered stops, not an arrow line; each palace keeps and shows its last walk; the level and walk size sit in the header; the technique box collapses once the person has palaces; the form shows a live count of places and what is still needed.
/** Your palaces: create, edit, delete and walk them. */
import { useState, useTransition } from "react";
import { Route } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/features/common/components/states";
import { deletePalaceAction, savePalaceAction, type PalaceResult } from "../actions";
import { EXERCISES } from "../lib/exercises";
import { sizeFor } from "../lib/levels";
import { EXAMPLE_PALACE, lastLine, MAX_PALACES, MAX_PLACES, MIN_PLACES, palaceProblem, parsePlaces, routeHint, type Palace } from "../lib/palace";
import { PalaceWalk } from "./PalaceWalk";
import { BackLink, focusOnMount, useRounds } from "./shared";

interface Draft {
  id: string | null;
  name: string;
  places: string;
}

/** The stops in order, numbered, so the route reads at a glance on a phone. */
function RouteStops({ places }: { places: readonly string[] }) {
  return (
    <ol aria-label="Stops in order" className="flex flex-wrap gap-1.5">
      {places.map((place, i) => (
        <li key={i} className="flex max-w-full min-w-0 items-center gap-1.5 rounded-full border bg-background px-2.5 py-1 text-sm">
          <span aria-hidden="true" className="tabular-nums text-xs font-semibold text-muted-foreground">
            {i + 1}
          </span>
          <span className="min-w-0 break-words">{place}</span>
        </li>
      ))}
    </ol>
  );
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
  const [techniqueOpen] = useState(initial.length === 0);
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

  const draftPlaces = draft ? parsePlaces(draft.places) : [];
  const atLimit = palaces.length >= MAX_PALACES;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <BackLink href="/remember/memory" label="Memory Drills" />
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">Memory Palace</h1>
          <p className="text-sm text-muted-foreground">{info.blurb}</p>
        </div>
        <p className="rounded-full border bg-card px-3 py-1 text-sm font-medium tabular-nums">
          Level {rounds.level} · walks up to {sizeFor("palace", rounds.level)} items
        </p>
      </header>

      <details open={techniqueOpen} className="rounded-xl border bg-muted p-3 text-sm">
        <summary className="inline-flex min-h-11 cursor-pointer items-center rounded font-semibold focus-visible:ring-2 focus-visible:ring-ring">
          How the technique works
        </summary>
        <p>{info.tip}</p>
      </details>

      <p role="status" className="text-sm font-medium empty:hidden">{notice}</p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {walking ? (
        <PalaceWalk
          palace={walking}
          level={rounds.level}
          rounds={rounds}
          onClose={() => setWalking(null)}
          onEdit={() => {
            rounds.clear();
            open({ id: walking.id, name: walking.name, places: walking.places.join("\n") });
            setWalking(null);
          }}
          onSaved={setPalaces}
        />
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
              aria-describedby="palace-hint"
              placeholder={EXAMPLE_PALACE.places.join("\n")}
              value={draft.places}
              onChange={(e) => setDraft({ ...draft, places: e.target.value })}
            />
            <p id="palace-hint" className="text-xs text-muted-foreground">
              {routeHint(draftPlaces)}
            </p>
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
      ) : palaces.length === 0 ? (
        <EmptyState
          icon={Route}
          title="You have no palace yet"
          action={
            <>
              <Button className="h-11" onClick={() => open({ id: null, name: EXAMPLE_PALACE.name, places: EXAMPLE_PALACE.places.join("\n") })}>
                Start with &quot;{EXAMPLE_PALACE.name}&quot;
              </Button>
              <Button variant="outline" className="h-11" onClick={() => open({ id: null, name: "", places: "" })}>
                Start from scratch
              </Button>
            </>
          }
        >
          <p>A palace is a route you know well, such as the way through your flat. Place one item at each stop, then walk it back.</p>
          <div className="mt-3 flex justify-center">
            <RouteStops places={EXAMPLE_PALACE.places} />
          </div>
        </EmptyState>
      ) : (
        <section className="space-y-3" aria-labelledby="palaces-heading">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="palaces-heading" className="text-sm font-semibold text-muted-foreground">
              Your palaces ({palaces.length} of {MAX_PALACES})
            </h2>
            <Button className="h-11" onClick={() => open({ id: null, name: "", places: "" })} disabled={atLimit} title={atLimit ? `You can keep up to ${MAX_PALACES} palaces. Delete one first.` : undefined}>
              New palace
            </Button>
          </div>
          <ul className="space-y-3">
            {palaces.map((palace) => (
              <li key={palace.id} className="space-y-3 rounded-xl border bg-card p-4">
                <div className="min-w-0 space-y-1">
                  <h3 className="break-words font-semibold">{palace.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {palace.places.length} stops · {lastLine(palace.last)}
                  </p>
                </div>
                <RouteStops places={palace.places} />
                <div className="flex flex-wrap gap-2">
                  <Button className="h-11" onClick={() => { open(null); rounds.clear(); setWalking(palace); }}>
                    Train · {Math.min(palace.places.length, sizeFor("palace", rounds.level))} items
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
        </section>
      )}
    </div>
  );
}
