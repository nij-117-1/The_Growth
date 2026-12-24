/** "English → Japanese" with a swap button, and a link to change the language pair. */
"use client";

import Link from "next/link";
import { ArrowLeftRight, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DirectionBarProps {
  from: string;
  to: string;
  onSwap: () => void;
  disabled?: boolean;
}

export function DirectionBar({ from, to, onSwap, disabled }: DirectionBarProps) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 rounded-lg border bg-muted p-2 pl-3">
        <p className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 text-sm font-semibold" aria-live="polite">
          <span className="break-words">{from}</span>
          <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="sr-only">to</span>
          <span className="break-words">{to}</span>
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-11 gap-1.5 sm:h-8"
          onClick={onSwap}
          disabled={disabled}
          aria-label={`Swap direction: translate ${to} to ${from}`}
        >
          <ArrowLeftRight className="size-4" aria-hidden />
          Swap
        </Button>
      </div>
      <Link
        href="/linguistic/language-profiles"
        className="inline-flex min-h-11 items-center text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground sm:min-h-6"
      >
        Change languages
      </Link>
    </div>
  );
}
