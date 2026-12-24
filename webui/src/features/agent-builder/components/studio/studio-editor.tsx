// src/features/agent-builder/components/studio/studio-editor.tsx
/**
 * Editor for one library item. The left card edits the newest version and saves
 * it as a new one. The right card lists every version: view one read-only, or
 * restore it, which makes it the newest version again.
 */
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye, History, Loader2, RotateCcw, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { VoiceInput } from "@/features/voice";
import { Label } from "@/components/ui/label";
import {
  latestVersion,
  type StudioBody,
  type StudioField,
  type StudioItem,
  type StudioResult,
  type StudioVersion,
} from "../../lib/studio-config";
import { StudioFieldInput } from "./studio-field";

export interface StudioActions {
  save: (id: string, body: StudioBody, note: string) => Promise<StudioResult>;
  restore: (id: string, version: number) => Promise<StudioResult>;
  remove: (id: string) => Promise<void>;
}

interface StudioEditorProps {
  itemLabel: string;
  basePath: string;
  fields: StudioField[];
  item: StudioItem;
  actions: StudioActions;
}

export function StudioEditor({ itemLabel, basePath, fields, item, actions }: StudioEditorProps) {
  const router = useRouter();
  const current = latestVersion(item);
  const [values, setValues] = useState<StudioBody>(current.body);
  const [note, setNote] = useState("");
  const [viewing, setViewing] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();

  const changed = fields.some((field) => values[field.key] !== current.body[field.key]);
  const viewed: StudioVersion | undefined = item.versions.find((entry) => entry.version === viewing);
  const label = itemLabel.toLowerCase();

  function save() {
    startTransition(async () => {
      const result = await actions.save(item.id, values, note);
      if (result.ok) {
        toast.success(`Saved as version ${item.versions.length + 1}`);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function restore(version: StudioVersion) {
    if (!window.confirm(`Restore version ${version.version}? It becomes the newest version. Nothing is deleted.`)) return;
    startTransition(async () => {
      const result = await actions.restore(item.id, version.version);
      if (result.ok) {
        toast.success(`Version ${version.version} restored as a new version`);
        setViewing(null);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function remove() {
    if (!window.confirm(`Delete this ${label} and all its versions? This cannot be undone.`)) return;
    startTransition(async () => {
      await actions.remove(item.id);
      toast.success(`${itemLabel} deleted`);
      router.push(basePath);
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="min-w-0 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Edit</CardTitle>
            <CardDescription>
              Saving adds version {item.versions.length + 1}. Earlier versions stay in the history.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              className="grid gap-4 md:grid-cols-2"
              onSubmit={(event) => {
                event.preventDefault();
                save();
              }}
            >
              {fields.map((field) => (
                <StudioFieldInput
                  key={field.key}
                  field={field}
                  value={values[field.key] ?? ""}
                  disabled={pending}
                  onChange={(value) => setValues((state) => ({ ...state, [field.key]: value }))}
                />
              ))}
              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="studio-note">What changed? (optional)</Label>
                <VoiceInput
                  id="studio-note"
                  className="h-11 text-base md:h-8 md:text-sm"
                  value={note}
                  maxLength={200}
                  placeholder="Shorter answers, add refund rule"
                  disabled={pending}
                  onChange={(event) => setNote(event.target.value)}
                />
              </div>
              <div className="lg:sticky lg:bottom-0 z-10 -mx-6 -mb-6 flex flex-col-reverse gap-2 border-t bg-card px-6 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-between md:col-span-2">
                <Button
                  type="button"
                  variant="ghost"
                  className="h-11 justify-start text-destructive hover:bg-destructive/10 hover:text-destructive md:h-8 sm:justify-center"
                  disabled={pending}
                  onClick={remove}
                  aria-label={`Delete this ${label} and all its versions`}
                >
                  <Trash2 aria-hidden="true" />
                  Delete {label}
                </Button>
                <Button type="submit" className="h-11 md:h-8" disabled={pending || !changed}>
                  {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Save aria-hidden="true" />}
                  Save as new version
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {viewed && (
          <Card>
            <CardHeader>
              <CardTitle>Version {viewed.version} (read-only)</CardTitle>
              <CardDescription>
                {new Date(viewed.createdAt).toLocaleString()}
                {viewed.note && ` · ${viewed.note}`}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {fields.map((field) => (
                <StudioFieldInput key={field.key} field={field} value={viewed.body[field.key] ?? ""} />
              ))}
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="outline" className="h-11 md:h-8" onClick={() => setViewing(null)}>
                  Close
                </Button>
                <Button className="h-11 md:h-8" disabled={pending} onClick={() => restore(viewed)}>
                  <RotateCcw aria-hidden="true" />
                  Restore this version
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <Card className="h-fit">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="size-4" aria-hidden="true" />
            Versions
          </CardTitle>
          <CardDescription>{item.versions.length} saved. Newest first.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {[...item.versions].reverse().map((version) => {
              const isCurrent = version.version === current.version;
              return (
                <li key={version.version} className="space-y-2 py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-medium">
                      v{version.version}
                      {isCurrent && <Badge>Current</Badge>}
                    </span>
                    <span className="text-xs text-muted-foreground">{new Date(version.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{version.note || "No note"}</p>
                  <div className="flex gap-2">
                    <Button variant="outline" className="h-11 md:h-8" onClick={() => setViewing(version.version)}>
                      <Eye aria-hidden="true" />
                      View
                    </Button>
                    {!isCurrent && (
                      <Button variant="outline" className="h-11 md:h-8" disabled={pending} onClick={() => restore(version)}>
                        <RotateCcw aria-hidden="true" />
                        Restore
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
