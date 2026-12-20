"use client";

// src/features/linguistic/language-profiles/components/LanguageProfilesManager.tsx
/**
 * Manage language profiles. Each profile is a native and target language pair. The active profile
 * is used by every language tool, so the user sets languages once here.
 * Ported from the React Native LanguageProfilesScreen. Delete has an undo window (sonner toast).
 */
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { VoiceInput } from "@/features/voice";
import { Label } from "@/components/ui/label";
import {
  activateLanguageProfileAction,
  removeLanguageProfileAction,
  saveLanguageProfileAction,
} from "../actions";
import { describePair, getActiveProfile, PROFILE_TEXT_MAX, validateProfile } from "../lib/profiles";
import type { LanguageProfile, LanguageProfilesState } from "../types";
import { LanguageField } from "./LanguageField";

interface ProfileDraft {
  id: string | null;
  name: string;
  nativeLanguage: string;
  targetLanguage: string;
}

const EMPTY_DRAFT: ProfileDraft = { id: null, name: "", nativeLanguage: "", targetLanguage: "" };
const UNDO_MS = 6000;

/**
 * "manage": the settings page. "choose": the gate on /linguistic. Picking a pair there refreshes
 * the page, which then shows the tools.
 */
export type LanguageProfilesMode = "manage" | "choose";

