"use client";

// src/features/master-subject/components/master-subject-switcher.tsx
/**
 * Navbar control that shows the active master subject and switches it. Saved data in the app
 * follows the choice, so the router refreshes server components after a change.
 */
import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { selectMasterSubject } from "../actions/master-subjects";
import { useMasterSubjects } from "../hooks/use-master-subjects";
import { KIND_INFO } from "./kind-info";
import { MasterSubjectFormDialog } from "./master-subject-form-dialog";
import { MAX_MASTER_SUBJECTS, notifyMasterSubjectChanged, type MasterSubjectsState } from "../types";

/** Select value of the "Add subject" row. Never a real subject id. */
const ADD = "__add__";

export function MasterSubjectSwitcher({ initial }: { initial?: MasterSubjectsState | null }) {
  const { state, loaded } = useMasterSubjects(initial);
  const [pending, startTransition] = useTransition();
  const [adding, setAdding] = useState(false);

  if (!loaded || !state) return null;

  function choose(id: string) {
    if (id === ADD) {
      setAdding(true);
      return;
    }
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

  const dialog = (
    <MasterSubjectFormDialog
      open={adding}
      onOpenChange={setAdding}
      subject={null}
      onSaved={(subject) => {
        notifyMasterSubjectChanged();
        choose(subject.id);
      }}
    />
  );

  if (state.subjects.length === 0) {
    return (
      <>
        <Button variant="outline" size="sm" className="h-11 whitespace-nowrap md:h-8" onClick={() => setAdding(true)}>
          <Plus className="size-4" aria-hidden="true" />
          Add subject
        </Button>
        {dialog}
      </>
    );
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
          {state.subjects.length < MAX_MASTER_SUBJECTS && (
            <SelectItem value={ADD} className="max-lg:min-h-11">
              <Plus className="size-4" aria-hidden="true" />
              Add subject
            </SelectItem>
          )}
        </SelectContent>
      </Select>
      {dialog}
    </div>
  );
}
