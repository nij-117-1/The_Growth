// src/features/admin/components/PageAdminList.tsx
/**
 * Admin list view: pages grouped under collapsible category headings, one compact row per page,
 * with Edit and Delete. Delete asks for confirmation before it removes anything.
 */

"use client";

import { Page } from "@/features/pages/types/page";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronRight, Edit, Trash2, Globe, FilterX } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { groupByCategory } from "../lib/group-pages";

interface PageAdminListProps {
  pages: Page[];
  onEdit: (page: Page) => void;
  onDelete: (id: string) => Promise<void>;
  isDeleting?: string | null;
  /** True while the first load (or a refresh) is in flight. */
  isLoading?: boolean;
  /** True when a search or category filter is active, so an empty result is not "no pages". */
  isFiltered?: boolean;
  onResetFilters?: () => void;
}

export function PageAdminList({
  pages,
  onEdit,
  onDelete,
  isDeleting,
  isLoading = false,
  isFiltered = false,
  onResetFilters,
}: PageAdminListProps) {
  if (isLoading && pages.length === 0) {
    return (
      <div className="space-y-4" aria-busy="true">
        {/* The count line above is the live status; this block only shows the placeholders. */}
        <span className="sr-only">Loading pages...</span>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            aria-hidden
            className="h-20 animate-pulse rounded-xl border border-border bg-muted/50 motion-reduce:animate-none"
          />
        ))}
      </div>
    );
  }

  if (pages.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border-2 border-dashed border-border bg-muted/50 px-4 py-12 text-center">
        <p className="text-muted-foreground">
          {isFiltered
            ? "No pages match your search or category."
            : "No pages yet. Add your first page to get started."}
        </p>
        {!isFiltered && (
          <p className="max-w-md text-sm text-muted-foreground">
            For example: &ldquo;Budget planner&rdquo; at <span className="font-mono">/tools/budget</span>, in the category
            &ldquo;Finance&rdquo;, with the tags &ldquo;money&rdquo; and &ldquo;planning&rdquo;.
          </p>
        )}
        {isFiltered && onResetFilters && (
          <Button variant="outline" onClick={onResetFilters} className="h-11 gap-2 sm:h-8 max-lg:pointer-coarse:h-11">
            <FilterX aria-hidden className="h-4 w-4" /> Reset filters
          </Button>
        )}
      </div>
    );
  }

  const isExternal = (href: string) => href.startsWith("http");
  const groups = groupByCategory(pages);

  return (
    <div className="space-y-4">
      {groups.map(({ category, pages: group }) => (
        <details key={category} open className="group rounded-xl border border-border bg-card">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <h2 className="min-w-0 break-words text-base font-semibold capitalize">{category}</h2>
            <span className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
              {group.length} {group.length === 1 ? "page" : "pages"}
              <ChevronRight aria-hidden className="h-4 w-4 transition-transform group-open:rotate-90 motion-reduce:transition-none" />
            </span>
          </summary>

          <ul className="divide-y divide-border border-t border-border">
            {group.map((page) => (
              <li key={page.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="min-w-0 break-words font-semibold text-foreground">{page.title}</h3>
                    {isExternal(page.href) && (
                      <Badge variant="outline" className="gap-1 border-primary/20 bg-primary/5 text-xs text-primary">
                        <Globe aria-hidden className="h-3 w-3" />
                        External
                      </Badge>
                    )}
                  </div>
                  <p className="line-clamp-2 max-w-2xl text-sm text-muted-foreground">{page.description}</p>
                  <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="min-w-0 max-w-full break-all rounded bg-muted px-2 py-0.5 font-mono">{page.href}</span>
                    <span aria-hidden>•</span>
                    <span>{page.tags.length} {page.tags.length === 1 ? "tag" : "tags"}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2 max-sm:w-full">
                  <Button
                    variant="outline"
                    onClick={() => onEdit(page)}
                    aria-label={`Edit ${page.title}`}
                    className="h-11 flex-1 gap-2 sm:h-8 sm:flex-none max-lg:pointer-coarse:h-11"
                  >
                    <Edit aria-hidden className="h-4 w-4" />
                    Edit
                  </Button>

                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        aria-label={`Delete ${page.title}`}
                        className="h-11 flex-1 gap-2 text-destructive hover:bg-destructive/10 hover:text-destructive sm:h-8 sm:flex-none max-lg:pointer-coarse:h-11"
                        disabled={isDeleting === page.id}
                      >
                        {isDeleting === page.id ? (
                          <div aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-current motion-reduce:animate-none border-t-transparent" />
                        ) : (
                          <Trash2 aria-hidden className="h-4 w-4" />
                        )}
                        Delete
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="max-lg:max-h-[calc(100dvh-2rem)] max-lg:overflow-y-auto">
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete this page?</AlertDialogTitle>
                        <AlertDialogDescription className="max-lg:wrap-anywhere">
                          Delete &ldquo;{page.title}&rdquo;? This cannot be undone. The page will be removed from the
                          dashboard and from search.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel className="h-11 sm:h-8 max-lg:pointer-coarse:h-11">Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => onDelete(page.id)}
                          className="h-11 bg-destructive text-destructive-foreground hover:bg-destructive/90 sm:h-8 max-lg:pointer-coarse:h-11"
                        >
                          Delete Page
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
}
