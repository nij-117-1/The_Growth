// src/features/utilities/rss/components/viewer/FilterBar.tsx
/**
 * Responsive filter bar for the RSS Viewer: channel selector, category
 * selector, free-text search, and a time-range selector. Pure presentational
 * component driven by the useFeedViewer hook.
 */
"use client";

import { useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { VoiceInput } from "@/features/voice";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { RssFeedConfig, RssTimeRange, RssViewerFilters } from "../../types";
import { RSS_TIME_RANGES } from "../../types";

const TIME_RANGE_LABELS: Record<RssTimeRange, string> = {
  all: "All time",
  "24h": "Last 24 hours",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
};

interface FilterBarProps {
  feeds: RssFeedConfig[];
  filters: RssViewerFilters;
  availableCategories: string[];
  onFilterChange: <K extends keyof RssViewerFilters>(key: K, value: RssViewerFilters[K]) => void;
}

export function FilterBar({ feeds, filters, availableCategories, onFilterChange }: FilterBarProps) {
  // On phones only search is visible; the three selects open on demand.
  const [open, setOpen] = useState(false);
  const active = [filters.feedId !== "all", filters.category !== "all", filters.timeRange !== "all"].filter(Boolean).length;
  return (
    <div className="grid gap-3 rounded-xl border bg-muted/30 p-3 max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-2 max-sm:p-2 sm:grid-cols-2 lg:grid-cols-4 max-lg:[@media(max-height:500px)]:sm:grid-cols-4">
      <div className="grid gap-1.5 sm:order-3">
        <Label htmlFor="rss-search" className="max-sm:sr-only">Search</Label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <VoiceInput
            id="rss-search"
            type="search"
            placeholder="Search articles…"
            value={filters.search}
            onChange={(event) => onFilterChange("search", event.target.value)}
            className="h-11 pl-8 md:h-8"
          />
        </div>
      </div>

      <Button
        type="button"
        variant="outline"
        className="h-11 justify-between gap-1 sm:hidden"
        aria-expanded={open}
        aria-controls="rss-filters"
        onClick={() => setOpen((value) => !value)}
      >
        Filters
        {active > 0 && (
          <span>
            ({active}
            <span className="sr-only"> active</span>)
          </span>
        )}
        <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
      </Button>

      <div id="rss-filters" className={cn("grid gap-3 max-sm:col-span-2 sm:contents", !open && "hidden")}>
      <div className="grid gap-1.5">
        <Label htmlFor="rss-channel">Feed</Label>
        <Select
          value={filters.feedId}
          onValueChange={(value) => onFilterChange("feedId", value)}
        >
          <SelectTrigger id="rss-channel" className="h-11 w-full md:h-8 data-[size=default]:h-11 md:data-[size=default]:h-8">
            <SelectValue placeholder="All feeds" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All feeds</SelectItem>
            {feeds.map((feed) => (
              <SelectItem key={feed.id} value={feed.id}>
                {feed.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="rss-category">Category</Label>
        <Select
          value={filters.category}
          onValueChange={(value) => onFilterChange("category", value)}
        >
          <SelectTrigger id="rss-category" className="h-11 w-full md:h-8 data-[size=default]:h-11 md:data-[size=default]:h-8">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {availableCategories.map((category) => (
              <SelectItem key={category} value={category}>
                {category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="rss-time">Time range</Label>
        <Select
          value={filters.timeRange}
          onValueChange={(value) => onFilterChange("timeRange", value as RssTimeRange)}
        >
          <SelectTrigger id="rss-time" className="h-11 w-full md:h-8 data-[size=default]:h-11 md:data-[size=default]:h-8">
            <SelectValue placeholder="All time" />
          </SelectTrigger>
          <SelectContent>
            {RSS_TIME_RANGES.map((range) => (
              <SelectItem key={range} value={range}>
                {TIME_RANGE_LABELS[range]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      </div>
    </div>
  );
}
