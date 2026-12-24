// src/features/learning/knowledge-map/components/KnowledgeMapListPage.tsx
/**
 * Lists the learner's knowledge maps and creates new ones. Each map has its own subject.
 */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { MapPinned, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { VoiceInput } from "@/features/voice";
import { createMapAction, deleteMapAction } from "../actions/maps";
import type { KnowledgeMapSummary } from "../types";

interface Props {
  initialMaps: KnowledgeMapSummary[];
}

const EXAMPLES = ["Photosynthesis", "How the internet works", "Personal finance"];

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { dateStyle: "medium", timeZone: "UTC" });
}

export function KnowledgeMapListPage({ initialMaps }: Props) {
  const router = useRouter();
  const [maps, setMaps] = useState(initialMaps);
  const [subject, setSubject] = useState("");
  const [creating, startCreate] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function create(event: React.FormEvent) {
    event.preventDefault();
    const name = subject.trim();
    if (!name) return;
    setError(null);
    startCreate(async () => {
      try {
        const map = await createMapAction(name);
        router.push(`/learning/knowledge-map/${map.id}`);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Could not create the map.";
        setError(message);
        toast.error(message);
      }
    });
  }

  async function remove(map: KnowledgeMapSummary) {
    if (!window.confirm(`Delete "${map.subject}" and every node in it? This cannot be undone.`)) return;
    setDeletingId(map.id);
    setError(null);
    try {
      await deleteMapAction(map.id);
      setMaps((current) => current.filter((item) => item.id !== map.id));
      toast.success("Map deleted.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not delete the map.";
      setError(message);
      toast.error(message);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="p-4 sm:p-5">
          <form onSubmit={create} className="space-y-2">
            <Label htmlFor="new-map-subject" className="text-sm font-semibold">
              New map subject
            </Label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <VoiceInput
                id="new-map-subject"
                value={subject}
                wrapperClassName="min-w-0 sm:flex-1"
                onChange={(event) => setSubject(event.target.value)}
                placeholder="For example: Photosynthesis"
                maxLength={120}
                aria-describedby="new-map-hint"
                className="h-11 sm:h-9"
                disabled={creating}
              />
              <Button type="submit" className="h-11 gap-2 sm:h-9" disabled={creating || !subject.trim()}>
                <Plus className="h-4 w-4" /> {creating ? "Creating…" : "New map"}
              </Button>
            </div>
          </form>
          {error && (
            <p role="alert" className="mt-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <p id="new-map-hint" className="mt-2 text-xs text-muted-foreground">
            A map starts from one point. You add what you know, and it branches from there.
          </p>
        </CardContent>
      </Card>

      {maps.length === 0 ? (
        <div className="space-y-3 py-8 text-center">
          <p className="text-sm text-muted-foreground">No knowledge maps yet. Start with a topic, or try one of these:</p>
          <div className="flex flex-wrap justify-center gap-2">
            {EXAMPLES.map((example) => (
              <Button
                key={example}
                type="button"
                variant="outline"
                className="h-11 sm:h-9"
                disabled={creating}
                onClick={() => {
                  setSubject(example);
                  document.getElementById("new-map-subject")?.focus();
                }}
              >
                {example}
              </Button>
            ))}
          </div>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {maps.map((map) => (
            <li key={map.id}>
              <Card className="transition-colors hover:ring-primary/40">
                <CardContent className="flex items-center gap-3 p-4">
                  <Link
                    href={`/learning/knowledge-map/${map.id}`}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <MapPinned className="size-5 shrink-0 text-primary" aria-hidden />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{map.subject}</span>
                      <span className="text-xs text-muted-foreground">Updated {formatDate(map.updatedAt)}</span>
                    </span>
                  </Link>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-11 sm:size-9"
                    aria-label={`Delete ${map.subject}`}
                    disabled={deletingId === map.id}
                    onClick={() => void remove(map)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
