"use client";

// src/features/linguistic/language-profiles/components/ToolLanguagePair.tsx
/**
 * The language pair bar shown at the top of every language tool. It shows the pair the tool will
 * use, with a link to change it. If no pair is chosen yet, it asks the learner to choose one.
 */
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useLanguagePair } from "./LanguagePairProvider";
import { ActiveLanguageNotice } from "./ActiveLanguageNotice";

export function ToolLanguagePair() {
  const { profile, chosen } = useLanguagePair();

  if (!chosen) {
    return (
      <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted p-3">
        <p className="text-sm">Choose a language pair before using this tool.</p>
        <Button asChild size="sm" className="h-11 sm:h-8">
          <Link href="/linguistic">Choose a pair</Link>
        </Button>
      </div>
    );
  }

  return <ActiveLanguageNotice profile={profile} />;
}

/** Use in place of the old native and target language inputs. */
export function useToolLanguagePair() {
  const { profile, chosen } = useLanguagePair();
  return {
    chosen,
    nativeLanguage: profile.nativeLanguage,
    targetLanguage: profile.targetLanguage,
  };
}
