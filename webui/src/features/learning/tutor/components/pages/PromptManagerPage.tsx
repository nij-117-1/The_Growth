// src/features/learning/tutor/components/pages/PromptManagerPage.tsx
/**
 * Persona template library for the Adaptive Tutor: create, edit (changing the
 * name renames), duplicate, and delete. Unsaved edits are never dropped silently.
 */
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  BookOpenCheck,
  Copy,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { PromptSaveSchema, type PromptResponse, type PromptSaveValues } from "../../types";
import { STARTER_PERSONAS } from "../../lib/personas";
import {
  deletePromptAction,
  duplicatePromptAction,
  getAllPromptsAction,
  renamePromptAction,
  savePromptAction,
} from "../../actions/prompts";

const EMPTY_FORM: PromptSaveValues = { name: "", content: "" };

// Keeps unsaved editor text while the user is on the other tab. Only written in the
// browser (from an effect), so it is never shared between server requests.
let editorDraft: { form: PromptSaveValues; baseline: PromptSaveValues; loadedName: string | null } | null = null;

// On small screens the editor is above (tablet) or swapped with (phone) the list, so bring it
// into view after a template loads. On desktop the editor is already beside the list.
const scrollEditorIntoView = () => {
  if (window.matchMedia("(max-width: 1023px)").matches) {
    // Next frame: on phones the editor is only shown after the view switches.
    requestAnimationFrame(() =>
      document.getElementById("prompt-editor")?.scrollIntoView({ block: "start" }),
    );
  }
};

type FieldErrors = Partial<Record<keyof PromptSaveValues, string>>;

