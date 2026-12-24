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
    <div className="flex items-center gap-3 rounded-lg border bg-muted p-3">
      <Languages className="size-4 shrink-0" aria-hidden />
      <p className="min-w-0 flex-1 text-sm break-words">
        Learning <bdi className="font-semibold">{profile.targetLanguage}</bdi>
        <span className="text-muted-foreground">
          {" "}
          · your language: <bdi>{profile.nativeLanguage}</bdi>
        </span>
      </p>
      <Button asChild variant="outline" size="sm" className="h-11 sm:h-8">
        <Link href="/linguistic/language-profiles" aria-label="Change language pair">
          Change
        </Link>
      </Button>
    </div>
  );
}
