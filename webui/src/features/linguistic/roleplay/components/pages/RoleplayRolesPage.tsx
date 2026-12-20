// src/features/linguistic/roleplay/components/pages/RoleplayRolesPage.tsx
/**
 * Role manager for the Roleplay Module. Lists stored personas and lets you
 * create, edit, load, or delete them. Wired to the roleplay persona CRUD
 * Server Actions (create → POST, update → PATCH, delete → 204).
 */
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, BookOpenCheck, Loader2, Pencil, Plus, Save, Sparkles, Trash2, UserCog } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VoiceTextarea } from "@/features/voice";
import { RoleSaveSchema, type RoleSaveValues } from "../../types";
import {
  createRoleplayRoleAction,
  deleteRoleplayRoleAction,
  generateRoleplayRoleAction,
  getRoleplayRoleAction,
  listRoleplayRolesAction,
  updateRoleplayRoleAction,
} from "../../actions/roles";

const EMPTY_FORM: RoleSaveValues = { name: "", prompt: "" };

/**
 * Storage key for a persona name. Mirrors `roleKey` in lib/roles-store.ts (server-only), so the
 * list (which holds keys) and the form (which holds the typed name) can be compared.
 */
const keyOf = (name: string) => name.toLowerCase().replace(/ /g, "_");

