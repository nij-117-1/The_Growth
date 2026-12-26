"use client";

/** Holds the skill focus for the sidebars, and the bar that shows it and lets the person leave. */
import { createContext, useContext, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { endSkillFocus } from "../actions";
import type { SkillFocus } from "../lib/focus";

const SkillFocusContext = createContext<SkillFocus | null>(null);

export const SkillFocusProvider = SkillFocusContext.Provider;

export function useSkillFocus(): SkillFocus | null {
  return useContext(SkillFocusContext);
}

export function SkillFocusBar() {
  const focus = useSkillFocus();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  if (!focus) return null;
  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs group-data-[collapsible=icon]:hidden">
      <span className="min-w-0 truncate text-muted-foreground">
        Skill: <strong className="font-semibold text-foreground">{focus.name}</strong>
      </span>
      <Button
        variant="outline"
        size="sm"
        className="h-11 shrink-0 sm:h-7"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            await endSkillFocus();
            router.push("/dashboard?view=skill");
          })
        }
      >
        Leave skill
      </Button>
    </div>
  );
}
