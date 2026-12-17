"use client";

// src/features/master-subject/hooks/use-master-subjects.ts
/**
 * Holds the user's master subjects and reloads them whenever any view changes the subject.
 * Pass `initial` (read on the server) to render at once without a round-trip; without it the
 * hook fetches on mount. Use `activeId` as an effect dependency so saved-item lists refetch on switch.
 */
import { useCallback, useEffect, useState } from "react";
import { listMasterSubjects } from "../actions/master-subjects";
import { MASTER_SUBJECT_CHANGED_EVENT, type MasterSubjectsState } from "../types";

export function useMasterSubjects(initial?: MasterSubjectsState | null) {
  const [state, setState] = useState<MasterSubjectsState | null>(initial ?? null);

  const reload = useCallback(async () => {
    const result = await listMasterSubjects();
    if (result.ok) setState(result.data);
    return result;
  }, []);

  useEffect(() => {
    let active = true;
    // Server-provided state is already current, so only fetch when none was given.
    if (!initial) {
      void listMasterSubjects().then((result) => {
        if (active && result.ok) setState(result.data);
      });
    }
    const onChange = () => void reload();
    window.addEventListener(MASTER_SUBJECT_CHANGED_EVENT, onChange);
    return () => {
      active = false;
      window.removeEventListener(MASTER_SUBJECT_CHANGED_EVENT, onChange);
    };
    // `initial` is read once on mount on purpose; later changes arrive through the event.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload]);

  return { state, loaded: state !== null, reload, activeId: state?.activeId ?? null };
}