export function RoleplayRolesPage() {
  const [names, setNames] = useState<string[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [form, setForm] = useState<RoleSaveValues>(EMPTY_FORM);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState<"list" | "save" | "get" | "delete" | "generate" | null>(null);
  const [activeName, setActiveName] = useState<string | null>(null);
  const [idea, setIdea] = useState("");
  const [isAiDraft, setIsAiDraft] = useState(false);

  const isEditing = form.name !== "" && (names ?? []).includes(keyOf(form.name));
  const hasFormContent = form.name !== "" || form.prompt !== "" || idea !== "";

  const handleNew = () => {
    setForm(EMPTY_FORM);
    setIsAiDraft(false);
    setFieldError(null);
    setActionError(null);
    setSuccess(null);
    setIdea("");
  };

  const handleGenerate = async () => {
    if (form.prompt.trim() && !window.confirm("Replace the name and prompt in the form with an AI draft?")) {
      return;
    }
    setPending("generate");
    setActionError(null);
    setFieldError(null);
    setSuccess(null);
    try {
      const draft = await generateRoleplayRoleAction({ idea: idea.trim() });
      setForm({ name: draft.name, prompt: draft.prompt });
      setIsAiDraft(true);
      setSuccess(
        (names ?? []).includes(keyOf(draft.name))
          ? `AI draft ready. A persona named "${draft.name}" already exists, so saving will update it.`
          : "AI draft ready. Review it, then create the persona.",
      );
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not generate a persona. Please try again.");
    } finally {
      setPending(null);
    }
  };

  const loadNames = useCallback(async () => {
    setPending("list");
    setListError(null);
    try {
      setNames(await listRoleplayRolesAction());
    } catch (error) {
      setListError(error instanceof Error ? error.message : "Failed to load roles.");
    } finally {
      setPending(null);
    }
  }, []);

  useEffect(() => {
    // Initial role list load; the pending flag is intentional mount feedback.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadNames();
  }, [loadNames]);

  const handleLoad = async (name: string) => {
    setPending("get");
    setActiveName(name);
    setActionError(null);
    setSuccess(null);
    try {
      const role = await getRoleplayRoleAction(name);
      setForm({ name: role.name, prompt: role.prompt });
      setIsAiDraft(false);
      setFieldError(null);
      // On phones the form sits above the list, so bring the loaded persona into view.
      if (window.matchMedia("(max-width: 1023.98px)").matches) {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        document.getElementById("role-name")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Failed to load role.");
    } finally {
      setPending(null);
      setActiveName(null);
    }
  };

  const handleSave = async () => {
    const parsed = RoleSaveSchema.safeParse(form);
    if (!parsed.success) {
      setFieldError(parsed.error.issues.map((issue) => issue.message).join(", "));
      return;
    }
    setFieldError(null);
    setActionError(null);
    setSuccess(null);
    setPending("save");
    try {
      if ((names ?? []).includes(keyOf(parsed.data.name))) {
        await updateRoleplayRoleAction(parsed.data.name, {
          prompt: parsed.data.prompt,
        });
        setSuccess(`Updated persona "${parsed.data.name}".`);
      } else {
        const role = await createRoleplayRoleAction(parsed.data);
        setSuccess(`Created persona "${role.name}".`);
      }
      setIsAiDraft(false);
      await loadNames();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Failed to save role.");
    } finally {
      setPending(null);
    }
  };

  const handleDelete = async (name: string) => {
    if (!window.confirm(`Delete roleplay persona "${name}"?`)) return;
    setActionError(null);
    setSuccess(null);
    setPending("delete");
    setActiveName(name);
    try {
      await deleteRoleplayRoleAction(name);
      setSuccess(`Deleted persona "${name}".`);
      setNames((current) => (current ? current.filter((n) => n !== name) : current));
      if (keyOf(form.name) === name) setForm(EMPTY_FORM);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Failed to delete role.");
    } finally {
      setPending(null);
      setActiveName(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <header className="space-y-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2 h-11 gap-2 md:h-8">
          <Link href="/linguistic/roleplay">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Roleplay Chat
          </Link>
        </Button>
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Management page</p>
          <h1 className="text-2xl font-bold tracking-tight">Manage Roleplay Personas</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            A persona is the instruction that tells the AI how to play a character. Save personas here, then load one
            into Roleplay Chat. Editing or deleting a persona does not change chats that already started.
          </p>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4 lg:sticky lg:top-6 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-2 text-base">
                <span className="flex min-w-0 items-center gap-2">
                  {isEditing ? <Pencil className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  <span className="truncate">{isEditing ? `Editing "${form.name}"` : "New Persona"}</span>
                </span>
                {hasFormContent && (
                  <Button variant="ghost" size="sm" className="h-11 shrink-0 md:h-8" onClick={handleNew} disabled={pending !== null}>
                    New persona
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3 rounded-lg border border-border bg-muted/40 p-3">
                <div className="space-y-1.5">
                  <Label htmlFor="role-idea" className="text-sm font-medium">
                    Idea for AI (optional)
                  </Label>
                  <Input
                    id="role-idea"
                    className="bg-transparent h-11 md:h-8"
                    value={idea}
                    onChange={(event) => setIdea(event.target.value)}
                    placeholder="e.g. a sleepy night-shift pharmacist"
                    disabled={pending !== null}
                  />
                  <p className="text-xs text-muted-foreground">
                    Leave it empty for a random character. The AI fills the form below; you review it before saving.
                    Your idea and the names of your saved personas are sent to the AI model.
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="h-11 w-full gap-2 md:h-8"
                  onClick={() => void handleGenerate()}
                  disabled={pending !== null}
                >
                  {pending === "generate" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generating…
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Generate with AI
                    </>
                  )}
                </Button>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="role-name" className="text-sm font-medium">
                  Name
                </Label>
                <Input
                  id="role-name"
                  className="bg-transparent h-11 md:h-8"
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  placeholder="e.g. grumpy_waiter"
                  readOnly={isEditing}
                  aria-describedby="role-name-hint"
                />
                <p id="role-name-hint" className="text-xs text-muted-foreground">
                  {isEditing
                    ? "Names cannot be changed. To rename, create a new persona and delete this one."
                    : "Names are not case-sensitive, and spaces are saved as underscores."}
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="role-prompt" className="text-sm font-medium">
                  Prompt
                  {isAiDraft && (
                    <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
                      AI draft, review before saving
                    </span>
                  )}
                </Label>
                <VoiceTextarea
                  id="role-prompt"
                  className="min-h-40 resize-none bg-transparent"
                  value={form.prompt}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, prompt: event.target.value }))
                  }
                  placeholder="The persona system prompt, e.g. 'You are a grumpy Parisian waiter.'"
                  aria-describedby="role-prompt-hint"
                />
                <p id="role-prompt-hint" className="text-xs text-muted-foreground">
                  Written in second person (&quot;You are…&quot;). It is sent to the AI with every chat turn.
                </p>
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
                <p role="status" className="text-xs text-emerald-600 dark:text-emerald-400">{success}</p>
              )}
              <Button
                onClick={() => void handleSave()}
                disabled={pending !== null}
                className="h-11 w-full gap-2 md:h-8"
              >
                {pending === "save" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving…
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    {isEditing ? "Update Persona" : "Create Persona"}
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <BookOpenCheck className="h-4 w-4" />
                Saved Personas
              </CardTitle>
            </CardHeader>
            <CardContent>
              {pending === "list" && names === null ? (
                <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading roles…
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
                  <Button variant="outline" className="h-11 md:h-8" onClick={() => void loadNames()} disabled={pending !== null}>
                    Retry
                  </Button>
                </div>
              ) : names && names.length > 0 ? (
                <ul className="divide-y">
                  {names.map((name) => (
                    <li
                      key={name}
                      className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <UserCog className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <span className="min-w-0 truncate font-mono text-sm">{name}</span>
                      </span>
                      <div className="flex shrink-0 gap-2">
                        <Button
                          variant="outline"
                          size="sm" className="h-11 sm:h-8 max-sm:size-11 max-sm:px-0"
                          aria-label={`Edit ${name}`}
                          title="Edit"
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
                          variant="destructive"
                          size="sm" className="h-11 sm:h-8 max-sm:size-11 max-sm:px-0"
                          aria-label={`Delete ${name}`}
                          title="Delete"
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
                <div className="flex flex-col items-center gap-2 py-8 text-center">
                  <UserCog className="h-8 w-8 text-muted-foreground/50" aria-hidden="true" />
                  <p className="text-sm font-medium">No personas saved yet</p>
                  <p className="max-w-sm text-sm text-muted-foreground">
                    Write a persona in the form, or let the AI draft one, then save it. Saved personas can be loaded into Roleplay Chat.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
