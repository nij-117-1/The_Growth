// src/features/practice/interview/hooks/useInterviewProfiles.ts
/**
 * Loads the signed-in user's candidate profiles and keeps the list in step with saves and deletes.
 * `profiles` is null while the first load is running.
 */
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  deleteInterviewProfileAction,
  listInterviewProfilesAction,
  saveInterviewProfileAction,
} from "../actions/profiles";
import type { InterviewProfile, InterviewProfileInput, ProfileActionResult } from "../types/profile";

export function useInterviewProfiles() {
  const [profiles, setProfiles] = useState<InterviewProfile[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    listInterviewProfilesAction().then((result) => {
      if (!active) return;
      if (result.ok) setProfiles(result.data);
      else setError(result.error);
    });
    return () => {
      active = false;
    };
  }, []);

  const save = useCallback(
    async (id: string | null, input: InterviewProfileInput): Promise<ProfileActionResult<InterviewProfile>> => {
      setBusy(true);
      const result = await saveInterviewProfileAction(id, input);
      setBusy(false);
      if (result.ok) {
        const saved = result.data;
        setProfiles((list) => {
          const others = (list ?? []).filter((item) => item.id !== saved.id);
          return [saved, ...others].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        });
        setError(null);
      }
      return result;
    },
    [],
  );

  /** Puts an updated profile (for example one with a new interview on it) into the list. */
  const replace = useCallback((updated: InterviewProfile) => {
    setProfiles((list) => (list ?? []).map((item) => (item.id === updated.id ? updated : item)));
  }, []);

  const remove = useCallback(async (id: string): Promise<ProfileActionResult<null>> => {
    setBusy(true);
    const result = await deleteInterviewProfileAction(id);
    setBusy(false);
    if (result.ok) {
      setProfiles((list) => (list ?? []).filter((item) => item.id !== id));
      setError(null);
    }
    return result;
  }, []);

  return { profiles, error, busy, save, remove, replace, setError };
}
