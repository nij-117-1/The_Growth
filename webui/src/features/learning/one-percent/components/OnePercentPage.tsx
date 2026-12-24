// src/features/learning/one-percent/components/OnePercentPage.tsx
/**
 * "How to Be 1%" entry point. Without a path open (no ?session=), the learner starts one with
 * the form and sees their saved paths. Submitting the form opens the coach conversation, which
 * already replies to the answers.
 */
"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { startOnePercentAction } from "../actions/one-percent";
import type { SessionList } from "../types";
import { OnePercentWorkspace } from "./OnePercentWorkspace";
import { StartForm } from "./StartForm";

const BASE_PATH = "/learning/how-to-be-1-percent";

interface OnePercentPageProps {
  initial: SessionList;
}

export function OnePercentPage({ initial }: OnePercentPageProps) {
  const router = useRouter();
  const sessionId = useSearchParams().get("session");

  if (sessionId) {
    return (
      <div className="mx-auto w-full max-w-7xl">
        <OnePercentWorkspace key={sessionId} sessionId={sessionId} onBackToList={() => router.push(BASE_PATH)} />
      </div>
    );
  }

  if (!initial.activeSubjectId) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <Card>
          <CardContent className="space-y-3 pt-6">
            <p className="text-sm">Choose a master subject first from the Learning page. Your paths are saved under it.</p>
            <Link href="/learning" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
              Go to Learning
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">How to Be 1%</h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Tell the coach the field you want to master. It explains what the most accomplished people in that field do,
          helps you build a plan, and lets you change the plan as you go.
        </p>
      </header>

      <section aria-labelledby="op-start" className="space-y-4">
        <h2 id="op-start" className="text-lg font-semibold">
          Start a new path
        </h2>
        <Card>
          <CardContent className="pt-6">
            <StartForm
              submitLabel="Start coaching"
              busyLabel="Coach is reading your answers"
              onSubmit={async (form) => {
                const session = await startOnePercentAction(form);
                router.push(`${BASE_PATH}?session=${encodeURIComponent(session.id)}`);
              }}
            />
          </CardContent>
        </Card>
      </section>

      {initial.sessions.length > 0 && (
        <section aria-labelledby="op-saved" className="space-y-3">
          <h2 id="op-saved" className="text-lg font-semibold">
            Your paths
          </h2>
          <ul className="space-y-2">
            {initial.sessions.map((session) => (
              <li key={session.id}>
                <Link
                  href={`${BASE_PATH}?session=${encodeURIComponent(session.id)}`}
                  className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{session.title}</span>
                    <span className="block text-xs text-muted-foreground">
                      Updated <time dateTime={session.updatedAt} suppressHydrationWarning>{new Date(session.updatedAt).toLocaleString()}</time>
                    </span>
                  </span>
                  {session.hasPlan && (
                    <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium">Plan saved</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
