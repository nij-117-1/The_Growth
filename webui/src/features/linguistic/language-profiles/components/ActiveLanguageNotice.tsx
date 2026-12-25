// src/features/linguistic/language-profiles/components/ActiveLanguageNotice.tsx
/**
 * Shows the active language pair inside a language tool, with a shortcut to change it.
 * Server-compatible (no hooks). Pass the profile from getActiveLanguageProfile().
 */
import Link from "next/link";
import { Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LanguageProfile } from "../types";

export function ActiveLanguageNotice({ profile }: { profile: LanguageProfile }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border bg-muted p-3 max-md:gap-2 max-md:py-1 max-md:pr-1">
      <Languages className="size-4 shrink-0" aria-hidden />
      <p className="min-w-0 flex-1 text-sm leading-5 break-words">
        Learning <bdi className="font-semibold">{profile.targetLanguage}</bdi>
        <span className="text-muted-foreground max-md:block max-md:text-xs">
          {" "}
          <span className="max-md:hidden">· </span>your language: <bdi>{profile.nativeLanguage}</bdi>
          {profile.level && ` · level ${profile.level}`}
        </span>
      </p>
      <Button asChild variant="outline" size="sm" className="h-11 md:h-8">
        <Link href="/linguistic/language-profiles" aria-label="Change language pair">
          Change
        </Link>
      </Button>
    </div>
  );
}
