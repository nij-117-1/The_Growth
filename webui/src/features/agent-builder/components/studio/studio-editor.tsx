// src/features/agent-builder/components/studio/studio-editor.tsx
/**
 * Editor for one library item. The left card edits the newest version and saves
 * it as a new one. The right card lists every version: view one read-only, or
 * restore it, which makes it the newest version again.
 */
// Adopted design (design-lab, 2026-12-30). Differs on purpose: each history row says which
// fields changed, the saved text can be copied (SKILL.md for a skill), and unsaved edits
// are named in the card so the Save button's state is not a guess.
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Copy, Eye, History, Loader2, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { VoiceInput } from "@/features/voice";
import { Label } from "@/components/ui/label";
import { useIsPhone } from "@/hooks/usePhoneViewport";
import { cn } from "@/lib/utils";
import {
  changedFields,
  latestVersion,
  saveSummary,
  studioExportText,
  type StudioBody,
  type StudioField,
  type StudioItem,
  type StudioKind,
  type StudioResult,
  type StudioVersion,
} from "../../lib/studio-config";
import { useUnsavedGuard } from "../../hooks/use-unsaved-guard";
import { TwoTapDeleteButton } from "../two-tap-delete-button";
import { useBackLayer } from "../use-back-layer";
import { StudioFieldInput } from "./studio-field";
import { PHONE_FLAT_CARD, revealOnPhone } from "./studio-phone";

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
  /** What the copy button produces: a prompt's text, or a skill as a SKILL.md file. */
  exportAs: StudioKind;
}

