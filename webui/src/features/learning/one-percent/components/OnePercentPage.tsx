// src/features/learning/one-percent/components/OnePercentPage.tsx
// Adopted design (design-lab, 2026-12-30). Differs on purpose: a two-column start on desktop (how a path works, or saved paths, beside the form); the shared PageHeader; a guided progress strip on each path.
/**
 * "How to Be 1%" entry point. Without a path open (no ?session=), the learner starts one with
 * the form and sees their saved paths. Submitting the form opens the coach conversation, which
 * already replies to the answers.
 */
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Trash2, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/features/common/components/page-header";
import { cn } from "@/lib/utils";
import { deleteOnePercentSessionAction, startOnePercentAction } from "../actions/one-percent";
import type { SessionList } from "../types";
import { OnePercentWorkspace } from "./OnePercentWorkspace";
import { PathGuide } from "./PathGuide";
import { StartForm } from "./StartForm";

const BASE_PATH = "/learn/how-to-be-1-percent";
const DESCRIPTION =
  "Practise the way the best in your field do. A coach turns what they do into a 4-week plan and one 20 to 30 minute action for today, and you change it as you go.";

interface OnePercentPageProps {
  initial: SessionList;
}

export function OnePercentPage({ initial }: OnePercentPageProps) {
  const router = useRouter();
  const params = useSearchParams();
  const sessionId = params.get("session");
  // A ?field= link (for example from a knowledge map) opens the start form filled in.
  const linkedField = params.get("field")?.slice(0, 200);
  const [adding, setAdding] = useState(Boolean(linkedField));

  if (sessionId) {
    return (
      <div className="mx-auto w-full max-w-7xl">
        <OnePercentWorkspace key={sessionId} sessionId={sessionId} onBackToList={() => {
            setAdding(false);
            router.push(BASE_PATH);
            router.refresh();
          }} />
      </div>
    );
  }

  if (!initial.activeSubjectId) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-8 max-md:space-y-5">
        <Header />
        <Card>
          <CardContent className="space-y-3 pt-0">
            <p className="text-sm">Choose a master subject first from the Learn page. Your paths are saved under it.</p>
            <Link href="/learn" className="max-md:inline-flex max-md:min-h-11 max-md:items-center text-sm font-medium text-primary underline-offset-4 hover:underline">
              Go to Learning
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const showingList = initial.sessions.length > 0 && !adding;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 max-md:space-y-5">
      <Header />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start">
        {/* On phones a new learner reaches the form first; the guide follows it as reference. */}
        <div className={cn("min-w-0", initial.sessions.length === 0 && "max-lg:order-last")}>
          {initial.sessions.length > 0 ? (
            <SavedPaths key={initial.activeSubjectId} sessions={initial.sessions} />
          ) : (
            <PathGuide />
          )}
        </div>

        <section aria-labelledby="op-start" className="min-w-0 space-y-4">
          <h2 id="op-start" className="text-lg font-semibold">
            Start a new path
          </h2>
          {!showingList ? (
            <Card className="max-md:overflow-visible">
              <CardContent className="pt-0">
                <StartForm
                  key={initial.activeSubjectId}
                  initial={{ field: linkedField ?? initial.activeSubjectName ?? "" }}
                  submitLabel="Start coaching"
                  busyLabel="Coach is reading your answers"
                  onCancel={initial.sessions.length > 0 ? () => setAdding(false) : undefined}
                  onSubmit={async (form) => {
                    const result = await startOnePercentAction(form);
                    if (!result.ok) return result.error;
                    router.push(`${BASE_PATH}?session=${encodeURIComponent(result.data.id)}`);
                    return null;
                  }}
                />
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3 rounded-xl border border-dashed border-border p-4">
              <p className="text-sm text-muted-foreground">
                Each path has its own coach chat, plan and daily check-in. Start one for another skill or goal.
              </p>
              <Button variant="outline" onClick={() => setAdding(true)} className="min-h-11 max-md:w-full">
                <Plus aria-hidden />
                New path
              </Button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Header() {
  return <PageHeader icon={Trophy} title="How to Be 1%" description={DESCRIPTION} />;
}

function SavedPaths({ sessions }: { sessions: SessionList["sessions"] }) {
  const router = useRouter();
  const [armed, setArmed] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function remove(id: string) {
    setDeleting(id);
    setError(null);
    try {
      const result = await deleteOnePercentSessionAction(id);
      if (result.ok) router.refresh();
      else setError(result.error);
    } catch {
      setError("Could not reach the server. Nothing was deleted.");
    }
    setDeleting(null);
    setArmed(null);
  }

  return (
    <section aria-labelledby="op-saved" className="space-y-3">
      <h2 id="op-saved" className="text-lg font-semibold">
        Continue your path
      </h2>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <ul className="space-y-2">
        {sessions.map((session) => (
          <li key={session.id} className="flex flex-wrap items-center gap-2">
            <Link
              href={`${BASE_PATH}?session=${encodeURIComponent(session.id)}`}
              className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="min-w-0">
                <span className="block truncate font-medium">{session.title}</span>
                <span className="block text-xs text-muted-foreground">
                  Updated{" "}
                  <time dateTime={session.updatedAt} suppressHydrationWarning>
                    {new Date(session.updatedAt).toLocaleDateString()}
                  </time>
                </span>
              </span>
              {session.hasPlan && (
                <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium">Plan saved</span>
              )}
            </Link>
            {armed === session.id ? (
              <>
                <Button variant="destructive" disabled={deleting !== null} onClick={() => void remove(session.id)} className="min-h-11 max-md:h-auto max-md:w-full max-md:py-2 max-md:break-words max-md:whitespace-normal">
                  {deleting === session.id ? "Deleting…" : `Delete “${session.title.slice(0, 30)}” and its plan`}
                </Button>
                <Button variant="ghost" disabled={deleting !== null} onClick={() => setArmed(null)} className="min-h-11 max-md:w-full">
                  Cancel
                </Button>
              </>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Delete ${session.title}`}
                onClick={() => setArmed(session.id)}
                className="min-h-11 min-w-11"
              >
                <Trash2 aria-hidden />
              </Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
