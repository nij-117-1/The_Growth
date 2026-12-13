// src/features/admin/components/AdminContainer.tsx
/**
 * Admin container managing the list view with filtering and sorting capabilities.
 * Orchestrates data fetching, search state, and management dialogs.
 */

"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Page } from "@/features/pages/types/page";
import { PageAdminList } from "./PageAdminList";
import { PageDialog } from "./PageDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, RefreshCw, Search, FilterX } from "lucide-react";
import { createPage, updatePage, deletePage, PageFormData, getPages } from "../actions/page-actions";
import { usePageFilters } from "../hooks/usePageFilters";

export function AdminContainer() {
  const [pages, setPages] = useState<Page[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPage, setEditingPage] = useState<Page | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  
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

  useEffect(() => { loadPages(); }, [loadPages]);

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

  const handleAction = async (action: (data: PageFormData) => Promise<{ success: boolean; error?: string }>, data: PageFormData) => {
    const result = await action(data);
    if (result.success) await loadPages();
    return result;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button
          onClick={() => { setEditingPage(null); setDialogOpen(true); }}
          className="h-11 flex-1 gap-2 sm:h-9 sm:flex-none"
        >
          <Plus className="h-4 w-4" /> Add Page
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="size-11 sm:size-9"
          onClick={loadPages}
          disabled={isLoading}
          aria-label="Refresh pages"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin motion-reduce:animate-none" : ""}`} />
        </Button>
        <p role="status" className="ml-auto hidden text-sm text-muted-foreground sm:block">
          {isLoading ? "Loading pages..." : `${filteredPages.length} of ${pages.length} pages`}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-3 sm:grid-cols-4 sm:gap-4 sm:p-4">
        <div className="sm:col-span-2 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            type="search"
            aria-label="Search pages"
            placeholder="Search by title, description or tags..."
            className="h-11 pl-9 text-base sm:h-9 sm:text-sm"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="h-11 w-full sm:h-9" aria-label="Filter by category">
            <SelectValue placeholder="Filter Category" />
          </SelectTrigger>
          <SelectContent>
            {categories.map(cat => (
              <SelectItem key={cat} value={cat} className="capitalize">
                {cat === 'all' ? 'All Categories' : cat}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button 
          variant="ghost" 
          onClick={() => { setSearchQuery(""); setCategoryFilter("all"); }}
          className="h-11 gap-2 text-muted-foreground sm:h-9"
        >
          <FilterX className="h-4 w-4" /> Reset
        </Button>
      </div>

      <PageAdminList
        pages={filteredPages}
        onEdit={(p) => { setEditingPage(p); setDialogOpen(true); }}
        onDelete={async (id) => { 
          setDeletingId(id); 
          await deletePage(id); 
          setPages(prev => prev.filter(p => p.id !== id));
          setDeletingId(null);
        }}
        isDeleting={deletingId}
      />

      <PageDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        page={editingPage}
        onSubmit={(data) => handleAction(editingPage ? updatePage : createPage, data)}
        mode={editingPage ? "edit" : "create"}
      />
    </div>
  );
}