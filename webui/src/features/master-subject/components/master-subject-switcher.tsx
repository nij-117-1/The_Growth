"use client";

// src/features/master-subject/components/master-subject-switcher.tsx
/**
 * Navbar control that shows the active master subject and switches it. Saved data in the app
 * follows the choice, so the router refreshes server components after a change.
 */
import Link from "next/link";
import { useTransition } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { selectMasterSubject } from "../actions/master-subjects";
import { useMasterSubjects } from "../hooks/use-master-subjects";
import { KIND_INFO } from "./kind-info";
import { notifyMasterSubjectChanged, type MasterSubjectsState } from "../types";

export function MasterSubjectSwitcher({ initial }: { initial?: MasterSubjectsState | null }) {
  const { state, loaded } = useMasterSubjects(initial);
  const [pending, startTransition] = useTransition();

  if (!loaded || !state) return null;

  if (state.subjects.length === 0) {
    return (
      <Link href="/learning" className="inline-flex min-h-11 items-center whitespace-nowrap text-sm font-medium text-accent-foreground underline-offset-4 md:min-h-8 hover:underline">
        Choose subject
      </Link>
    );
  }

  function choose(id: string) {
    startTransition(async () => {
      const result = await selectMasterSubject(id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      // selectMasterSubject calls revalidatePath, so the current page re-renders without a second refresh.
      notifyMasterSubjectChanged();
    });
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className="hidden whitespace-nowrap text-xs text-muted-foreground min-[1700px]:inline">Subject</span>
      <Select value={state.activeId ?? undefined} onValueChange={choose} disabled={pending}>
        <SelectTrigger className="h-11 w-36 min-w-0 max-md:w-full md:h-8 md:max-lg:w-28 md:max-lg:pointer-coarse:data-[size=default]:h-11 2xl:w-44" aria-label="Master subject">
          <SelectValue placeholder="Choose a subject" />
        </SelectTrigger>
        <SelectContent align="end" className="max-lg:max-w-[calc(100vw-1rem)]">
          {state.subjects.map((subject) => (
            <SelectItem key={subject.id} value={subject.id} className="max-lg:min-h-11">
              <span className="truncate">{subject.name}</span>
              <Badge variant="outline" className="h-4 px-1.5 text-[10px]">
                {KIND_INFO[subject.kind].label}
              </Badge>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
