/**
 * Lists the learner's knowledge maps and creates new ones: from a subject, or from something already
 * studied in Topic of the Day, How to Be 1%, or Explainer. Each map shows how many points are the
 * learner's and how many are still to explore, so the next map to work on is visible at a glance.
 */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Import, MapPinned, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VoiceInput } from "@/features/voice";
import { createMapFromSourceAction } from "../actions/import";
import { createMapAction, deleteMapAction } from "../actions/maps";
import { progressLabel, percentYours, sortRecentFirst } from "../lib/hub";
import { SUBJECT_MAX, type KnowledgeMapSummary } from "../types";
import { ConfirmDialog, type Confirmation } from "./ConfirmDialog";
import { ImportDialog } from "./ImportDialog";

const EXAMPLES = ["Photosynthesis", "How the internet works", "Personal finance"];

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { dateStyle: "medium", timeZone: "UTC" });
}

/**
 * A small, fixed picture of what a map is: one subject, branches you have written, and branches
 * still to explore (dashed). Decorative: the steps beside it say the same thing in words.
 */
function MapExample() {
  return (
    <svg viewBox="0 0 260 150" className="mx-auto h-auto w-full max-w-72" aria-hidden focusable="false">
      <g className="stroke-border" strokeWidth="1.5" fill="none">
        <path d="M86 75 C 62 75, 62 32, 40 32" />
        <path d="M86 75 C 62 75, 62 118, 40 118" strokeDasharray="4 3" />
        <path d="M174 75 C 198 75, 198 32, 220 32" />
        <path d="M174 75 C 198 75, 198 118, 220 118" strokeDasharray="4 3" />
      </g>
      <rect x="86" y="62" width="88" height="26" rx="13" className="fill-primary/15 stroke-primary" strokeWidth="1.5" />
      <text x="130" y="79" textAnchor="middle" className="fill-foreground text-[10px] font-semibold">
        Photosynthesis
      </text>
      <rect x="6" y="20" width="72" height="24" rx="12" className="fill-card stroke-primary" strokeWidth="1.5" />
      <text x="42" y="36" textAnchor="middle" className="fill-foreground text-[9px]">
        Light reactions
      </text>
      <rect x="6" y="106" width="72" height="24" rx="12" className="fill-card stroke-muted-foreground" strokeWidth="1.2" strokeDasharray="4 3" />
      <text x="42" y="122" textAnchor="middle" className="fill-muted-foreground text-[9px]">
        Calvin cycle
      </text>
      <rect x="184" y="20" width="72" height="24" rx="12" className="fill-card stroke-primary" strokeWidth="1.5" />
      <text x="220" y="36" textAnchor="middle" className="fill-foreground text-[9px]">
        Light energy
      </text>
      <rect x="184" y="106" width="72" height="24" rx="12" className="fill-card stroke-muted-foreground" strokeWidth="1.2" strokeDasharray="4 3" />
      <text x="220" y="122" textAnchor="middle" className="fill-muted-foreground text-[9px]">
        Sugar as fuel
      </text>
    </svg>
  );
}

