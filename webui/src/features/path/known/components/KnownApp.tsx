"use client";
// Adopted design (design-lab, 2026-12-30). Differs on purpose: one screen instead of three tabs, so the one-page profile sits beside the work list and is always in view; the ideas ladder folds under the next step; profile editing is folded away under the preview; the first-run state shows a labelled example page.
/** "Get known": my work and next step on the left, my one page on the right. */
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PACKS, type PackId } from "../../types";
import { deleteEntryAction } from "../actions";
import { formatDay, nextIdea, sortEntries } from "../lib/known";
import { LADDERS, ONLINE_SAFETY, PACK_WARNINGS, type Idea } from "../lib/ladders";
import { TYPE_LABELS, type Entry, type EntryInput, type Profile } from "../types";
import { EntryDialog, type EntryDraft } from "./EntryDialog";
import { ProfilePanel } from "./ProfilePanel";

interface Props {
  path: { id: string; goal: string; field: string; pack: PackId };
  entries: Entry[];
  profile: Profile | null;
  today: string;
}

export function KnownApp({ path, entries: initialEntries, profile, today }: Props) {
  const [entries, setEntries] = useState(initialEntries);
  const [draft, setDraft] = useState<EntryDraft | null>(null);
  const [confirmId, setConfirmId] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const statusRef = useRef<HTMLParagraphElement>(null);
  // Kept here so typing survives a save or delete elsewhere on the page.
  const [about, setAbout] = useState({ name: profile?.name ?? "", about: profile?.about ?? "" });
  const [excluded, setExcluded] = useState<ReadonlySet<string>>(new Set());

  const ladder = LADDERS[path.pack];
  const next = nextIdea(ladder, entries);
  const nextStep = next ? ladder.indexOf(next) + 1 : 0;
  const sorted = sortEntries(entries);

  const add = (idea?: Idea) => {
    const values: EntryInput = {
      type: idea?.type ?? "project",
      title: idea?.title ?? "",
      date: today,
      link: "",
      note: "",
      ideaId: idea?.id ?? "",
    };
    setStatus("");
    setDraft({ values });
  };

  const edit = ({ id, type, title, date, link, note, ideaId }: Entry) => {
    setStatus("");
    setDraft({ id, values: { type, title, date, link, note, ideaId } });
  };

  const saved = (entry: Entry) => {
    setEntries((list) => [entry, ...list.filter((item) => item.id !== entry.id)]);
    setDraft(null);
    setStatus(`Saved “${entry.title}”. It is now on your one page.`);
  };

  const remove = (entry: Entry) => {
    setError("");
    setStatus("");
    startTransition(async () => {
      try {
        const result = await deleteEntryAction(entry.id, path.id);
        if (!result.ok) return setError(result.error);
        setEntries((list) => list.filter((item) => item.id !== entry.id));
        setStatus(`Deleted “${entry.title}”.`);
        statusRef.current?.focus();
      } catch {
        setError("Could not delete. Try again.");
      }
    });
  };

  return (
    <>
      <p className="text-sm">
        <span className="text-muted-foreground">Your path: </span>
        <span className="font-medium break-words">{path.goal}</span>{" "}
        <Link href="/path/map" className="inline-flex min-h-11 items-center underline underline-offset-4 lg:min-h-6">
          Change
        </Link>
      </p>

      <details className="rounded-xl border bg-muted/40 px-4 text-sm">
        <summary className="min-h-11 cursor-pointer py-3 font-medium">Before you share: protect yourself and others</summary>
        <ul className="list-disc space-y-2 pb-3 pl-5 text-muted-foreground">
          <li>{ONLINE_SAFETY}</li>
          <li>{PACK_WARNINGS[path.pack]}</li>
          <li>{PACKS[path.pack].safety}</li>
          <li>Good work shared honestly helps people find you. It cannot promise that you become well known.</li>
        </ul>
      </details>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="space-y-4">
          <section aria-labelledby="known-work" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="known-work" className="text-lg font-semibold">
                My work <span className="font-normal text-muted-foreground">({entries.length})</span>
              </h2>
              <Button className="h-11" onClick={() => add()}>
                <Plus aria-hidden="true" />
                Add your work
              </Button>
            </div>
            <p ref={statusRef} tabIndex={-1} role="status" className={status ? "text-muted-foreground" : "sr-only"}>
              {status}
            </p>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

            {sorted.length === 0 ? (
              <div className="space-y-2 rounded-xl border bg-card p-6">
                <p className="font-medium">Nothing here yet. Small things count.</p>
                <p className="text-muted-foreground">
                  For example: “Explained fractions at the parents’ evening” or “Ran 800 m at the club open day”.
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {sorted.map((entry) => (
                  <li key={entry.id} className="space-y-2 rounded-xl border bg-card p-4">
                    <div>
                      <h3 className="font-medium break-words">{entry.title}</h3>
                      <p className="text-muted-foreground">{TYPE_LABELS[entry.type]} · {formatDay(entry.date)}</p>
                    </div>
                    {entry.note && <p className="break-words whitespace-pre-wrap">{entry.note}</p>}
                    <div className="flex flex-wrap gap-2">
                      {entry.link && (
                        <Button asChild variant="outline" className="h-11 lg:h-9">
                          <a href={entry.link} target="_blank" rel="noopener noreferrer">
                            <ExternalLink aria-hidden="true" />
                            Open link
                            <span className="sr-only"> for {entry.title} (new tab)</span>
                          </a>
                        </Button>
                      )}
                      <Button variant="ghost" className="h-11 lg:h-9" aria-label={`Edit ${entry.title}`} onClick={() => edit(entry)}>
                        <Pencil aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        variant={confirmId === entry.id ? "destructive" : "ghost"}
                        className="h-auto min-h-11 max-w-full whitespace-normal break-all lg:min-h-9"
                        disabled={pending}
                        aria-label={confirmId === entry.id ? undefined : `Delete ${entry.title}`}
                        onClick={() => (confirmId === entry.id ? remove(entry) : setConfirmId(entry.id))}
                        onBlur={() => setConfirmId("")}
                      >
                        <Trash2 aria-hidden="true" />
                        {confirmId === entry.id ? `Tap again to delete “${entry.title}”` : "Delete"}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="known-next" className="space-y-2 rounded-xl border bg-card p-4">
            <h2 id="known-next" className="font-semibold">Your next step</h2>
            {next ? (
              <>
                <p className="text-muted-foreground">Step {nextStep} · {next.reach}</p>
                <p className="font-medium break-words">{next.title}</p>
                <p className="text-muted-foreground">{next.how}</p>
                <div className="flex flex-wrap gap-2">
                  <Button className="h-11" onClick={() => add(next)}>I did this</Button>
                </div>
              </>
            ) : (
              <p className="text-muted-foreground">You have done every idea on the list. Do one again, a little bigger.</p>
            )}
          </section>

          <details className="rounded-xl border bg-card p-4">
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold">
              All ideas, from small to big <span className="ml-2 font-normal text-muted-foreground">({ladder.length})</span>
            </summary>
            <div className="space-y-3 pt-2">
              <p className="text-muted-foreground">Start near the top. Skip any that do not fit you. When you have done one, add it.</p>
              <ol className="space-y-2">
                {ladder.map((idea, index) => {
                  const done = entries.some((entry) => entry.ideaId === idea.id);
                  return (
                    <li key={idea.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border p-3">
                      <div className="min-w-0 flex-1 basis-60 space-y-1">
                        <p className="text-muted-foreground">
                          Step {index + 1} · {idea.reach}
                          {done && <span className="font-medium text-foreground"> · ✓ Done</span>}
                          {next?.id === idea.id && <span className="font-medium text-foreground"> · Try this next</span>}
                        </p>
                        <h3 className="font-medium">{idea.title}</h3>
                        <p className="text-muted-foreground">{idea.how}</p>
                      </div>
                      <Button
                        variant={next?.id === idea.id ? "default" : "outline"}
                        className="h-11"
                        aria-label={`${done ? "Add again" : "I did this"}: ${idea.title}`}
                        onClick={() => add(idea)}
                      >
                        {done ? "Add again" : "I did this"}
                      </Button>
                    </li>
                  );
                })}
              </ol>
            </div>
          </details>

          <p className="text-muted-foreground">
            Proof of skills goes in your{" "}
            <Link href="/learn/milestones" className="inline-flex min-h-11 items-center underline underline-offset-4 lg:min-h-6">
              milestones and portfolio
            </Link>
            .
          </p>
        </div>

        <ProfilePanel
          path={path}
          entries={sorted}
          values={about}
          onValues={setAbout}
          excluded={excluded}
          onExcluded={setExcluded}
          today={today}
          onAdd={() => add()}
        />
      </div>

      {draft && <EntryDialog pathId={path.id} draft={draft} today={today} onClose={() => setDraft(null)} onSaved={saved} />}
    </>
  );
}
