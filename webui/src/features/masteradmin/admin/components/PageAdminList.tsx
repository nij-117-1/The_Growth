// src/features/admin/components/PageAdminList.tsx
/**
 * Admin list view displaying pages in a card-based layout with management actions.
 * Supports edit and delete operations with confirmation dialogs.
 */

"use client";

import { Page } from "@/features/pages/types/page";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Edit, Trash2, Globe, FilterX } from "lucide-react";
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
      <div role="status" className="space-y-4">
        <span className="sr-only">Loading pages...</span>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            aria-hidden
            className="h-28 animate-pulse rounded-xl border border-border bg-muted/50 motion-reduce:animate-none"
          />
        ))}
      </div>
    );
  }

  if (pages.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border-2 border-dashed border-border bg-muted/50 px-4 py-16 text-center">
        <p className="text-muted-foreground">
          {isFiltered
            ? "No pages match your search or category."
            : "No pages yet. Add your first page to get started."}
        </p>
        {isFiltered && onResetFilters && (
          <Button variant="outline" onClick={onResetFilters} className="h-11 gap-2 sm:h-8 max-lg:pointer-coarse:h-11">
            <FilterX aria-hidden className="h-4 w-4" /> Reset filters
          </Button>
        )}
      </div>
    );
  }

  const isExternal = (href: string) => href.startsWith("http");

  return (
    <div className="space-y-4">
      {pages.map((page) => (
        <Card key={page.id} className="group hover:border-primary/50 transition-all duration-200">
          <CardContent className="p-4 sm:p-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="break-words text-lg font-semibold text-foreground transition-colors group-hover:text-primary">
                    {page.title}
                  </h3>
                  <Badge variant="secondary" className="text-xs">
                    {page.category}
                  </Badge>
                  {isExternal(page.href) && (
                    <Badge variant="outline" className="text-xs gap-1 text-primary border-primary/20 bg-primary/5">
                      <Globe aria-hidden className="h-3 w-3" />
                      External
                    </Badge>
                  )}
                </div>
                <p className="text-muted-foreground text-sm max-w-2xl line-clamp-2">{page.description}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="min-w-0 max-w-full break-all rounded bg-muted px-2 py-1 font-mono">{page.href}</span>
                  <span aria-hidden>•</span>
                  <span>{page.tags.length} tags</span>
                </div>
              </div>

              <div className="flex items-center gap-2 max-sm:justify-between max-sm:gap-4 max-sm:border-t max-sm:border-border max-sm:pt-3 sm:flex sm:items-center lg:flex-col xl:flex-row">
                <Button
                  variant="outline"
                  onClick={() => onEdit(page)}
                  aria-label={`Edit ${page.title}`}
                  className="h-11 gap-2 max-sm:flex-1 sm:h-8 max-lg:pointer-coarse:h-11"
                >
                  <Edit aria-hidden className="h-4 w-4" />
                  Edit
                </Button>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="destructive"
                      aria-label={`Delete ${page.title}`}
                      className="h-11 gap-2 max-sm:px-4 sm:h-8 max-lg:pointer-coarse:h-11"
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
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
