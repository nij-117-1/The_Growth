// src/features/linguistic/language-profiles/components/CurrentPairSummary.tsx
/**
 * The first thing on the profiles page: which pair every language tool is using right now, and
 * the level it is pitched at. Before a pair is chosen it says so and points at the next step.
 * No hooks, so it renders on the server too.
 */
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { describePair } from "../lib/profiles";
import { learningText } from "../lib/present";
import type { LanguageProfile } from "../types";

interface CurrentPairSummaryProps {
  profile: LanguageProfile;
  chosen: boolean;
}

export function CurrentPairSummary({ profile, chosen }: CurrentPairSummaryProps) {
  if (!chosen) {
    return (
      <section aria-labelledby="current-pair-heading" className="space-y-1 rounded-lg border border-dashed bg-muted p-4">
        <h2 id="current-pair-heading" className="text-sm font-semibold">
          No pair chosen yet
        </h2>
        <p className="text-sm text-muted-foreground">
          The Linguistic tools wait for a pair. Pick one below and they will use it.
        </p>
      </section>
    );
  }

  const levelSet = Boolean(profile.level);
  return (
    <section aria-labelledby="current-pair-heading" className="space-y-2 rounded-lg border bg-card p-4">
      <h2 id="current-pair-heading" className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        Your tools use
      </h2>
      <p dir="auto" className="text-lg font-semibold break-words">
        {describePair(profile)}
      </p>
      <p className="text-sm text-muted-foreground break-words">{learningText(profile)}</p>
      {!levelSet && (
        <p className="text-sm">
          <Link
            href="/linguistic"
            className="rounded-sm font-medium underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            Set your level on the Linguistic page
          </Link>{" "}
          so each tool is pitched right.
        </p>
      )}
      <div className="pt-1">
        <Button asChild variant="outline" size="sm" className="h-11 md:h-8">
          <Link href="/linguistic">
            Open the Linguistic tools
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </Button>
      </div>
    </section>
  );
}
