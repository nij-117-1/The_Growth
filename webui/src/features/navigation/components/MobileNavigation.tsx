// src/features/navigation/components/MobileNavigation.tsx
/**
 * Phone navigation drawer. Opened from the hamburger button in the navbar.
 * Empty search: area links plus the current area's pages. Typing: flat list of
 * matching pages. Identity sits in the footer; `children` is an extra slot
 * (the model switcher) so nothing is lost when the navbar is narrow.
 */
"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/lib/site";
import type { Identity, NavigationNode } from "../types";
import { MobileAreaMenu } from "./MobileAreaMenu";

interface MobileNavigationProps {
  rootNode: NavigationNode;
  identity?: Identity;
  isAdmin: boolean;
  children?: ReactNode;
}

interface FlatPage {
  title: string;
  href: string;
  description: string;
}

function flatten(node: NavigationNode): FlatPage[] {
  const own = node.href !== "/" ? [{ title: node.title, href: node.href, description: node.description }] : [];
  return [...own, ...node.children.flatMap(flatten)];
}

export function MobileNavigation({ rootNode, identity, isAdmin, children }: MobileNavigationProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const pages = useMemo(() => flatten(rootNode), [rootNode]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return pages.filter((p) => p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
  }, [query, pages]);

  const close = () => setOpen(false);

  return (
    <Sheet
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        if (!value) setQuery("");
      }}
    >
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="size-11 shrink-0 xl:hidden" aria-label="Open navigation menu">
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="flex data-[side=left]:w-[min(20rem,88vw)] flex-col gap-0 p-0">
        <SheetHeader className="space-y-3 border-b border-border p-4">
          <SheetTitle className="text-left text-lg font-bold tracking-tight">{APP_NAME}</SheetTitle>
          <SheetDescription className="sr-only">Navigate between areas and pages</SheetDescription>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <VoiceInput
              type="search"
              aria-label="Search pages"
              placeholder="Search pages..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-11 pl-9 text-base"
            />
          </div>
        </SheetHeader>

        <ScrollArea className="min-h-0 flex-1 py-2">
          {results ? (
            results.length > 0 ? (
              <ul className="space-y-1 px-2">
                {results.map((page) => (
                  <li key={page.href}>
                    <Link
                      href={page.href}
                      onClick={close}
                      className="flex min-h-11 flex-col justify-center rounded-md px-3 py-2 outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="text-sm font-medium">{page.title}</span>
                      {page.description && (
                        <span className="line-clamp-2 text-xs text-muted-foreground">{page.description}</span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p role="status" className="px-4 py-8 text-center text-sm text-muted-foreground">
                No pages match &ldquo;{query.trim()}&rdquo;.
              </p>
            )
          ) : (
            <MobileAreaMenu isAdmin={isAdmin} onNavigate={close} />
          )}
        </ScrollArea>

        <SheetFooter className="mt-0 gap-3 border-t border-border p-4">
          {children}
          {identity && (
            <div className="flex w-full items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10">
                <span className="text-sm font-bold text-primary">{identity.username.charAt(0).toUpperCase()}</span>
              </div>
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-medium">{identity.username}</span>
                {identity.email && <span className="truncate text-xs text-muted-foreground">{identity.email}</span>}
              </div>
            </div>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
