// src/features/learning/tutor/components/pages/PromptManagerPage.tsx
/**
 * Prompt template manager for the Adaptive Tutor. Lists stored prompt
 * templates, lets you create/update one, and delete others. Wired to the
 * tutor prompt CRUD Server Actions.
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
  TextCursorInput,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PromptSaveSchema, type PromptSaveValues } from "../../types";
import {
  deletePromptAction,
  duplicatePromptAction,
  getPromptAction,
  listPromptsAction,
  renamePromptAction,
  savePromptAction,
} from "../../actions/prompts";

const EMPTY_FORM: PromptSaveValues = { name: "", content: "" };

// On small screens the editor sits above the list, so bring it into view after a
// template loads. On desktop the editor is already beside the list.
const scrollEditorIntoView = () => {
  if (window.matchMedia("(max-width: 1023px)").matches) {
    document.getElementById("prompt-editor")?.scrollIntoView({ block: "start" });
  }
};

export function PromptManagerPage() {
  const [names, setNames] = useState<string[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [form, setForm] = useState<PromptSaveValues>(EMPTY_FORM);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState<
    "list" | "save" | "get" | "delete" | "duplicate" | null
  >(null);
  const [activeName, setActiveName] = useState<string | null>(null);
  // The stored template currently loaded into the form (null = new, unsaved draft).
  const [loadedName, setLoadedName] = useState<string | null>(null);

  const loadNames = useCallback(async () => {
    setPending("list");
    setListError(null);
    try {
      setNames(await listPromptsAction());
    } catch (error) {
      setListError(error instanceof Error ? error.message : "Failed to load prompts.");
    } finally {
      setPending(null);
    }
  }, []);

  useEffect(() => {
    // Initial prompt list load; the pending flag is intentional mount feedback.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadNames();
  }, [loadNames]);

  const handleLoad = async (name: string) => {
    setPending("get");
    setActiveName(name);
    setActionError(null);
    setSuccess(null);
    try {
      const prompt = await getPromptAction(name);
      setForm({ name: prompt.name, content: prompt.content });
      setLoadedName(prompt.name);
      setFieldError(null);
      scrollEditorIntoView();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Failed to load prompt.");
    } finally {
      setPending(null);
      setActiveName(null);
    }
  };

  // A loaded template whose name was changed is renamed in place (no copy left behind).
  const renameFrom =
    loadedName !== null && form.name.trim() !== "" && form.name.trim() !== loadedName
      ? loadedName
      : null;

  const handleSave = async () => {
    const parsed = PromptSaveSchema.safeParse(form);
    if (!parsed.success) {
      setFieldError(parsed.error.issues.map((issue) => issue.message).join(", "));
      return;
    }
    const targetName = parsed.data.name;
    if (renameFrom !== null) {
      if (names?.includes(targetName)) {
        setFieldError(`A template named "${targetName}" already exists. Choose another name.`);
        return;
      }
    } else if (targetName !== loadedName && names?.includes(targetName)) {
      // Creating under an existing name replaces that template, so ask first.
      // Re-saving the loaded template under its own name is an update and needs no prompt.
      if (!window.confirm(`A template named "${targetName}" already exists. Replace it?`)) return;
    }
    setFieldError(null);
    setActionError(null);
    setSuccess(null);
    setPending("save");
    try {
      const response =
        renameFrom !== null
          ? await renamePromptAction(renameFrom, parsed.data)
          : await savePromptAction(parsed.data);
      setSuccess(response.message);
      setLoadedName(targetName);
      await loadNames();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Failed to save prompt.");
    } finally {
      setPending(null);
    }
  };

  const handleRename = async (name: string) => {
    await handleLoad(name);
    document.getElementById("prompt-name")?.focus();
  };

  const handleDuplicate = async (name: string) => {
    setActionError(null);
    setSuccess(null);
    setPending("duplicate");
    setActiveName(name);
    try {
      const copy = await duplicatePromptAction(name);
      // Open the copy in the editor so it can be renamed or changed right away.
      setForm({ name: copy.name, content: copy.content });
      setLoadedName(copy.name);
      setFieldError(null);
      setSuccess(`Duplicated "${name}" as "${copy.name}".`);
      await loadNames();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Failed to duplicate prompt.");
    } finally {
      setPending(null);
      setActiveName(null);
    }
  };

  const handleDelete = async (name: string) => {
    if (!window.confirm(`Delete prompt template "${name}"?`)) return;
    setActionError(null);
    setSuccess(null);
    setPending("delete");
    setActiveName(name);
    try {
      await deletePromptAction(name);
      setSuccess(`Deleted prompt "${name}".`);
      setNames((current) => (current ? current.filter((n) => n !== name) : current));
      if (loadedName === name) {
        setForm(EMPTY_FORM);
        setLoadedName(null);
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Failed to delete prompt.");
    } finally {
      setPending(null);
      setActiveName(null);
    }
  };

  const handleNew = () => {
    setForm(EMPTY_FORM);
    setLoadedName(null);
    setFieldError(null);
    setActionError(null);
    setSuccess(null);
  };

  const hasDraft = loadedName !== null || form.name.trim() !== "" || form.content.trim() !== "";

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Prompt Templates</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Manage the persona system prompts stored by the Adaptive Tutor service. Create,
          edit, load, or delete templates.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <div
          id="prompt-editor"
          className="scroll-mt-20 min-w-0 space-y-4 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:self-start lg:overflow-y-auto"
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                {loadedName ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {loadedName ? `Editing "${loadedName}"` : "New Prompt"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="prompt-name" className="text-sm font-medium">
                  Name
                </Label>
                <Input
                  id="prompt-name"
                  className="h-11 bg-transparent sm:h-8"
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  placeholder="e.g. socratic_tutor"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prompt-content" className="text-sm font-medium">
                  Content
                </Label>
                <Textarea
                  id="prompt-content"
                  className="min-h-40 resize-none bg-transparent"
                  value={form.content}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, content: event.target.value }))
                  }
                  placeholder="The system prompt text…"
                />
              </div>
              {fieldError && (
                <p role="alert" className="text-xs text-destructive">{fieldError}</p>
              )}
              {actionError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{actionError}</span>
                </div>
              )}
              {success && (
                <p role="status" aria-live="polite" className="text-xs text-emerald-600 dark:text-emerald-400">{success}</p>
              )}
              <Button
                onClick={() => void handleSave()}
                disabled={pending !== null}
                className="h-11 w-full gap-2 sm:h-9"
              >
                {pending === "save" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving…
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    {renameFrom !== null
                      ? "Rename & Save"
                      : loadedName
                        ? "Update Prompt"
                        : "Create Prompt"}
                  </>
                )}
              </Button>
              {hasDraft && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleNew}
                  disabled={pending !== null}
                  className="h-11 w-full gap-2 sm:h-9"
                >
                  <Plus className="h-4 w-4" />
                  New prompt
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <BookOpenCheck className="h-4 w-4" />
                Saved Templates
              </CardTitle>
            </CardHeader>
            <CardContent>
              {pending === "list" && names === null ? (
                <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading prompts…
                </div>
              ) : listError ? (
                <div className="space-y-3 py-4">
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{listError}</span>
                  </div>
                  <Button variant="outline" className="h-11 sm:h-8" onClick={() => void loadNames()} disabled={pending !== null}>
                    Retry
                  </Button>
                </div>
              ) : names && names.length > 0 ? (
                <ul className="divide-y">
                  {names.map((name) => (
                    <li
                      key={name}
                      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3 first:pt-0 last:pb-0"
                    >
                      <span className="min-w-0 basis-full truncate font-mono text-sm sm:flex-1 sm:basis-0">{name}</span>
                      <div className="flex shrink-0 gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-11 max-sm:size-11 max-sm:px-0 sm:h-7"
                          onClick={() => void handleLoad(name)}
                          disabled={pending !== null}
                        >
                          {pending === "get" && activeName === name ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Pencil className="h-3.5 w-3.5" />
                          )}
                          <span className="max-sm:sr-only">Edit</span>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          aria-label={`Rename ${name}`}
                          className="h-11 max-sm:size-11 max-sm:px-0 sm:h-7"
                          onClick={() => void handleRename(name)}
                          disabled={pending !== null}
                        >
                          {pending === "get" && activeName === name ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <TextCursorInput className="h-3.5 w-3.5" />
                          )}
                          <span className="max-sm:sr-only">Rename</span>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-11 max-sm:size-11 max-sm:px-0 sm:h-7"
                          onClick={() => void handleDuplicate(name)}
                          disabled={pending !== null}
                        >
                          {pending === "duplicate" && activeName === name ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span className="max-sm:sr-only">Duplicate</span>
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          className="h-11 max-sm:size-11 max-sm:px-0 sm:h-7"
                          onClick={() => void handleDelete(name)}
                          disabled={pending !== null}
                        >
                          {pending === "delete" && activeName === name ? (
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
                  No prompt templates saved yet. Use the form to create one, for example a socratic_tutor persona.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
