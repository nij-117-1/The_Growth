"use client";
// src/features/learning/topic-of-the-day/hooks/useScopedLibrary.ts
/**
 * The topic library for the active master subject. It starts from the server's copy and reloads
 * whenever the learner switches subject.
 */
import { useEffect, useState } from "react";
import { useMasterSubjects } from "@/features/master-subject/hooks/use-master-subjects";
import { loadTopicLibraryAction } from "../actions";
import { sanitizeLibrary } from "../lib/library";
import type { TopicLibrary } from "../types";

export function useScopedLibrary(initialLibrary: TopicLibrary) {
  const { activeId, loaded } = useMasterSubjects();
  const [library, setLibrary] = useState<TopicLibrary>(() => sanitizeLibrary(initialLibrary));

  useEffect(() => {
    // Hydration pattern: reading the server's copy into state after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLibrary(sanitizeLibrary(initialLibrary));
  }, [initialLibrary]);

  useEffect(() => {
    let active = true;
    void loadTopicLibraryAction().then((result) => {
      if (active && result.ok) setLibrary(result.data);
    });
    return () => {
      active = false;
    };
  }, [activeId]);

  return { library, setLibrary, activeId, loaded };
}
