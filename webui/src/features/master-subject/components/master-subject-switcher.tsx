"use client";

// src/features/master-subject/components/master-subject-switcher.tsx
/**
 * Navbar "Skill" control: shows the active master subject and switches it. Saved data in the app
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
        <div className="flex h-11 items-center whitespace-nowrap rounded-md border border-border pl-3 text-sm md:h-9 md:max-lg:pointer-coarse:h-11">
          <span className="mr-1.5 text-muted-foreground xl:max-2xl:hidden">Skill</span>
          <strong className="mr-2 font-semibold xl:max-2xl:hidden">General</strong>
          <Button variant="ghost" size="sm" className="h-full rounded-l-none border-l border-border max-md:ml-auto xl:max-2xl:-ml-3 xl:max-2xl:rounded-md xl:max-2xl:border-l-0" onClick={() => setAdding(true)}>
            <Plus className="size-4" aria-hidden="true" />
            Add subject
          </Button>
        </div>
        {dialog}
      </>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      <Select value={state.activeId ?? undefined} onValueChange={choose} disabled={pending}>
        <SelectTrigger className="h-11 w-52 min-w-0 max-md:w-full md:data-[size=default]:h-9 md:max-lg:w-44 xl:max-2xl:w-40 md:max-lg:pointer-coarse:data-[size=default]:h-11 2xl:w-64 [&_[data-slot=badge]]:hidden" aria-label="Master subject">
          {/* In the phone drawer the row already has a "Skill" label. */}
          <span className="shrink-0 text-muted-foreground max-md:hidden xl:max-2xl:hidden">Skill</span>
          <span className="min-w-0 flex-1 truncate text-left font-semibold">
            <SelectValue placeholder="General" />
          </span>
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
