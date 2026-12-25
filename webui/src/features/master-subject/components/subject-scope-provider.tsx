"use client";

// src/features/master-subject/components/subject-scope-provider.tsx
/**
 * Gives learning pages the active master subject's scope. The learning layout remounts its
 * children when the subject changes, so drafts and history are read again for the new one.
 */
import { createContext, useCallback, useContext, type ReactNode } from "react";
import type { MasterSubjectScope } from "../lib/scope";
import { subjectStorageKey } from "../lib/storage-key";

const SubjectScopeContext = createContext<MasterSubjectScope>({ activeId: null, legacyId: null });

export function SubjectScopeProvider({ value, children }: { value: MasterSubjectScope; children: ReactNode }) {
  return <SubjectScopeContext.Provider value={value}>{children}</SubjectScopeContext.Provider>;
}

/** Returns a function that turns a storage key into the active subject's key. */
export function useSubjectStorageKey(): (base: string) => string {
  const { activeId, legacyId } = useContext(SubjectScopeContext);
  return useCallback((base: string) => subjectStorageKey(base, { activeId, legacyId }), [activeId, legacyId]);
}