export function LanguageProfilesManager({
  initialState,
  mode = "manage",
}: {
  initialState: LanguageProfilesState;
  mode?: LanguageProfilesMode;
}) {
  const router = useRouter();
  const choosing = mode === "choose";
  const [state, setState] = useState<LanguageProfilesState>(initialState);
  const [draft, setDraft] = useState<ProfileDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<LanguageProfile | null>(null);
  const pendingRef = useRef<LanguageProfile | null>(null);
  const toastIdRef = useRef<string | number | null>(null);

  const activeProfile = getActiveProfile(state);
  const visibleProfiles = pending ? state.profiles.filter((profile) => profile.id !== pending.id) : state.profiles;
  const editing = draft !== null;
  const title = draft
    ? draft.id
      ? "Edit profile"
      : "New profile"
    : choosing
      ? "Choose your language pair"
      : "Language profiles";

  // Only refs and setters are used here, so it is safe to call from toast callbacks.
  async function commitPending(id: string) {
    const target = pendingRef.current;
    if (!target || target.id !== id) return;
    pendingRef.current = null;
    setPending(null);
    const result = await removeLanguageProfileAction(target.id);
    if (result.ok) {
      setState(result.data);
      router.refresh();
    } else {
      setError(result.error);
    }
  }

  function undoDelete(id: string) {
    if (pendingRef.current?.id !== id) return;
    pendingRef.current = null;
    setPending(null);
  }

  function handleDelete(profile: LanguageProfile) {
    if (visibleProfiles.length <= 1) {
      setError("Keep at least one language profile.");
      return;
    }
    if (pendingRef.current) {
      const previous = pendingRef.current.id;
      if (toastIdRef.current !== null) toast.dismiss(toastIdRef.current);
      void commitPending(previous);
    }
    pendingRef.current = profile;
    setPending(profile);
    setDraft(null);
    setError(null);
    toastIdRef.current = toast(`Deleted profile ${profile.name}`, {
      duration: UNDO_MS,
      action: { label: "Undo", onClick: () => undoDelete(profile.id) },
      onDismiss: () => void commitPending(profile.id),
      onAutoClose: () => void commitPending(profile.id),
    });
  }

  function update<K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) {
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
    setError(null);
  }

  function startEdit(profile: LanguageProfile) {
    setDraft({ ...profile });
    setError(null);
  }

  function startAdd() {
    setDraft({ ...EMPTY_DRAFT });
    setError(null);
  }

  function closeEditor() {
    setDraft(null);
    setError(null);
  }

  async function handleSave() {
    if (!draft) return;
    const problem = validateProfile(draft);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    const result = await saveLanguageProfileAction({
      id: draft.id,
      name: draft.name,
      nativeLanguage: draft.nativeLanguage,
      targetLanguage: draft.targetLanguage,
    });
    setBusy(false);
    if (result.ok) {
      setState(result.data);
      setDraft(null);
      router.refresh(); // the tools read the pair from the layout, so it must be re-read
    } else {
      setError(result.error);
    }
  }

  async function handleActivate(id: string) {
    setBusy(true);
    setError(null);
    const result = await activateLanguageProfileAction(id);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setState(result.data);
    // The gate needs the refresh to unlock the tools. Elsewhere it updates the pair the tools read.
    router.refresh();
  }

  function deleteDraft() {
    const stored = state.profiles.find((profile) => profile.id === draft?.id);
    if (stored) handleDelete(stored);
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <header className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          {!editing && (
            <p className="text-muted-foreground">
              {choosing
                ? "Pick the native and target language you are learning with. You can add more pairs and edit them any time."
                : "Each profile is a native and target language pair. The active profile is used by every language tool."}
            </p>
          )}
        </div>
        {!editing && (
          <Button onClick={startAdd} disabled={busy} aria-label="Add profile">
            <Plus className="size-4" aria-hidden />
            Add profile
          </Button>
        )}
      </header>

      {draft ? (
        <Card>
          <CardContent className="space-y-6 pt-6">
            <div className="space-y-2">
              <Label htmlFor="profile-name">Profile name</Label>
              <VoiceInput className="h-11 md:h-8"
                id="profile-name"
                placeholder="e.g. English to French"
                value={draft.name}
                onChange={(event) => update("name", event.target.value)}
                disabled={busy}
                maxLength={PROFILE_TEXT_MAX}
              />
            </div>
            <LanguageField
              id="native-language"
              label="Native language"
              value={draft.nativeLanguage}
              onChange={(value) => update("nativeLanguage", value)}
              customPlaceholder="e.g. Swahili"
              disabled={busy}
            />
            <LanguageField
              id="target-language"
              label="Target language"
              value={draft.targetLanguage}
              onChange={(value) => update("targetLanguage", value)}
              customPlaceholder="e.g. Swahili"
              disabled={busy}
            />

            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              {draft.id ? (
                <Button
                  variant="destructive"
                  onClick={deleteDraft}
                  disabled={busy}
                  aria-label={`Delete profile ${draft.name}`}
                  title="Delete profile"
                  className="max-sm:size-11 max-sm:px-0"
                >
                  <Trash2 className="size-4" aria-hidden />
                  <span className="max-sm:sr-only">Delete</span>
                </Button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <Button variant="outline" onClick={closeEditor} disabled={busy}>
                  Cancel
                </Button>
                <Button onClick={handleSave} disabled={busy}>
                  {busy ? "Saving…" : "Save profile"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Card>
            <CardContent className="p-0">
              <div role="radiogroup" aria-label="Language profiles" className="divide-y">
                {visibleProfiles.map((profile) => {
                  const active = profile.id === activeProfile.id;
                  return (
                    <div key={profile.id} className="flex items-center gap-2 pr-2">
                      <button
                        type="button"
                        role="radio"
                        aria-checked={active}
                        aria-label={`Use ${profile.name}`}
                        disabled={busy || (active && !choosing)}
                        onClick={() => void handleActivate(profile.id)}
                        className="flex min-h-[72px] flex-1 items-center gap-3 rounded-md px-6 py-3 text-left transition-colors hover:bg-muted disabled:cursor-default disabled:hover:bg-transparent"
                      >
                        <span className="min-w-0 flex-1 space-y-1">
                          <span className="block truncate font-semibold">{profile.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">{describePair(profile)}</span>
                        </span>
                        {active && (
                          <span className="flex items-center gap-1 text-xs font-semibold text-primary">
                            <Check className="size-4" aria-hidden />
                            Active
                          </span>
                        )}
                      </button>
                      <Button
                        variant="ghost"
                        size="icon" className="size-11 sm:size-8"
                        disabled={busy}
                        onClick={() => startEdit(profile)}
                        aria-label={`Edit profile ${profile.name}`}
                      >
                        <Pencil className="size-4" aria-hidden />
                      </Button>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
