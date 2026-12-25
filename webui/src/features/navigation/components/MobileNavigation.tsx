// src/features/navigation/components/MobileNavigation.tsx
/**
 * Navigation drawer below xl. Opened from the menu button in the navbar.
 * Empty search: areas, the current area's pages, recent pages and settings. Typing: matching
 * pages. `children` holds the controls that do not fit in the bar below md.
 */
"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { VoiceInput } from "@/features/voice";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/lib/site";
import { buildSearchIndex, searchEntries, type SearchablePage } from "../lib/nav-index";
import { MobileAreaMenu } from "./MobileAreaMenu";
import { PinButton } from "./PinButton";

interface MobileNavigationProps {
  pages: SearchablePage[];
  isAdmin: boolean;
  children?: ReactNode;
}

export function MobileNavigation({ pages, isAdmin, children }: MobileNavigationProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const pathname = usePathname();
  const [openedAt, setOpenedAt] = useState(pathname);
  const entries = useMemo(() => buildSearchIndex(isAdmin, pages), [isAdmin, pages]);
  const results = query.trim() ? searchEntries(entries, query) : null;

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  // Any navigation closes the drawer, including back and forward.
  if (pathname !== openedAt) {
    setOpenedAt(pathname);
    close();
  }

  return (
    <Sheet open={open} onOpenChange={(value) => (value ? setOpen(true) : close())}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="size-11 shrink-0 xl:hidden" aria-label="Open navigation menu">
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="left"
        className="flex data-[side=left]:w-[min(20rem,88vw)] flex-col gap-0 p-0 pl-[env(safe-area-inset-left)] pt-[env(safe-area-inset-top)] max-lg:[&>[data-slot=sheet-close]]:right-2 max-lg:[&>[data-slot=sheet-close]]:top-[calc(env(safe-area-inset-top)+0.5rem)] max-lg:[&>[data-slot=sheet-close]]:size-11 [@media(max-height:500px)]:max-lg:overflow-y-auto"
        // Do not raise the phone keyboard just because the drawer opened.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement).focus();
        }}
      >
        <SheetHeader className="space-y-3 border-b border-border p-4">
          <SheetTitle className="pr-10 text-left text-lg font-bold tracking-tight">{APP_NAME}</SheetTitle>
          <SheetDescription className="sr-only">Navigate between areas and pages</SheetDescription>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <VoiceInput
              type="search"
              enterKeyHint="search"
              aria-label="Search pages"
              placeholder="Search pages..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-11 pl-9 text-base"
            />
          </div>
        </SheetHeader>

        <div // On short screens (phone landscape) the whole drawer scrolls instead.
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-2 pb-[env(safe-area-inset-bottom)] [@media(max-height:500px)]:max-lg:flex-none [@media(max-height:500px)]:max-lg:overflow-visible">
          {results ? (
            results.length > 0 ? (
              <ul className="space-y-1 px-2">
                {results.map((page) => (
                  <li key={page.href} className="flex items-center gap-1">
                    <Link
                      href={page.href}
                      onClick={close}
                      className="flex min-h-11 min-w-0 flex-1 flex-col justify-center rounded-md px-3 py-2 outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="text-sm font-medium">{page.title}</span>
                      <span className="line-clamp-2 text-xs text-muted-foreground">{page.description || page.area}</span>
                    </Link>
                    <PinButton href={page.href} title={page.title} />
                  </li>
                ))}
              </ul>
            ) : (
              <p role="status" className="px-4 py-8 text-center text-sm text-muted-foreground">
                No pages match &ldquo;{query.trim()}&rdquo;.
              </p>
            )
          ) : (
            <MobileAreaMenu isAdmin={isAdmin} entries={entries} onNavigate={close} />
          )}
        </div>

        {/* Below md only: from md these controls are in the navbar. */}
        <SheetFooter className="mt-0 gap-2 border-t border-border p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
          {children}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