export function StudioEditor({ itemLabel, basePath, fields, item, actions, exportAs }: StudioEditorProps) {
  const router = useRouter();
  const current = latestVersion(item);
  // Copy always takes the saved version, never the unsaved edits, so the label says so.
  const copyLabel = exportAs === "skill" ? "Copy saved SKILL.md" : "Copy saved text";
  const [values, setValues] = useState<StudioBody>(current.body);
  const [note, setNote] = useState("");
  const [viewing, setViewing] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();
  // Phones show one of these at a time. From md up both are on screen.
  const [tab, setTab] = useState<"edit" | "history">("edit");
  const isPhone = useIsPhone();
  const versionLayer = useBackLayer(() => setViewing(null));

  function view(version: number) {
    if (isPhone) versionLayer.enter();
    setViewing(version);
  }

  const changed = fields.some((field) => values[field.key] !== current.body[field.key]);
  const viewed: StudioVersion | undefined = item.versions.find((entry) => entry.version === viewing);
  const label = itemLabel.toLowerCase();
  const [error, setError] = useState("");
  useUnsavedGuard(changed && !pending);

  function save() {
    setError("");
    startTransition(async () => {
      const result = await actions.save(item.id, values, note);
      if (result.ok) {
        toast.success(`Saved as version ${item.versions.length + 1}`);
        router.refresh();
      } else {
        setError(result.error);
      }
    });
  }

  function restore(version: StudioVersion) {
    // Restoring keeps every saved version, so only unsaved edits need a warning.
    if (changed && !window.confirm(`Restore version ${version.version}? Your unsaved changes will be lost.`)) return;
    startTransition(async () => {
      const result = await actions.restore(item.id, version.version);
      if (result.ok) {
        toast.success(`Version ${version.version} restored as a new version`);
        // Close first: going back after the refresh would bring the old page data back.
        versionLayer.leave(() => router.refresh());
      } else {
        toast.error(result.error);
      }
    });
  }

  async function copySaved() {
    try {
      await navigator.clipboard.writeText(studioExportText(exportAs, current.body));
      toast.success("Copied the saved version");
    } catch {
      toast.error("Could not copy here. Select the text in the field and copy it yourself.");
    }
  }

  function remove() {
    startTransition(async () => {
      await actions.remove(item.id);
      toast.success(`${itemLabel} deleted`);
      router.push(basePath);
    });
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="grid grid-cols-2 gap-1 rounded-lg border p-1 md:hidden" role="group" aria-label={`${itemLabel} sections`}>
        {(["edit", "history"] as const).map((key) => (
          <Button
            key={key}
            type="button"
            variant={tab === key ? "secondary" : "ghost"}
            className="h-11"
            aria-pressed={tab === key}
            onClick={() => {
              // Leaving the version being read: tapping History again, or going to Edit.
              if (viewed && (key === "edit" || tab === "history")) versionLayer.leave();
              setTab(key);
            }}
          >
            {key === "edit" ? "Edit" : `History (${item.versions.length})`}
          </Button>
        ))}
      </div>

      <div className={cn("min-w-0 space-y-6", tab === "history" && !viewed && "max-md:hidden")}>
        <Card className={cn(PHONE_FLAT_CARD, tab === "history" && "max-md:hidden")}>
          <CardHeader className="max-md:px-0">
            <CardTitle className="max-md:sr-only">Edit</CardTitle>
            <CardDescription>
              {changed && <span role="status" className="mr-1 font-medium text-foreground">Unsaved changes.</span>}
              {saveSummary(changed, item.versions.length + 1)}
            </CardDescription>
            <CardAction>
              <Button type="button" variant="outline" className="h-11 md:h-8" onClick={copySaved}>
                <Copy aria-hidden="true" />
                {copyLabel}
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="space-y-4 max-md:px-0">
            <form
              className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2"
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
              {error && <p role="alert" className="text-sm text-destructive md:col-span-2">{error}</p>}
              {/* On phones the wrapper dissolves so the save bar can stick to the bottom of the form. */}
              <div className="z-10 -mx-6 -mb-6 flex flex-col-reverse gap-2 border-t bg-card px-6 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] max-md:contents sm:flex-row sm:items-center sm:justify-between md:col-span-2 lg:sticky lg:bottom-0">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <TwoTapDeleteButton
                    label={`${current.body.name} and all its versions`}
                    busy={pending}
                    onConfirm={remove}
                    compact={!isPhone}
                    className="max-md:h-11 max-md:w-full max-md:text-destructive"
                  />
                  <span className="max-md:hidden">Delete {label}</span>
                </div>
                <div className="flex flex-col max-md:sticky max-md:bottom-0 max-md:z-10 max-md:border-t max-md:bg-background max-md:pt-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                  <Button type="submit" className="h-11 md:h-8" disabled={pending || !changed}>
                    {pending ? <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Save aria-hidden="true" />}
                    Save as new version
                  </Button>
                  <span role="status" className="sr-only">{pending ? "Saving" : ""}</span>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>

        {viewed && (
          <Card
            key={viewed.version}
            ref={revealOnPhone}
            className={cn("scroll-mt-20", PHONE_FLAT_CARD, tab === "edit" && "max-md:hidden")}
          >
            <CardHeader className="max-md:px-0">
              <CardTitle>Version {viewed.version} (read-only)</CardTitle>
              <CardDescription className="wrap-anywhere">
                {new Date(viewed.createdAt).toLocaleString()}
                {viewed.note && ` · ${viewed.note}`}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 max-md:px-0">
              {fields.map((field) => (
                <StudioFieldInput key={`${viewed.version}-${field.key}`} idPrefix="version" field={field} value={viewed.body[field.key] ?? ""} />
              ))}
              <div className="flex flex-wrap justify-end gap-2 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:border-t max-md:bg-background max-md:pt-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <Button variant="outline" className="h-11 md:h-8" onClick={() => versionLayer.leave()}>
                  Close
                </Button>
                <Button className="h-11 max-md:flex-1 md:h-8" disabled={pending} onClick={() => restore(viewed)}>
                  <RotateCcw aria-hidden="true" />
                  Restore this version
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <Card className={cn("h-fit", PHONE_FLAT_CARD, (tab === "edit" || viewed) && "max-md:hidden")}>
        <CardHeader className="max-md:px-0">
          <CardTitle className="flex items-center gap-2">
            <History className="size-4" aria-hidden="true" />
            Versions
          </CardTitle>
          <CardDescription>{item.versions.length} saved. Newest first.</CardDescription>
        </CardHeader>
        <CardContent className="max-md:px-0">
          <ul className="divide-y">
            {[...item.versions].reverse().map((version) => {
              const isCurrent = version.version === current.version;
              const previous = item.versions.find((entry) => entry.version === version.version - 1);
              const changes = previous ? changedFields(previous.body, version.body, fields) : [];
              return (
                <li key={version.version} className="space-y-2 py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-medium">
                      v{version.version}
                      {isCurrent && <Badge>Current</Badge>}
                    </span>
                    <span className="text-xs text-muted-foreground">{new Date(version.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="break-words text-xs text-muted-foreground">{version.note || "No note"}</p>
                  <p className="break-words text-xs text-muted-foreground">
                    {previous
                      ? changes.length > 0
                        ? `Changed: ${changes.join(", ")}`
                        : "No field text changed"
                      : "First version"}
                  </p>
                  <div className="flex gap-2">
                    <Button variant="outline" className="h-11 max-md:flex-1 md:h-8" onClick={() => view(version.version)}>
                      <Eye aria-hidden="true" />
                      View
                    </Button>
                    {!isCurrent && (
                      <Button variant="outline" className="h-11 max-md:flex-1 md:h-8" disabled={pending} onClick={() => restore(version)}>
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
