"use client";

// src/features/linguistic/language-profiles/components/LanguagePairSwitcher.tsx
/** Navbar control that shows the active language pair, switches it, and adds a new one. */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { activateLanguageProfileAction } from "../actions";
import { describePair, PROFILES_MAX } from "../lib/profiles";
import type { LanguageProfilesState } from "../types";
import { AddPairDialog } from "./AddPairDialog";

/** Select value of the "Add pair" row. Never a real profile id. */
const ADD = "__add__";

export function LanguagePairSwitcher({ state }: { state: LanguageProfilesState }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [adding, setAdding] = useState(false);

  function choose(id: string) {
    if (id === ADD) {
      setAdding(true);
      return;
    }
    startTransition(async () => {
      const result = await activateLanguageProfileAction(id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      router.refresh(); // the tools read the pair from the layout
    });
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      {state.chosen ? (
        <Select value={state.activeProfileId} onValueChange={choose} disabled={pending}>
          <SelectTrigger className="h-11 w-44 min-w-0 max-md:w-full md:h-8 md:max-lg:w-32 md:max-lg:pointer-coarse:data-[size=default]:h-11" aria-label="Language pair">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end" className="max-lg:max-w-[calc(100vw-1rem)]">
            {state.profiles.map((profile) => (
              <SelectItem key={profile.id} value={profile.id} className="max-lg:min-h-11">
                <span className="truncate">{describePair(profile)}</span>
              </SelectItem>
            ))}
            {state.profiles.length < PROFILES_MAX && (
              <SelectItem value={ADD} className="max-lg:min-h-11">
                <Plus className="size-4" aria-hidden />
                Add language pair
              </SelectItem>
            )}
          </SelectContent>
        </Select>
      ) : (
        <Button variant="outline" size="sm" className="h-11 whitespace-nowrap md:h-8" onClick={() => setAdding(true)}>
          <Plus className="size-4" aria-hidden />
          Add pair
        </Button>
      )}
      <AddPairDialog open={adding} onOpenChange={setAdding} />
    </div>
  );
}
