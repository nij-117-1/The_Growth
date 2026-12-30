/**
 * Persona manager for Roleplay Chat: write or AI-draft a character, save it, edit it, delete it,
 * or go straight to practising with it.
 */
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, MessageCircle, Pencil, Save, Sparkles, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VoiceTextarea } from "@/features/voice";
import { cn } from "@/lib/utils";
import {
  createRoleplayRoleAction,
  deleteRoleplayRoleAction,
  generateRoleplayRoleAction,
  listRoleplayRolesAction,
  updateRoleplayRoleAction,
} from "../../actions/roles";
import { characterFrom, freeName, goalFrom, HINT_MAX, PERSONA_MAX, ROLE_NAME_MAX, roleKey, roleLabel } from "../../lib/scene";
import { RoleSaveSchema, type RoleRecord, type RoleSaveValues } from "../../types";

const EMPTY_FORM: RoleSaveValues = { name: "", prompt: "" };
const UNREACHABLE = "Could not reach the server. Please try again.";
/** One-tap ideas for the empty list. Each one asks the AI to draft a persona; nothing is saved until the learner does. */
const EXAMPLE_IDEAS = ["a strict job interviewer", "a chatty neighbour"] as const;

type FieldErrors = Partial<Record<keyof RoleSaveValues, string>>;

