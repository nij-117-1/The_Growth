/** "English → Japanese" with a swap button, and a link to change the language pair. */
"use client";

import Link from "next/link";
import { ArrowLeftRight, ArrowRight, Languages } from "lucide-react";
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
      <div className="flex items-center gap-2 rounded-lg border bg-muted p-2 pl-3 max-md:py-1 max-md:pl-2 max-md:pr-1">
        <p className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 text-sm font-semibold max-md:contents" aria-live="polite">
          <span className="break-words max-md:order-1 max-md:min-w-0 max-md:flex-1 max-md:text-center">{from}</span>
          <ArrowRight className="size-4 shrink-0 text-muted-foreground max-md:hidden" aria-hidden />
          <span className="sr-only">to</span>
          <span className="break-words max-md:order-3 max-md:min-w-0 max-md:flex-1 max-md:text-center">{to}</span>
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-11 gap-1.5 max-md:order-2 max-md:size-11 max-md:px-0 sm:h-8 sm:max-md:h-11"
          onClick={onSwap}
          disabled={disabled}
          aria-label={`Swap direction: translate ${to} to ${from}`}
        >
          <ArrowLeftRight className="size-4" aria-hidden />
          <span className="max-md:sr-only">Swap</span>
        </Button>
        <Button asChild variant="ghost" className="order-4 size-11 px-0 sm:size-11 md:hidden">
          <Link href="/linguistic/language-profiles" aria-label="Change language pair">
            <Languages className="size-4" aria-hidden />
          </Link>
        </Button>
      </div>
      <Link
        href="/linguistic/language-profiles"
        className="inline-flex min-h-11 items-center text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground max-md:hidden sm:min-h-6"
      >
        Change languages
      </Link>
    </div>
  );
}
