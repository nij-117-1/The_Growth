// src/features/agent-builder/components/chat/phone-sheet.tsx
/**
 * Bottom sheet used on phones for the agent picker and the chat actions, where a
 * small dropdown anchored to the top bar is out of thumb reach.
 */
"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useIsPhone } from "@/features/learning/tutor-chat/hooks/usePhoneViewport";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";

/** Row style for the choices inside the sheet. */
export const SHEET_ROW =
  "flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-accent [&>svg]:size-5 [&>svg]:shrink-0 [&>svg]:text-muted-foreground";

interface PhoneSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  children: ReactNode;
}

export function PhoneSheet({ open, onOpenChange, title, description, children }: PhoneSheetProps) {
  // Closed from md up, or a rotated phone would keep an invisible overlay over the page.
  const isPhone = useIsPhone();
  return (
    <Sheet open={open && isPhone} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" showCloseButton={false} className="max-h-[80dvh] gap-0 rounded-t-2xl md:hidden">
        <div className="flex shrink-0 items-center justify-between gap-2 border-b py-1.5 pl-4 pr-2">
          <SheetTitle className="min-w-0 truncate">{title}</SheetTitle>
          <SheetClose asChild>
            <Button variant="ghost" size="icon" className="size-11 shrink-0" aria-label="Close">
              <X />
            </Button>
          </SheetClose>
        </div>
        <SheetDescription className="sr-only">{description}</SheetDescription>
        <div className="min-h-0 overflow-y-auto overscroll-y-contain px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">{children}</div>
      </SheetContent>
    </Sheet>
  );
}