export function RoleplayRolesPage() {
  const [roles, setRoles] = useState<RoleRecord[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [form, setForm] = useState<RoleSaveValues>(EMPTY_FORM);
  /** Key of the persona being edited, or null for a new one. */
  const [editing, setEditing] = useState<string | null>(null);
  /** Form contents before an AI draft replaced them. */
  const [beforeDraft, setBeforeDraft] = useState<RoleSaveValues | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState<"save" | "delete" | "generate" | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [idea, setIdea] = useState("");
  /** Phones show one panel at a time. Null until the learner picks one. */
  const [view, setView] = useState<"list" | "form" | null>(null);
  // With nothing saved yet, a phone starts on the form.
  const panel = view ?? (roles?.length === 0 ? "form" : "list");

  const saved = editing ? roles?.find((role) => roleKey(role.name) === editing) : undefined;
  const dirty = saved ? form.prompt !== saved.prompt : form.name !== "" || form.prompt !== "";
  const busy = pending !== null;

  const loadRoles = useCallback(async () => {
    const result = await listRoleplayRolesAction().catch(() => null);
    if (result?.ok) {
      setRoles(result.data);
      setListError(null);
    } else {
      setListError(result?.error ?? UNREACHABLE);
    }
  }, []);

  useEffect(() => {
    // State is set after the request resolves, not during the effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadRoles();
  }, [loadRoles]);

  const clearMessages = () => {
    setFieldErrors({});
    setActionError(null);
    setSuccess(null);
  };

  /** Puts another persona (or a blank one) in the form, after a warning about unsaved text. */
  const open = (role: RoleRecord | null) => {
    if (dirty && !window.confirm("Discard the unsaved changes in the form?")) return;
    clearMessages();
    setBeforeDraft(null);
    setIdea("");
    setEditing(role ? roleKey(role.name) : null);
    setForm(role ? { name: role.name, prompt: role.prompt } : EMPTY_FORM);
    setView("form");
    if (window.matchMedia("(max-width: 1023.98px)").matches) {
      // Next frame: on phones the form is not displayed until the panel has switched.
      window.requestAnimationFrame(() => document.getElementById("role-form")?.scrollIntoView({ block: "start" }));
    }
  };

  const generate = async (wanted: string = idea) => {
    clearMessages();
    setView("form");
    setPending("generate");
    try {
      const result = await generateRoleplayRoleAction({ idea: wanted.trim() });
      if (!result.ok) return setActionError(result.error);
      const taken = (roles ?? []).map((role) => roleKey(role.name));
      setBeforeDraft(form);
      // An existing persona keeps its name; a new one gets a name that is still free.
      setForm({ name: editing ? form.name : freeName(result.data.name, taken), prompt: result.data.prompt });
      setSuccess("AI draft ready. Review it, then save.");
    } catch {
      setActionError(UNREACHABLE);
    } finally {
      setPending(null);
    }
  };

  const save = async () => {
    clearMessages();
    const parsed = RoleSaveSchema.safeParse(form);
    if (!parsed.success) {
      const errors: FieldErrors = {};
      for (const issue of parsed.error.issues) errors[issue.path[0] as keyof RoleSaveValues] ??= issue.message;
      setFieldErrors(errors);
      document.getElementById(errors.name ? "role-name" : "role-prompt")?.focus();
      return;
    }
    setView("form"); // stay here when the first save makes the list non-empty
    setPending("save");
    try {
      const result = editing
        ? await updateRoleplayRoleAction(editing, { prompt: parsed.data.prompt })
        : await createRoleplayRoleAction(parsed.data);
      if (!result.ok) return setActionError(result.error);
      await loadRoles();
      setEditing(roleKey(result.data.name));
      setForm(result.data);
      setBeforeDraft(null);
      setSuccess(`Saved “${roleLabel(result.data.name)}”.`);
    } catch {
      setActionError(UNREACHABLE);
    } finally {
      setPending(null);
    }
  };

  const remove = async (role: RoleRecord) => {
    const key = roleKey(role.name);
    if (confirming !== key) return setConfirming(key);
    clearMessages();
    setView("list");
    setPending("delete");
    try {
      const result = await deleteRoleplayRoleAction(role.name);
      if (!result.ok) return setActionError(result.error);
      setRoles((current) => current?.filter((item) => roleKey(item.name) !== key) ?? current);
      if (editing === key) {
        setEditing(null);
        setForm(EMPTY_FORM);
      }
      setSuccess(`Deleted “${roleLabel(role.name)}”.`);
    } catch {
      setActionError(UNREACHABLE);
    } finally {
      setPending(null);
      setConfirming(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 lg:space-y-6">
      {/* Phones: the back link is an icon beside the title. */}
      <header className="space-y-1 max-md:grid max-md:grid-cols-[auto_minmax(0,1fr)] max-md:items-center">
        <Button asChild variant="ghost" size="sm" className="-ml-2 h-11 gap-2 max-md:size-11 max-md:px-0 md:h-8">
          <Link href="/linguistic/roleplay">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="max-md:sr-only">Back to Roleplay Chat</span>
          </Link>
        </Button>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">My roleplay personas</h1>
        <p className="max-w-2xl text-sm text-muted-foreground max-md:col-span-2">
          Save the characters you want to practise with again, such as your landlord or a job interviewer.
          Chats that already started keep their text.
        </p>
      </header>

      <div role="group" aria-label="Show" className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 md:hidden">
        {(
          [
            ["list", `Saved${roles?.length ? ` (${roles.length})` : ""}`],
            ["form", editing ? "Edit persona" : "New persona"],
          ] as const
        ).map(([key, text]) => (
          <button
            key={key}
            type="button"
            aria-pressed={panel === key}
            onClick={() => setView(key)}
            className={cn(
              "min-h-11 rounded-md px-2 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
              panel === key ? "bg-background text-foreground shadow-sm" : "text-muted-foreground",
            )}
          >
            {text}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <Card
          id="role-form"
          className={cn(
            "min-w-0 scroll-mt-20 max-md:scroll-mt-36 max-md:overflow-visible max-md:bg-transparent max-md:py-0 max-md:ring-0 lg:self-start",
            panel !== "form" && "max-md:hidden",
          )}
        >
          {/* On phones the switch above already says "New persona". */}
          <CardHeader className={cn("max-md:px-0", editing === null && !dirty && "max-md:hidden")}>
            <CardTitle className="flex items-center justify-between gap-2 text-base">
              <span className="min-w-0 truncate">{editing ? `Edit “${roleLabel(form.name)}”` : "New persona"}</span>
              {(editing !== null || dirty) && (
                <Button type="button" variant="ghost" size="sm" className="h-11 shrink-0 md:h-8" onClick={() => open(null)} disabled={busy}>
                  Start new
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 max-md:px-0">
            <form
              className="space-y-2 rounded-lg border border-border bg-muted/40 p-3"
              onSubmit={(event) => {
                event.preventDefault();
                if (!busy) void generate();
              }}
            >
              <Label htmlFor="role-idea" className="text-sm font-medium">Let AI write it (optional)</Label>
              <Input
                id="role-idea"
                className="h-11 bg-transparent md:h-8"
                value={idea}
                maxLength={HINT_MAX}
                onChange={(event) => setIdea(event.target.value)}
                placeholder="e.g. a sleepy night-shift pharmacist"
                disabled={busy}
                aria-describedby="role-idea-hint"
              />
              <p id="role-idea-hint" className="text-xs text-muted-foreground">
                Your idea and the names of your personas are sent to the AI model.
              </p>
              <Button type="submit" variant="outline" className="h-11 w-full md:h-8" disabled={busy}>
                {pending === "generate" ? <Loader2 className="motion-safe:animate-spin" aria-hidden /> : <Sparkles aria-hidden />}
                {pending === "generate" ? "Writing…" : "Draft with AI"}
              </Button>
              {roles?.length === 0 && (
                <div className="space-y-1.5 pt-1">
                  <p className="text-xs text-muted-foreground">Or try an example idea:</p>
                  <div className="flex flex-wrap gap-2">
                    {EXAMPLE_IDEAS.map((example) => (
                      <Button
                        key={example}
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-11 md:h-8"
                        disabled={busy}
                        onClick={() => {
                          setIdea(example);
                          void generate(example);
                        }}
                      >
                        <Sparkles aria-hidden />
                        Draft with AI: {example}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
              {beforeDraft && (beforeDraft.name || beforeDraft.prompt) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-11 w-full md:h-8"
                  disabled={busy}
                  onClick={() => {
                    setForm(beforeDraft);
                    setBeforeDraft(null);
                    setSuccess(null);
                  }}
                >
                  <Undo2 aria-hidden />
                  Bring back my text
                </Button>
              )}
            </form>

            <form
              className="space-y-4"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                if (!busy) void save();
              }}
            >
              <div className="space-y-1.5">
                <Label htmlFor="role-name" className="text-sm font-medium">Name</Label>
                <Input
                  id="role-name"
                  className="h-11 bg-transparent read-only:text-muted-foreground max-md:scroll-mb-24 md:h-8"
                  value={form.name}
                  maxLength={ROLE_NAME_MAX}
                  readOnly={editing !== null}
                  disabled={busy}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  placeholder="e.g. My landlord"
                  aria-invalid={!!fieldErrors.name}
                  aria-describedby="role-name-message"
                />
                <p
                  id="role-name-message"
                  role={fieldErrors.name ? "alert" : undefined}
                  className={fieldErrors.name ? "text-xs text-destructive" : "text-xs text-muted-foreground"}
                >
                  {fieldErrors.name ?? (editing ? "A saved name cannot change." : "Not case-sensitive.")}
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="role-prompt" className="text-sm font-medium">Who is this character?</Label>
                <VoiceTextarea
                  id="role-prompt"
                  className="max-h-96 min-h-40 resize-y bg-transparent max-md:scroll-mb-24"
                  value={form.prompt}
                  maxLength={PERSONA_MAX}
                  disabled={busy}
                  onChange={(event) => setForm((current) => ({ ...current, prompt: event.target.value }))}
                  placeholder={"You are my landlord. You are friendly but careful with money.\nGoal for the learner: ask for the heating to be repaired."}
                  aria-invalid={!!fieldErrors.prompt}
                  aria-describedby="role-prompt-message"
                />
                <p
                  id="role-prompt-message"
                  role={fieldErrors.prompt ? "alert" : undefined}
                  className={fieldErrors.prompt ? "text-xs text-destructive" : "text-xs text-muted-foreground"}
                >
                  {fieldErrors.prompt ??
                    "Start with “You are…”. Add a line “Goal for the learner: …” to see your goal in the chat."}
                </p>
              </div>
              <div className="space-y-4 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:space-y-2 max-md:bg-background/95 max-md:pt-2 max-md:pb-[max(0.5rem,env(safe-area-inset-bottom))] max-md:backdrop-blur">
                {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}
                {success && <p role="status" className="text-sm text-success">{success}</p>}
                <Button type="submit" className="h-11 w-full max-md:h-12 max-md:text-base md:h-8" disabled={busy || (saved !== undefined && !dirty)}>
                  {pending === "save" ? <Loader2 className="motion-safe:animate-spin" aria-hidden /> : <Save aria-hidden />}
                  {pending === "save" ? "Saving…" : editing ? "Save changes" : "Save persona"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className={cn("min-w-0 lg:self-start", panel !== "list" && "max-md:hidden")}>
          <CardHeader className="max-md:hidden">
            <CardTitle className="text-base">Saved personas{roles?.length ? ` (${roles.length})` : ""}</CardTitle>
          </CardHeader>
          <CardContent>
            {/* Delete results, which on phones would otherwise sit in the hidden form. */}
            {(actionError || success) && (
              <div className="mb-3 md:hidden">
                {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}
                {success && <p role="status" className="text-sm text-success">{success}</p>}
              </div>
            )}
            {listError && (
              <div className="mb-3 space-y-2">
                <p role="alert" className="text-sm text-destructive">{listError}</p>
                <Button type="button" variant="outline" className="h-11 md:h-8" onClick={() => void loadRoles()}>Retry</Button>
              </div>
            )}
            {roles === null ? (
              !listError && <p role="status" className="py-6 text-sm text-muted-foreground">Loading your personas…</p>
            ) : roles.length === 0 ? (
              <div className="space-y-2 py-6 text-center">
                <p className="text-sm font-medium">No personas saved yet</p>
                <p className="mx-auto max-w-sm text-sm text-muted-foreground">
                  Pick an idea and the AI drafts a character you can edit. Nothing is saved until you save it.
                </p>
                <Button type="button" variant="ghost" className="h-11 md:hidden" onClick={() => setView("form")}>
                  Write my own
                </Button>
              </div>
            ) : (
              <ul className="divide-y">
                {roles.map((role) => {
                  const key = roleKey(role.name);
                  const label = roleLabel(role.name);
                  return (
                    <li key={key} className="space-y-2 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <p dir="auto" className="break-words text-sm font-medium">{label}</p>
                        {goalFrom(role.prompt) && (
                          <p dir="auto" className="break-words text-xs text-muted-foreground">Goal: {goalFrom(role.prompt)}</p>
                        )}
                        <p dir="auto" className="line-clamp-2 break-words text-sm text-muted-foreground">{characterFrom(role.prompt)}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button asChild size="sm" className="h-11 md:h-8">
                          <Link href={`/linguistic/roleplay?persona=${encodeURIComponent(key)}`} aria-label={`Practise with ${label}`}>
                            <MessageCircle aria-hidden />
                            Practise
                          </Link>
                        </Button>
                        <Button type="button" variant="outline" size="sm" className="h-11 md:h-8" aria-label={`Edit ${label}`} onClick={() => open(role)} disabled={busy}>
                          <Pencil aria-hidden />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant={confirming === key ? "destructive" : "ghost"}
                          size="sm"
                          className="ml-auto h-11 md:h-8"
                          aria-label={confirming === key ? `Confirm: delete ${label}` : `Delete ${label}`}
                          onClick={() => void remove(role)}
                          onBlur={() => setConfirming((current) => (current === key ? null : current))}
                          disabled={busy}
                        >
                          <Trash2 aria-hidden />
                          {confirming === key ? "Delete for good?" : "Delete"}
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
