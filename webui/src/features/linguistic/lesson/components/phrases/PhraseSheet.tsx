/**
 * Phone only (below md): the lesson's phrases in a bottom sheet, one tap from the chat, so reviewing
 * them does not mean leaving the conversation. Wider screens show the list beside or before the chat.
 */
"use client";

import { BookOpen, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { TaughtPhrase } from "../../lib/transcript";
import { PhraseList } from "./PhraseList";

export function PhraseSheet({ phrases }: { phrases: TaughtPhrase[] }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="h-11 shrink-0 gap-1.5 md:hidden"
          aria-label={`Phrases from this lesson (${phrases.length})`}
        >
          <BookOpen aria-hidden="true" />
          <span className="tabular-nums">{phrases.length}</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" showCloseButton={false} className="max-h-[80dvh] gap-0 rounded-t-2xl">
        <SheetHeader className="flex-row items-center justify-between gap-2 border-b border-border py-2">
          <div className="min-w-0">
            <SheetTitle>Phrases ({phrases.length})</SheetTitle>
            <SheetDescription className="text-xs">Taught so far in this lesson.</SheetDescription>
          </div>
          <SheetClose asChild>
            <Button type="button" variant="ghost" className="size-11 shrink-0" aria-label="Close">
              <X aria-hidden="true" />
            </Button>
          </SheetClose>
        </SheetHeader>
        <div className="min-h-0 overflow-y-auto overscroll-contain p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <PhraseList phrases={phrases} hideable />
        </div>
      </SheetContent>
    </Sheet>
  );
}