export function KnowledgeMapListPage({ initialMaps }: { initialMaps: KnowledgeMapSummary[] }) {
  const router = useRouter();
  const [maps, setMaps] = useState(initialMaps);
  const [subject, setSubject] = useState("");
  const [filter, setFilter] = useState("");
  const [creating, startCreate] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ordered = useMemo(() => sortRecentFirst(maps), [maps]);
  const shown = ordered.filter((map) => map.subject.toLowerCase().includes(filter.trim().toLowerCase()));

  function create(event: FormEvent) {
    event.preventDefault();
    const name = subject.trim();
    if (!name) {
      setError("Give the map a subject.");
      document.getElementById("new-map-subject")?.focus();
      return;
    }
    setError(null);
    startCreate(async () => {
      try {
        const result = await createMapAction(name);
        if (result.ok) router.push(`/learn/knowledge-map/${result.data.id}`);
        else setError(result.error);
      } catch {
        setError("Could not reach the server. Your subject is still here.");
      }
    });
  }

  async function remove(map: KnowledgeMapSummary) {
    setDeletingId(map.id);
    setError(null);
    try {
      await deleteMapAction(map.id);
      setMaps((current) => current.filter((item) => item.id !== map.id));
      toast.success("Map deleted.");
    } catch {
      toast.error(`Could not delete “${map.subject}”.`);
    } finally {
      setDeletingId(null);
    }
  }

  const hasMaps = maps.length > 0;

  return (
    <div className="space-y-6">
      {/* With maps already, the new-map form is one compact row so the list comes first. */}
      <Card>
        <CardContent className={hasMaps ? "space-y-2 p-3 sm:p-4" : "space-y-3 p-4 sm:p-5"}>
          <form onSubmit={create} noValidate className="space-y-2">
            <Label htmlFor="new-map-subject" className={hasMaps ? "sr-only" : "text-sm font-semibold"}>
              New map subject
            </Label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <VoiceInput
                id="new-map-subject"
                value={subject}
                wrapperClassName="min-w-0 sm:flex-1"
                onChange={(event) => {
                  setSubject(event.target.value);
                  setError(null);
                }}
                placeholder="For example: Photosynthesis"
                maxLength={SUBJECT_MAX}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "new-map-error new-map-hint" : "new-map-hint"}
                className="h-11 sm:h-11 md:h-8"
                disabled={creating}
              />
              <Button type="submit" className="h-11 sm:h-11 gap-2 md:h-9" disabled={creating}>
                <Plus className="size-4" aria-hidden /> {creating ? "Creating…" : "New map"}
              </Button>
            </div>
          </form>
          {error && (
            <p id="new-map-error" role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <p id="new-map-hint" className={hasMaps ? "sr-only" : "text-xs text-muted-foreground"}>
            A map starts from one point. Add what you know, and it branches from there.
          </p>
          <Button type="button" variant="outline" className="h-11 sm:h-11 gap-2 md:h-9 max-md:h-11 max-md:w-full" disabled={creating} onClick={() => setImporting(true)}>
            <Import className="size-4" aria-hidden /> Start from something you studied
          </Button>
        </CardContent>
      </Card>

      <details className="rounded-lg border border-border p-4 text-sm">
        <summary className="min-h-6 max-md:-my-2.5 max-md:min-h-11 max-md:content-center cursor-pointer font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          When to use a map
        </summary>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
          <li>
            <Link href="/chat/agents?agent=builtin-explain" className="text-primary underline underline-offset-4">Explainer</Link> helps you understand one thing now.
          </li>
          <li>
            <Link href="/learn/how-to-be-1-percent" className="text-primary underline underline-offset-4">How to Be 1%</Link> tells you what to practise in a field.
          </li>
          <li>
            <Link href="/learn/topic-of-the-day" className="text-primary underline underline-offset-4">Topic of the Day</Link> gives you one small idea and task each day.
          </li>
          <li>A knowledge map connects them: how the pieces fit, what is in your own head, and where the gaps are.</li>
        </ul>
      </details>

      {maps.length === 0 ? (
        <section aria-labelledby="first-map-heading" className="grid items-center gap-6 rounded-xl border border-dashed border-border p-5 sm:grid-cols-2 sm:p-6">
          <div className="space-y-4">
            <div className="space-y-1">
              <h2 id="first-map-heading" className="text-base font-semibold">
                Your first map
              </h2>
              <p className="text-sm text-muted-foreground">Here is how one takes shape, using photosynthesis as the example.</p>
            </div>
            <ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
              <li>
                <span className="font-medium text-foreground">Name it.</span> One subject, such as the one above.
              </li>
              <li>
                <span className="font-medium text-foreground">Write what you know.</span> Add branches in your own words. Dashed branches are still to explore.
              </li>
              <li>
                <span className="font-medium text-foreground">Ask about the gaps.</span> Select points and ask the tutor about them together.
              </li>
            </ol>
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Or start with one of these:</p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLES.map((example) => (
                  <Button
                    key={example}
                    type="button"
                    variant="outline"
                    className="h-11 sm:h-11 md:h-9"
                    disabled={creating}
                    onClick={() => {
                      setSubject(example);
                      setError(null);
                      document.getElementById("new-map-subject")?.focus();
                    }}
                  >
                    {example}
                  </Button>
                ))}
              </div>
            </div>
          </div>
          <MapExample />
        </section>
      ) : (
        <div className="space-y-3">
          {maps.length > 6 && (
            <Input type="search" aria-label="Filter your maps" placeholder="Filter your maps…" value={filter} onChange={(event) => setFilter(event.target.value)} className="h-11 sm:h-11 sm:max-w-xs md:h-8" />
          )}
          {shown.length === 0 && (
            <p role="status" className="text-sm text-muted-foreground">No map matches.</p>
          )}
          <ul className="grid gap-3 sm:grid-cols-2">
            {shown.map((map) => {
              const share = percentYours(map);
              return (
                <li key={map.id}>
                  <Card className="transition-colors hover:ring-primary/40">
                    <CardContent className="flex items-center gap-3 p-4">
                      <Link href={`/learn/knowledge-map/${map.id}`} className="flex min-w-0 flex-1 items-start gap-3 rounded-md max-md:min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                        <MapPinned className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                        <span className="min-w-0 flex-1 space-y-1">
                          <span className="block truncate font-medium">{map.subject}</span>
                          <span className="block text-xs text-muted-foreground">{progressLabel(map)}</span>
                          <span role="img" aria-label={`${share}% of points are yours`} className="block h-1.5 w-full overflow-hidden rounded-full bg-muted">
                            <span className="block h-full rounded-full bg-primary" style={{ width: `${share}%` }} />
                          </span>
                          <span className="block text-xs text-muted-foreground">Updated {formatDate(map.updatedAt)}</span>
                        </span>
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-11 md:size-9"
                        aria-label={`Delete ${map.subject}`}
                        disabled={deletingId === map.id}
                        onClick={() =>
                          setConfirmation({
                            title: `Delete “${map.subject}”?`,
                            description: "The map, every point in it, and its chats are removed. This cannot be undone.",
                            action: "Delete map",
                            run: () => void remove(map),
                          })
                        }
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </Button>
                    </CardContent>
                  </Card>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <ConfirmDialog request={confirmation} onClose={() => setConfirmation(null)} />
      <ImportDialog
        open={importing}
        onOpenChange={setImporting}
        title="Start a map from your study"
        onPick={async (ref) => {
          const result = await createMapFromSourceAction(ref);
          if (!result.ok) return result.error;
          router.push(`/learn/knowledge-map/${result.data.id}`);
          return null;
        }}
      />
    </div>
  );
}