export function PromptManagerPage() {
  const [prompts, setPrompts] = useState<PromptResponse[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [form, setForm] = useState<PromptSaveValues>(() => editorDraft?.form ?? EMPTY_FORM);
  // What the form held when it was last loaded or saved, to detect unsaved edits.
  const [baseline, setBaseline] = useState<PromptSaveValues>(() => editorDraft?.baseline ?? EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState<"save" | "delete" | "duplicate" | null>(null);
  const [activeName, setActiveName] = useState<string | null>(null);
  // The stored template currently loaded into the form (null = new, unsaved draft).
  const [loadedName, setLoadedName] = useState<string | null>(() => editorDraft?.loadedName ?? null);

  // Phones show the saved list or the editor, one at a time.
  const [phoneView, setPhoneView] = useState<"list" | "editor">(() =>
    editorDraft && (editorDraft.form.name || editorDraft.form.content) ? "editor" : "list",
  );

  useEffect(() => {
    editorDraft = { form, baseline, loadedName };
  }, [form, baseline, loadedName]);

  const load = useCallback(async () => {
    setListError(null);
    try {
      const result = await getAllPromptsAction();
      if (result.ok) setPrompts(result.data);
      else setListError(result.error);
    } catch {
      setListError("The templates could not be loaded.");
    }
  }, []);

  useEffect(() => {
    // Initial list load; the null list is the intended loading feedback.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const isDirty = form.name !== baseline.name || form.content !== baseline.content;
  const confirmDiscard = () => !isDirty || window.confirm("Discard your unsaved changes?");

  const openInEditor = (next: PromptSaveValues, storedName: string | null) => {
    setForm(next);
    setBaseline(next);
    setLoadedName(storedName);
    setFieldErrors({});
  };

  const clearMessages = () => {
    setActionError(null);
    setSuccess(null);
  };

  const handleEdit = (prompt: PromptResponse) => {
    if (!confirmDiscard()) return;
    clearMessages();
    openInEditor({ name: prompt.name, content: prompt.content }, prompt.name);
    setPhoneView("editor");
    scrollEditorIntoView();
  };

  const handleStarter = (name: string, content: string) => {
    if (!confirmDiscard()) return;
    clearMessages();
    openInEditor(EMPTY_FORM, null);
    setForm({ name, content });
    scrollEditorIntoView();
  };

  // A loaded template whose name was changed is renamed in place (no copy left behind).
  const renameFrom =
    loadedName !== null && form.name.trim() !== "" && form.name.trim() !== loadedName
      ? loadedName
      : null;

  const exists = (name: string) => prompts?.some((prompt) => prompt.name === name) ?? false;

  /** Runs one library change and reports failures. */
  const mutate = async (kind: "save" | "delete" | "duplicate", name: string | null, task: () => Promise<void>) => {
    clearMessages();
    setPending(kind);
    setActiveName(name);
    try {
      await task();
      await load();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setPending(null);
      setActiveName(null);
    }
  };

  const handleSave = () => {
    const parsed = PromptSaveSchema.safeParse(form);
    if (!parsed.success) {
      const errors: FieldErrors = {};
      for (const issue of parsed.error.issues) errors[issue.path[0] as keyof PromptSaveValues] ??= issue.message;
      setFieldErrors(errors);
      document.getElementById(errors.name ? "prompt-name" : "prompt-content")?.focus();
      return;
    }
    const target = parsed.data.name;
    if (renameFrom !== null && exists(target)) {
      setFieldErrors({ name: `A template named "${target}" already exists. Choose another name.` });
      return;
    }
    // Templates are shared, so replacing an existing one asks first.
    if (renameFrom === null && target !== loadedName && exists(target)) {
      if (!window.confirm(`A template named "${target}" already exists. Replace it?`)) return;
    }
    setFieldErrors({});
    void mutate("save", target, async () => {
      const result =
        renameFrom !== null
          ? await renamePromptAction(renameFrom, parsed.data)
          : await savePromptAction(parsed.data);
      if (!result.ok) throw new Error(result.error);
      openInEditor({ name: result.data.name, content: result.data.content }, result.data.name);
      setSuccess(`Saved "${result.data.name}". Pick it under More options in the tutor.`);
    });
  };

  const handleDuplicate = (name: string) => {
    if (!confirmDiscard()) return;
    void mutate("duplicate", name, async () => {
      const result = await duplicatePromptAction(name);
      if (!result.ok) throw new Error(result.error);
      // Open the copy in the editor so it can be renamed or changed right away.
      openInEditor({ name: result.data.name, content: result.data.content }, result.data.name);
      setPhoneView("editor");
      setSuccess(`Duplicated "${name}" as "${result.data.name}".`);
    });
  };

  const handleDelete = (name: string) => {
    if (!window.confirm(`Delete template "${name}"? Templates are shared, so it is removed for everyone.`)) return;
    void mutate("delete", name, async () => {
      const result = await deletePromptAction(name);
      if (!result.ok) throw new Error(result.error);
      setSuccess(`Deleted "${name}".`);
      if (loadedName === name) openInEditor(EMPTY_FORM, null);
    });
  };

  const handleNew = () => {
    if (!confirmDiscard()) return;
    clearMessages();
    openInEditor(EMPTY_FORM, null);
  };

  const hasDraft = loadedName !== null || form.name.trim() !== "" || form.content.trim() !== "";

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 max-md:space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl max-md:text-xl font-bold tracking-tight">Prompt Templates</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Save the teaching styles you like and reuse them in the Adaptive Tutor. Templates are
          shared with everyone who uses this app.
        </p>
      </header>

      <div role="group" aria-label="Show templates or editor" className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 md:hidden">
        {(["list", "editor"] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={phoneView === option}
            onClick={() => setPhoneView(option)}
            className={cn(
              "min-h-11 rounded-md text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              phoneView === option ? "bg-background text-foreground shadow-sm" : "text-muted-foreground",
            )}
          >
            {option === "list"
              ? `Saved${prompts ? ` (${prompts.length})` : ""}`
              : loadedName
                ? "Edit template"
                : "New template"}
          </button>
        ))}
      </div>

      {/* Delete results are reported in the editor, which phones hide while the list is open. */}
      {phoneView === "list" && (actionError || success) && (
        <p role={actionError ? "alert" : "status"} className={cn("text-sm md:hidden", actionError ? "text-destructive" : "text-success")}>
          {actionError ?? success}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <div
          id="prompt-editor"
          className={cn("scroll-mt-20 min-w-0 space-y-4 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:self-start lg:overflow-y-auto", phoneView !== "editor" && "max-md:hidden")}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                {loadedName ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {loadedName ? `Editing "${loadedName}"` : "New template"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form
                noValidate
                className="space-y-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (pending === null) handleSave();
                }}
              >
                <div className="space-y-1.5">
                  <Label htmlFor="prompt-name" className="text-sm font-medium">
                    Name
                  </Label>
                  <Input
                    id="prompt-name"
                    className="h-11 sm:h-11 bg-transparent md:h-8"
                    value={form.name}
                    maxLength={200}
                    aria-invalid={!!fieldErrors.name}
                    aria-describedby="prompt-name-help"
                    onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                    placeholder="e.g. socratic_tutor"
                  />
                  <p id="prompt-name-help" role={fieldErrors.name ? "alert" : undefined} className={fieldErrors.name ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
                    {fieldErrors.name ?? "Letters, numbers, dashes, dots and underscores. No spaces."}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prompt-content" className="text-sm font-medium">
                    How the tutor should teach
                  </Label>
                  <Textarea
                    id="prompt-content"
                    className="max-h-[40dvh] min-h-40 resize-y bg-transparent"
                    value={form.content}
                    aria-invalid={!!fieldErrors.content}
                    aria-describedby={fieldErrors.content ? "prompt-content-error" : undefined}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, content: event.target.value }))
                    }
                    placeholder="e.g. You are a patient tutor who…"
                  />
                  {fieldErrors.content && (
                    <p id="prompt-content-error" role="alert" className="text-xs text-destructive">{fieldErrors.content}</p>
                  )}
                </div>
                {actionError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{actionError}</span>
                  </div>
                )}
                <p role="status" className="text-xs text-success empty:hidden">{success}</p>
                <Button type="submit" disabled={pending !== null} className="h-11 sm:h-11 w-full gap-2 md:h-9">
                  {pending === "save" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving…
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      {renameFrom !== null
                        ? "Rename and save"
                        : loadedName
                          ? "Save changes"
                          : "Create template"}
                    </>
                  )}
                </Button>
                {hasDraft && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleNew}
                    disabled={pending !== null}
                    className="h-11 sm:h-11 w-full gap-2 md:h-9"
                  >
                    <Plus className="h-4 w-4" />
                    New template
                  </Button>
                )}
              </form>
              {!loadedName && (
                <div className="mt-4 space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Start from an example</p>
                  <div className="flex flex-wrap gap-2">
                    {STARTER_PERSONAS.map((starter) => (
                      <Button
                        key={starter.name}
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-11 sm:h-11 md:h-7"
                        onClick={() => handleStarter(starter.name, starter.content)}
                      >
                        {starter.label}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className={cn("min-w-0", phoneView !== "list" && "max-md:hidden")}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <BookOpenCheck className="h-4 w-4" />
                Saved Templates
              </CardTitle>
            </CardHeader>
            <CardContent>
              {listError ? (
                <div className="space-y-3 py-4">
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{listError}</span>
                  </div>
                  <Button variant="outline" className="h-11 sm:h-11 md:h-8" onClick={() => void load()}>
                    Retry
                  </Button>
                </div>
              ) : prompts === null ? (
                <div role="status" className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading templates…
                </div>
              ) : prompts.length > 0 ? (
                <ul className="divide-y">
                  {prompts.map((prompt) => (
                    <li
                      key={prompt.name}
                      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
                        <p className="truncate font-mono text-sm">{prompt.name}</p>
                        <p className="line-clamp-2 break-words text-xs text-muted-foreground">{prompt.content}</p>
                      </div>
                      <div className="flex shrink-0 gap-2 max-sm:w-full">
                        <Button
                          variant="outline"
                          size="sm"
                          aria-label={`Edit ${prompt.name}`}
                          className="h-11 sm:h-11 max-sm:size-11 max-sm:px-0 md:h-7"
                          onClick={() => handleEdit(prompt)}
                          disabled={pending !== null}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span className="max-sm:sr-only">Edit</span>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          aria-label={`Duplicate ${prompt.name}`}
                          className="h-11 sm:h-11 max-sm:size-11 max-sm:px-0 md:h-7"
                          onClick={() => handleDuplicate(prompt.name)}
                          disabled={pending !== null}
                        >
                          {pending === "duplicate" && activeName === prompt.name ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span className="max-sm:sr-only">Duplicate</span>
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          aria-label={`Delete ${prompt.name}`}
                          className="h-11 sm:h-11 max-sm:ml-auto max-sm:size-11 max-sm:px-0 md:h-7"
                          onClick={() => handleDelete(prompt.name)}
                          disabled={pending !== null}
                        >
                          {pending === "delete" && activeName === prompt.name ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                          <span className="max-sm:sr-only">Delete</span>
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No saved templates yet. Start from an example, or write your own.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
