"use client";

// src/features/linguistic/language-profiles/components/LanguageProfilesManager.tsx
// Adopted design (design-lab, 2026-12-30). Differs on purpose: a "Your tools use" summary first (the pair in use, its level and goal, or a clear not-chosen state); level and goal on every row; a visible "Use this pair" action on inactive rows, since phones have no hover; a live preview of the pair in the editor. Layout and the save, switch and undo behaviour are unchanged.
/**
 * Manage language profiles. Each profile is a native and target language pair. The active profile
 * is used by every language tool, so the user sets languages once here.
 * Ported from the React Native LanguageProfilesScreen. Delete has an undo window (sonner toast).
 * The first-run pair choice on /linguistic is PairSetup.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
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
import {
  describePair,
  getActiveProfile,
  PROFILE_TEXT_MAX,
  removeProfileFromState,
  validateProfile,
} from "../lib/profiles";
import { learningText, pairText } from "../lib/present";
import type { LanguageProfile, LanguageProfilesState } from "../types";
import { CurrentPairSummary } from "./CurrentPairSummary";
import { LanguageField } from "./LanguageField";

interface ProfileDraft {
  id: string | null;
  name: string;
  nativeLanguage: string;
  targetLanguage: string;
}

const EMPTY_DRAFT: ProfileDraft = { id: null, name: "", nativeLanguage: "", targetLanguage: "" };
const UNDO_MS = 6000;

export function LanguageProfilesManager({ initialState }: { initialState: LanguageProfilesState }) {
  const router = useRouter();
  const [state, setState] = useState<LanguageProfilesState>(initialState);
  const [draft, setDraft] = useState<ProfileDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Short confirmation after a save or switch. It is shown in a live region for screen readers.
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<LanguageProfile | null>(null);
  const pendingRef = useRef<LanguageProfile | null>(null);
  const toastIdRef = useRef<string | number | null>(null);

    // While a delete can still be undone, show the list and the active pair as they will be afterwards.
  const shown =
    pending && state.profiles.length > 1 ? removeProfileFromState(state, pending.id) : state;
  const visibleProfiles = shown.profiles;
  const activeProfile = getActiveProfile(shown);
  const editing = draft !== null;
  const title = draft ? (draft.id ? "Edit profile" : "New profile") : "Language profiles";

  // Opening the editor removes the Edit button the user pressed, so move focus to the editor heading.
  const headingRef = useRef<HTMLHeadingElement>(null);
  const editorKey = draft ? (draft.id ?? "new") : null;
  useEffect(() => {
    if (editorKey !== null) headingRef.current?.focus();
  }, [editorKey]);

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
    setNotice(null);
    const nextPair =
      state.chosen && profile.id === activeProfile.id
        ? getActiveProfile(removeProfileFromState(shown, profile.id))
        : null;
    toastIdRef.current = toast(`Deleted profile ${profile.name}`, {
      description: nextPair ? `Your tools now use ${describePair(nextPair)}.` : undefined,
      duration: UNDO_MS,
      // Phones: the toast would cover the "Add profile" bar at the bottom, so show it at the top.
      ...(window.matchMedia("(max-width: 767.98px)").matches && { position: "top-center" as const }),
      classNames: { actionButton: "max-md:!h-11 max-md:!px-4" },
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
    setNotice(null);
  }

  function startAdd() {
    setDraft({ ...EMPTY_DRAFT, nativeLanguage: activeProfile.nativeLanguage });
    setError(null);
    setNotice(null);
  }

  function closeEditor() {
    setDraft(null);
    setError(null);
  }

  async function handleSave() {
    if (!draft) return;
    // A blank name is filled in from the languages, so the learner is not stopped by a naming step.
    const native = draft.nativeLanguage.trim();
    const target = draft.targetLanguage.trim();
    const name = draft.name.trim() || (native && target ? `${native} to ${target}` : "");
    const input = { ...draft, name };
    const problem = validateProfile(input);
    if (problem) {
      setError(problem);
      return;
    }
    const knownIds = new Set(state.profiles.map((profile) => profile.id));
    setBusy(true);
    setError(null);
    // Finish a delete that can still be undone, so the pair just removed can be added again.
    if (pendingRef.current) {
      if (toastIdRef.current !== null) toast.dismiss(toastIdRef.current);
      await commitPending(pendingRef.current.id);
    }
    const result = await saveLanguageProfileAction(input);
    if (!result.ok) {
      setBusy(false);
      setError(result.error);
      return;
    }
    let next = result.data;
    // A new pair is added in order to use it, so it becomes the active one straight away.
    const addedId = draft.id ? null : (next.profiles.find((profile) => !knownIds.has(profile.id))?.id ?? null);
    let problemAfterSave: string | null = null;
    if (addedId) {
      const activated = await activateLanguageProfileAction(addedId);
      if (activated.ok) next = activated.data;
      else problemAfterSave = activated.error;
    }
    setBusy(false);
    setState(next);
    setDraft(null);
    setError(problemAfterSave);
    if (!problemAfterSave) setNotice(addedId ? `Saved ${name}. Your tools now use it.` : `Saved ${name}.`);
    router.refresh(); // the tools read the pair from the layout, so it must be re-read
  }

  async function handleActivate(id: string) {
    setBusy(true);
    setError(null);
    setNotice(null);
    const result = await activateLanguageProfileAction(id);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const picked = result.data.profiles.find((profile) => profile.id === id);
    setState(result.data);
    if (picked) setNotice(`Your tools now use ${describePair(picked)}.`);
    router.refresh();
  }

  function deleteDraft() {
    const stored = state.profiles.find((profile) => profile.id === draft?.id);
    if (stored) handleDelete(stored);
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 max-md:space-y-3">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold tracking-tight focus:outline-none md:text-3xl">
            {title}
          </h1>
          {!editing && (
            <p className="text-muted-foreground max-md:text-sm">
              Tap a pair to use it in every language tool. Add another if you learn more than one language.
            </p>
          )}
        </div>
        {!editing && (
          <Button onClick={startAdd} disabled={busy} aria-label="Add profile" className="max-md:hidden">
            <Plus className="size-4" aria-hidden />
            Add profile
          </Button>
        )}
      </header>

      {/* Always mounted so screen readers announce the confirmation after a save or switch. */}
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-muted-foreground max-md:empty:min-h-0">
        {!editing && notice && (
          <>
            {notice}{" "}
            <Link
              href="/linguistic"
              className="rounded-sm font-medium text-primary underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              Start learning
            </Link>
          </>
        )}
      </p>

      {draft ? (
        <Card className="max-md:overflow-visible max-md:bg-transparent max-md:py-0 max-md:ring-0">
          <CardContent className="pt-6 max-md:px-0 max-md:pt-0">
            <form
              className="space-y-6 max-md:flex max-md:flex-col max-md:gap-5 max-md:space-y-0"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                if (!busy) void handleSave();
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="profile-name">Profile name</Label>
                <VoiceInput
                  className="h-11 md:h-8"
                  id="profile-name"
                  placeholder="e.g. English to French"
                  aria-describedby="profile-name-hint"
                  value={draft.name}
                  onChange={(event) => update("name", event.target.value)}
                  disabled={busy}
                  maxLength={PROFILE_TEXT_MAX}
                />
                <p id="profile-name-hint" className="text-xs text-muted-foreground">
                  Optional. Leave it blank to name the profile after its two languages.
                </p>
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
              {/* Not a live region: it changes on every keystroke, so screen readers would be flooded. */}
              {draft.nativeLanguage.trim() && draft.targetLanguage.trim() && (
                <p className="text-sm text-muted-foreground">
                  Your tools will use{" "}
                  <span dir="auto" className="font-medium text-foreground">
                    {pairText(draft.nativeLanguage.trim(), draft.targetLanguage.trim())}
                  </span>
                  .
                </p>
              )}

              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 max-md:contents">
                {draft.id ? (
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={deleteDraft}
                    disabled={busy}
                    aria-label={`Delete profile ${draft.name}`}
                    title="Delete profile"
                    className="max-md:h-11 max-md:w-full"
                  >
                    <Trash2 className="size-4" aria-hidden />
                    <span>
                      Delete<span className="md:hidden"> profile</span>
                    </span>
                  </Button>
                ) : (
                  <span className="max-md:hidden" />
                )}
                <div className="flex gap-2 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:bg-background/95 max-md:pt-2 max-md:pb-[max(0.5rem,env(safe-area-inset-bottom))] max-md:backdrop-blur">
                  <Button type="button" variant="outline" onClick={closeEditor} disabled={busy} className="max-md:h-12 max-md:flex-1">
                    Cancel
                  </Button>
                  <Button type="submit" disabled={busy} className="max-md:h-12 max-md:flex-[2] max-md:text-base">
                    {busy ? "Saving…" : draft.id ? "Save changes" : "Save and use"}
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : (
        <>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <CurrentPairSummary profile={activeProfile} chosen={state.chosen} />
          <h2 className="pt-2 text-sm font-semibold max-md:pt-0">Your pairs</h2>
          <Card>
            <CardContent className="p-0">
              <ul aria-label="Language profiles" className="divide-y">
                {visibleProfiles.map((profile) => {
                  // The seeded default is not active until the learner chooses, so it is not marked.
                  const active = state.chosen && profile.id === activeProfile.id;
                  return (
                    <li key={profile.id} className="flex items-center gap-2 pr-2">
                      <button
                        type="button"
                        aria-current={active ? "true" : undefined}
                        disabled={busy || active}
                        onClick={() => void handleActivate(profile.id)}
                        className="flex min-h-[72px] flex-1 items-center gap-3 rounded-md px-4 py-3 text-left transition-colors motion-reduce:transition-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-default disabled:hover:bg-transparent sm:px-6"
                      >
                        <span className="min-w-0 flex-1 space-y-1">
                          <span dir="auto" className="block truncate font-semibold">{profile.name}</span>
                          <span dir="auto" className="block truncate text-xs text-muted-foreground">
                            {describePair(profile)}
                          </span>
                          <span className="line-clamp-2 block text-xs break-words text-muted-foreground">{learningText(profile)}</span>
                        </span>
                        {active ? (
                          <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-primary">
                            <Check className="size-4" aria-hidden />
                            Active
                          </span>
                        ) : (
                          <span className="shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium">Use this pair</span>
                        )}
                      </button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-11 md:size-8"
                        disabled={busy}
                        onClick={() => startEdit(profile)}
                        aria-label={`Edit profile ${profile.name}`}
                      >
                        <Pencil className="size-4" aria-hidden />
                      </Button>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
          {/* Phones: the add button sits at the bottom, within thumb reach. */}
          <div className="sticky bottom-0 z-10 bg-background/95 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
            <Button onClick={startAdd} disabled={busy} className="h-12 w-full text-base">
              <Plus className="size-4" aria-hidden />
              Add profile
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
