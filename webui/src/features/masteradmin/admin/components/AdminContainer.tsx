// src/features/admin/components/AdminContainer.tsx
/**
 * Admin container managing the list view with filtering and sorting capabilities.
 * Orchestrates data fetching, search state, and management dialogs.
 */

"use client";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: pages are grouped under collapsible category headings with a count, each page is one compact row, and Delete is a quieter text button (still confirmed), so a long list scans quickly.

import { useState, useEffect, useCallback, useMemo } from "react";
import { Page } from "@/features/pages/types/page";
import { PageAdminList } from "./PageAdminList";
import { PageDialog } from "./PageDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, RefreshCw, Search, FilterX } from "lucide-react";
import { toast } from "sonner";
import { createPage, updatePage, deletePage, PageFormData, getPages } from "../actions/page-actions";
import { usePageFilters } from "../hooks/usePageFilters";

export function AdminContainer() {
  const [pages, setPages] = useState<Page[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPage, setEditingPage] = useState<Page | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const loadPages = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getPages();
      setPages(data);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial load: setState only runs after the await, never synchronously in the effect body.
  useEffect(() => {
    let active = true;
    getPages()
      .then((data) => {
        if (active) setPages(data);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Derived Values
  const categories = useMemo(() =>
    ["all", ...new Set(pages.map(p => p.category))],
    [pages]
  );

  const filteredPages = usePageFilters({
    pages,
    searchQuery,
    selectedCategory: categoryFilter
  });

  const isFiltered = searchQuery.trim() !== "" || categoryFilter !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setCategoryFilter("all");
  };

  const handleAction = async (action: (data: PageFormData) => Promise<{ success: boolean; error?: string }>, data: PageFormData) => {
    const result = await action(data);
    if (result.success) await loadPages();
    return result;
  };

  const handleDelete = async (id: string) => {
    const title = pages.find(p => p.id === id)?.title ?? "page";
    setDeletingId(id);
    setActionError(null);
    try {
      const result = await deletePage(id);
      if (result.success) {
        setPages(prev => prev.filter(p => p.id !== id));
        toast.success(`Deleted ${title}`);
      } else {
        setActionError(result.error ?? "Could not delete the page. Try again.");
        await loadPages();
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          onClick={() => { setEditingPage(null); setDialogOpen(true); }}
          className="h-11 flex-1 gap-2 sm:h-9 sm:flex-none max-lg:pointer-coarse:h-11"
        >
          <Plus className="h-4 w-4" /> Add Page
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="size-11 sm:size-9 max-lg:pointer-coarse:size-11"
          onClick={loadPages}
          disabled={isLoading}
          aria-label="Refresh pages"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin motion-reduce:animate-none" : ""}`} />
        </Button>
        <p role="status" className="w-full text-sm text-muted-foreground sm:ml-auto sm:w-auto">
          {isLoading ? "Loading pages..." : `${filteredPages.length} of ${pages.length} pages`}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-3 sm:grid-cols-4 sm:gap-4 sm:p-4">
        <div className="sm:col-span-2 relative">
          <Search aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Search pages"
            placeholder="Search by title, description or tags..."
            className="h-11 pl-9 text-base sm:h-9 md:text-sm max-lg:pointer-coarse:h-11"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="h-11 w-full sm:h-9 max-lg:pointer-coarse:data-[size=default]:h-11" aria-label="Filter by category">
            <SelectValue placeholder="Filter Category" />
          </SelectTrigger>
          <SelectContent>
            {categories.map(cat => (
              <SelectItem key={cat} value={cat} className="capitalize max-lg:pointer-coarse:min-h-11">
                {cat === 'all' ? 'All Categories' : cat}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant="ghost"
          onClick={resetFilters}
          disabled={!isFiltered}
          className="h-11 gap-2 text-muted-foreground max-sm:disabled:hidden sm:h-9 max-lg:pointer-coarse:h-11"
        >
          <FilterX aria-hidden className="h-4 w-4" /> Reset
        </Button>
      </div>

      {actionError && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {actionError}
        </p>
      )}

      <PageAdminList
        pages={filteredPages}
        isLoading={isLoading}
        isFiltered={isFiltered}
        onResetFilters={resetFilters}
        onEdit={(p) => { setEditingPage(p); setDialogOpen(true); }}
        onDelete={handleDelete}
        isDeleting={deletingId}
      />

      <PageDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        page={editingPage}
        onSubmit={async (data) => {
          const editing = editingPage !== null;
          const result = await handleAction(editing ? updatePage : createPage, data);
          if (result.success) toast.success(editing ? `Saved ${data.title}` : `Created ${data.title}`);
          return result;
        }}
        mode={editingPage ? "edit" : "create"}
      />
    </div>
  );
}
